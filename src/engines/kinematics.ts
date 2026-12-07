import { EngineId, getEngineSpec, StrokePhase } from './catalog';

export const DEG_TO_RAD = Math.PI / 180;

export function normalizeAngle(deg: number, period: number): number {
  const mod = deg % period;
  return mod < 0 ? mod + period : mod;
}

/**
 * Exact epitrochoid housing boundary point for a vertically oriented Wankel engine.
 * Wide lobes at top/bottom, pinched waist at left/right.
 */
export function getWankelHousingPoint(uRad: number, R: number, e: number): { x: number; y: number } {
  return {
    x: R * Math.sin(uRad) + e * Math.sin(3 * uRad),
    y: -(R * Math.cos(uRad) + e * Math.cos(3 * uRad)),
  };
}

/**
 * Exact Wankel rotor center and 3 apex coordinates for eccentric shaft angle `shaftDeg`.
 */
export function getWankelKinematics(shaftDeg: number, R: number, e: number) {
  const theta = shaftDeg * DEG_TO_RAD;
  const rotorAngle = theta / 3;
  const center = {
    x: e * Math.sin(theta),
    y: -e * Math.cos(theta),
  };

  const apexes = [0, 1, 2].map((k) => {
    const u = rotorAngle + (k * 2 * Math.PI) / 3;
    return {
      x: center.x + R * Math.sin(u),
      y: center.y - R * Math.cos(u),
      u,
    };
  });

  const chambers = [0, 1, 2].map((k) => {
    const faceMidAngleRad = rotorAngle + (k * 2 * Math.PI) / 3 + Math.PI / 3;
    const midDeg = normalizeAngle(faceMidAngleRad / DEG_TO_RAD, 360);
    const phase = getWankelChamberPhase(midDeg);
    return {
      index: k,
      midDeg,
      phase,
    };
  });

  return {
    center,
    rotorAngleRad: rotorAngle,
    shaftAngleRad: theta,
    apexes,
    chambers,
  };
}

export function getWankelChamberPhase(midDeg: number): StrokePhase {
  const a = normalizeAngle(midDeg, 360);
  if (a >= 270 || a < 35) return 'intake';
  if (a >= 35 && a < 102) return 'compression';
  if (a >= 102 && a < 195) return 'power';
  return 'exhaust';
}

/**
 * Exact slider-crank kinematics (crank center at origin, cylinder extending along -y or +direction).
 */
export function getSliderCrankKinematics(
  angleDeg: number,
  crankRadius: number,
  rodLength: number
): {
  crankX: number;
  crankY: number;
  pistonDistance: number;
  rodAngleRad: number;
} {
  const theta = angleDeg * DEG_TO_RAD;
  const crankX = crankRadius * Math.sin(theta);
  const crankY = -crankRadius * Math.cos(theta);

  const underRoot = Math.max(0, rodLength * rodLength - crankX * crankX);
  const pistonDistance = crankRadius * Math.cos(theta) + Math.sqrt(underRoot);
  const rodAngleRad = Math.asin(Math.max(-1, Math.min(1, crankX / rodLength)));

  return {
    crankX,
    crankY,
    pistonDistance,
    rodAngleRad,
  };
}

export function getFourStrokePhase(angleDeg: number): StrokePhase {
  const a = normalizeAngle(angleDeg, 720);
  if (a < 180) return 'intake';
  if (a < 360) return 'compression';
  if (a < 540) return 'power';
  return 'exhaust';
}

export function getFourStrokeValveLifts(angleDeg: number): {
  intakeLift: number;
  exhaustLift: number;
} {
  const a = normalizeAngle(angleDeg, 720);
  let intakeLift = 0;
  let exhaustLift = 0;

  if (a >= 0 && a <= 185) {
    intakeLift = Math.sin((a / 185) * Math.PI);
  }
  if (a >= 535 && a <= 720) {
    exhaustLift = Math.sin(((a - 535) / 185) * Math.PI);
  }

  return {
    intakeLift: Math.max(0, intakeLift),
    exhaustLift: Math.max(0, exhaustLift),
  };
}

export function getTwoStrokePhase(angleDeg: number): StrokePhase {
  const a = normalizeAngle(angleDeg, 360);
  if (a < 115) return 'power';
  if (a < 235) return 'exhaust';
  if (a < 285) return 'intake';
  return 'compression';
}

export const RADIAL_FIRING_ORDER = [0, 2, 4, 1, 3] as const;

export function getRadialCylinderStates(crankDeg: number) {
  return [0, 1, 2, 3, 4].map((cylIndex) => {
    const cylinderAngleDeg = cylIndex * 72;
    const firingOffsetInOrder = RADIAL_FIRING_ORDER.indexOf(cylIndex as 0 | 1 | 2 | 3 | 4);
    const firingCrankDeg = firingOffsetInOrder * 144;
    const cycleDeg = normalizeAngle(crankDeg - firingCrankDeg + 360, 720);
    const phase = getFourStrokePhase(cycleDeg);
    const localCrankDeg = normalizeAngle(crankDeg - cylinderAngleDeg, 360);
    return {
      cylIndex,
      cylinderNumber: cylIndex + 1,
      cylinderAngleDeg,
      cycleDeg,
      localCrankDeg,
      phase,
    };
  });
}

export interface MultiCylinderState {
  cylinderNumber: number;
  bank: 'center' | 'left' | 'right';
  crankDeg: number;
  cycleDeg: number;
  phase: StrokePhase;
  sparkIntensity: number;
}

/**
 * Inline-4 firing order 1-3-4-2 on a flat-plane crank (180° firing intervals).
 * Cylinder 1 fires at crankDeg = 0° (cycleDeg = 360°).
 */
export const INLINE4_FIRING_CRANK_DEG = [0, 540, 180, 360] as const;

export function getInline4CylinderStates(crankDeg: number): MultiCylinderState[] {
  return INLINE4_FIRING_CRANK_DEG.map((fireAt, idx) => {
    const cycleDeg = normalizeAngle(crankDeg - fireAt + 360, 720);
    const phase = getFourStrokePhase(cycleDeg);
    const sparkDist = Math.abs(cycleDeg - 360);
    return {
      cylinderNumber: idx + 1,
      bank: 'center',
      crankDeg: normalizeAngle(cycleDeg, 360),
      cycleDeg,
      phase,
      sparkIntensity: sparkDist < 22 ? 1 - sparkDist / 22 : 0,
    };
  });
}

/**
 * 45° V-Twin with shared crankpin:
 * Cyl #1 at -22.5°, Cyl #2 at +22.5°. Firing intervals 315° and 405°.
 */
export function getVTwinCylinderStates(crankDeg: number, vAngleDeg = 45): MultiCylinderState[] {
  const halfV = vAngleDeg / 2;
  const specs: { cylinderNumber: number; bank: 'left' | 'right'; angle: number; fireAt: number }[] = [
    { cylinderNumber: 1, bank: 'left', angle: -halfV, fireAt: 0 },
    { cylinderNumber: 2, bank: 'right', angle: halfV, fireAt: 360 - vAngleDeg },
  ];
  return specs.map((s) => {
    const cycleDeg = normalizeAngle(crankDeg - s.fireAt + 360, 720);
    const phase = getFourStrokePhase(cycleDeg);
    const sparkDist = Math.abs(cycleDeg - 360);
    return {
      cylinderNumber: s.cylinderNumber,
      bank: s.bank,
      crankDeg: normalizeAngle(crankDeg - s.angle, 360),
      cycleDeg,
      phase,
      sparkIntensity: sparkDist < 22 ? 1 - sparkDist / 22 : 0,
    };
  });
}

/**
 * Flat-Four Boxer firing order 1-3-2-4 every 180° crank rotation.
 * Bank R holds #1, #3; Bank L holds #2, #4.
 */
export const FLAT_FOUR_SPECS: readonly { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'right', fireAt: 0 },
  { cylinderNumber: 2, bank: 'left', fireAt: 360 },
  { cylinderNumber: 3, bank: 'right', fireAt: 180 },
  { cylinderNumber: 4, bank: 'left', fireAt: 540 },
];

export function getFlatFourCylinderStates(crankDeg: number): MultiCylinderState[] {
  return FLAT_FOUR_SPECS.map((s) => {
    const cycleDeg = normalizeAngle(crankDeg - s.fireAt + 360, 720);
    const phase = getFourStrokePhase(cycleDeg);
    const sparkDist = Math.abs(cycleDeg - 360);
    return {
      cylinderNumber: s.cylinderNumber,
      bank: s.bank,
      crankDeg: normalizeAngle(cycleDeg, 360),
      cycleDeg,
      phase,
      sparkIntensity: sparkDist < 22 ? 1 - sparkDist / 22 : 0,
    };
  });
}

/**
 * 60° V6 even-fire: 1-2-3-4-5-6 every 120° crank rotation.
 * Left bank: #1 (0°), #3 (240°), #5 (480°); Right bank: #2 (120°), #4 (360°), #6 (600°).
 */
export const V6_SPECS: readonly { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'left', fireAt: 0 },
  { cylinderNumber: 2, bank: 'right', fireAt: 120 },
  { cylinderNumber: 3, bank: 'left', fireAt: 240 },
  { cylinderNumber: 4, bank: 'right', fireAt: 360 },
  { cylinderNumber: 5, bank: 'left', fireAt: 480 },
  { cylinderNumber: 6, bank: 'right', fireAt: 600 },
];

export function getV6CylinderStates(crankDeg: number): MultiCylinderState[] {
  return V6_SPECS.map((s) => {
    const cycleDeg = normalizeAngle(crankDeg - s.fireAt + 360, 720);
    const phase = getFourStrokePhase(cycleDeg);
    const sparkDist = Math.abs(cycleDeg - 360);
    return {
      cylinderNumber: s.cylinderNumber,
      bank: s.bank,
      crankDeg: normalizeAngle(cycleDeg, 360),
      cycleDeg,
      phase,
      sparkIntensity: sparkDist < 22 ? 1 - sparkDist / 22 : 0,
    };
  });
}

/**
 * 90° Cross-Plane V8 firing order 1-8-4-3-6-5-7-2 every 90° crank rotation.
 * Left bank: #1, #3, #5, #7; Right bank: #2, #4, #6, #8.
 */
export const V8_SPECS: readonly { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'left', fireAt: 0 },
  { cylinderNumber: 8, bank: 'right', fireAt: 90 },
  { cylinderNumber: 4, bank: 'right', fireAt: 180 },
  { cylinderNumber: 3, bank: 'left', fireAt: 270 },
  { cylinderNumber: 6, bank: 'right', fireAt: 360 },
  { cylinderNumber: 5, bank: 'left', fireAt: 450 },
  { cylinderNumber: 7, bank: 'left', fireAt: 540 },
  { cylinderNumber: 2, bank: 'right', fireAt: 630 },
];

export function getV8CylinderStates(crankDeg: number): MultiCylinderState[] {
  return V8_SPECS.map((s) => {
    const cycleDeg = normalizeAngle(crankDeg - s.fireAt + 360, 720);
    const phase = getFourStrokePhase(cycleDeg);
    const sparkDist = Math.abs(cycleDeg - 360);
    return {
      cylinderNumber: s.cylinderNumber,
      bank: s.bank,
      crankDeg: normalizeAngle(cycleDeg, 360),
      cycleDeg,
      phase,
      sparkIntensity: sparkDist < 22 ? 1 - sparkDist / 22 : 0,
    };
  });
}

export function stepRpm(
  currentRpm: number,
  options: {
    idleRpm: number;
    maxRpm: number;
    throttle: number;
    dtSec: number;
  }
): number {
  const clampedThrottle = Math.max(0, Math.min(1, options.throttle));
  const targetRpm = options.idleRpm + clampedThrottle * (options.maxRpm - options.idleRpm);
  const rate = targetRpm > currentRpm ? 6.0 : 3.4;
  const next = currentRpm + (targetRpm - currentRpm) * Math.min(1, options.dtSec * rate);
  return Math.max(options.idleRpm * 0.8, Math.min(options.maxRpm, next));
}

export function getEngineLiveSummary(engineId: EngineId, angleDeg: number): {
  phase: StrokePhase;
  label: string;
  headline: string;
  explanation: string;
  sparkIntensity: number;
} {
  const spec = getEngineSpec(engineId);

  if (engineId === 'wankel') {
    const norm = normalizeAngle(angleDeg, 1080);
    const { chambers } = getWankelKinematics(norm, 100, 16);
    const powerChamber = chambers.find((c) => c.phase === 'power');
    const sparkDist = chambers.reduce((best, c) => {
      const d = Math.abs(normalizeAngle(c.midDeg - 95 + 180, 360) - 180);
      return Math.min(best, d);
    }, 999);
    const sparkIntensity = sparkDist < 16 ? 1 - sparkDist / 16 : 0;

    if (sparkIntensity > 0.25) {
      return {
        phase: 'power',
        label: 'Ignition & Power',
        headline: '3 SEALED CHAMBERS, 3 JOBS AT ONCE',
        explanation: spec.phases[2].explanation,
        sparkIntensity,
      };
    }

    const activePhase: StrokePhase = powerChamber ? 'power' : chambers[0].phase;
    const guide = spec.phases.find((p) => p.phase === activePhase) ?? spec.phases[0];
    return {
      phase: activePhase,
      label: guide.label,
      headline: '3 SEALED CHAMBERS, 3 JOBS AT ONCE',
      explanation: guide.explanation,
      sparkIntensity,
    };
  }

  if (engineId === 'four_stroke') {
    const norm = normalizeAngle(angleDeg, 720);
    const phase = getFourStrokePhase(norm);
    const guide = spec.phases.find((p) => p.phase === phase) ?? spec.phases[0];
    const sparkDist = Math.abs(norm - 360);
    const sparkIntensity = sparkDist < 22 ? 1 - sparkDist / 22 : 0;
    return {
      phase,
      label: guide.label,
      headline: guide.headline,
      explanation: guide.explanation,
      sparkIntensity,
    };
  }

  if (engineId === 'two_stroke') {
    const norm = normalizeAngle(angleDeg, 360);
    const phase = getTwoStrokePhase(norm);
    const guide = spec.phases.find((p) => p.phase === phase) ?? spec.phases[0];
    const sparkDist = Math.min(norm, 360 - norm);
    const sparkIntensity = sparkDist < 20 ? 1 - sparkDist / 20 : 0;
    return {
      phase,
      label: guide.label,
      headline: guide.headline,
      explanation: guide.explanation,
      sparkIntensity,
    };
  }

  if (engineId === 'boxer') {
    const norm = normalizeAngle(angleDeg, 720);
    const leftPhase = getFourStrokePhase(norm);
    const rightPhase = getFourStrokePhase(norm + 360);
    const leftSpark = Math.abs(norm - 360) < 22 ? 1 - Math.abs(norm - 360) / 22 : 0;
    const rightSpark = Math.min(norm, 720 - norm) < 22 ? 1 - Math.min(norm, 720 - norm) / 22 : 0;
    const guideIdx = Math.min(3, Math.floor(norm / 180));
    const guide = spec.phases[guideIdx];
    const displayPhase =
      leftSpark > rightSpark ? leftPhase : rightPhase === 'power' ? 'power' : leftPhase;
    return {
      phase: displayPhase,
      label: guide.label,
      headline: guide.headline,
      explanation: guide.explanation,
      sparkIntensity: Math.max(leftSpark, rightSpark),
    };
  }

  if (engineId === 'radial') {
    const norm = normalizeAngle(angleDeg, 720);
    const states = getRadialCylinderStates(norm);
    const firingCyl = states.find((s) => s.phase === 'power' && s.cycleDeg < 420);
    const sparkIntensity = states.reduce((max, s) => {
      const d = Math.abs(s.cycleDeg - 360);
      return Math.max(max, d < 20 ? 1 - d / 20 : 0);
    }, 0);
    const guideIdx = Math.min(3, Math.floor(norm / 180));
    const guide = spec.phases[guideIdx];
    return {
      phase: firingCyl ? 'power' : 'compression',
      label: firingCyl ? `Cyl #${firingCyl.cylinderNumber} Firing` : guide.label,
      headline: guide.headline,
      explanation: guide.explanation,
      sparkIntensity,
    };
  }

  // Multi-cylinder architectures (Inline-4, V-Twin, Flat-Four, V6, V8)
  const norm = normalizeAngle(angleDeg, 720);
  const multiStates =
    engineId === 'inline_4'
      ? getInline4CylinderStates(norm)
      : engineId === 'v_twin'
        ? getVTwinCylinderStates(norm)
        : engineId === 'flat_four'
          ? getFlatFourCylinderStates(norm)
          : engineId === 'v6'
            ? getV6CylinderStates(norm)
            : getV8CylinderStates(norm);

  const firingCyl = multiStates.find((s) => s.phase === 'power' && s.cycleDeg < 430);
  const sparkIntensity = multiStates.reduce((m, s) => Math.max(m, s.sparkIntensity), 0);
  const guideIdx = Math.min(3, Math.floor(norm / 180));
  const guide = spec.phases[guideIdx];

  return {
    phase: firingCyl ? 'power' : guide.phase,
    label: firingCyl ? `Cyl #${firingCyl.cylinderNumber} Power` : guide.label,
    headline: guide.headline,
    explanation: guide.explanation,
    sparkIntensity,
  };
}
