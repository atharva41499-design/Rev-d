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

export function getTwinRotorKinematics(shaftDeg: number, R: number, e: number) {
  return {
    rotor1: getWankelKinematics(shaftDeg, R, e),
    rotor2: getWankelKinematics(shaftDeg + 540, R, e),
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

function buildMultiCylinderStates(
  crankDeg: number,
  specs: readonly { cylinderNumber: number; bank: 'center' | 'left' | 'right'; fireAt: number }[]
): MultiCylinderState[] {
  return specs.map((s) => {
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

/** Inline-3 firing order 1-2-3 every 240° crank rotation. */
export const INLINE3_SPECS: readonly { cylinderNumber: number; bank: 'center'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'center', fireAt: 0 },
  { cylinderNumber: 2, bank: 'center', fireAt: 240 },
  { cylinderNumber: 3, bank: 'center', fireAt: 480 },
];

export function getInline3CylinderStates(crankDeg: number): MultiCylinderState[] {
  return buildMultiCylinderStates(crankDeg, INLINE3_SPECS);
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

/** Inline-5 firing order 1-2-4-5-3 every 144° crank rotation. */
export const INLINE5_SPECS: readonly { cylinderNumber: number; bank: 'center'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'center', fireAt: 0 },
  { cylinderNumber: 2, bank: 'center', fireAt: 144 },
  { cylinderNumber: 3, bank: 'center', fireAt: 576 },
  { cylinderNumber: 4, bank: 'center', fireAt: 288 },
  { cylinderNumber: 5, bank: 'center', fireAt: 432 },
];

export function getInline5CylinderStates(crankDeg: number): MultiCylinderState[] {
  return buildMultiCylinderStates(crankDeg, INLINE5_SPECS);
}

/** Inline-6 firing order 1-5-3-6-2-4 every 120° crank rotation. */
export const INLINE6_SPECS: readonly { cylinderNumber: number; bank: 'center'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'center', fireAt: 0 },
  { cylinderNumber: 2, bank: 'center', fireAt: 480 },
  { cylinderNumber: 3, bank: 'center', fireAt: 240 },
  { cylinderNumber: 4, bank: 'center', fireAt: 600 },
  { cylinderNumber: 5, bank: 'center', fireAt: 120 },
  { cylinderNumber: 6, bank: 'center', fireAt: 360 },
];

export function getInline6CylinderStates(crankDeg: number): MultiCylinderState[] {
  return buildMultiCylinderStates(crankDeg, INLINE6_SPECS);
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
  return buildMultiCylinderStates(crankDeg, FLAT_FOUR_SPECS);
}

/**
 * Flat-Six Boxer firing order 1-6-2-4-3-5 every 120° crank rotation.
 * Bank R holds #1, #3, #5; Bank L holds #2, #4, #6.
 */
export const FLAT_SIX_SPECS: readonly { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'right', fireAt: 0 },
  { cylinderNumber: 2, bank: 'left', fireAt: 240 },
  { cylinderNumber: 3, bank: 'right', fireAt: 480 },
  { cylinderNumber: 4, bank: 'left', fireAt: 360 },
  { cylinderNumber: 5, bank: 'right', fireAt: 600 },
  { cylinderNumber: 6, bank: 'left', fireAt: 120 },
];

export function getFlatSixCylinderStates(crankDeg: number): MultiCylinderState[] {
  return buildMultiCylinderStates(crankDeg, FLAT_SIX_SPECS);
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
  return buildMultiCylinderStates(crankDeg, V6_SPECS);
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
  return buildMultiCylinderStates(crankDeg, V8_SPECS);
}

/**
 * 90° V10 firing order 1-6-5-10-2-7-3-8-4-9 every 72° crank rotation.
 */
export const V10_SPECS: readonly { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [
  1, 6, 5, 10, 2, 7, 3, 8, 4, 9,
].map((cyl, idx) => ({
  cylinderNumber: cyl,
  bank: cyl % 2 === 1 ? 'left' : 'right',
  fireAt: idx * 72,
}));

export function getV10CylinderStates(crankDeg: number): MultiCylinderState[] {
  return buildMultiCylinderStates(crankDeg, V10_SPECS);
}

/**
 * 60° V12 firing order 1-7-5-11-3-9-6-12-2-8-4-10 every 60° crank rotation.
 */
export const V12_SPECS: readonly { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [
  1, 7, 5, 11, 3, 9, 6, 12, 2, 8, 4, 10,
].map((cyl, idx) => ({
  cylinderNumber: cyl,
  bank: cyl % 2 === 1 ? 'left' : 'right',
  fireAt: idx * 60,
}));

export function getV12CylinderStates(crankDeg: number): MultiCylinderState[] {
  return buildMultiCylinderStates(crankDeg, V12_SPECS);
}

/**
 * W12 (720/12 = 60°) & W16 (720/16 = 45°) multi-bank cylinder states.
 */
export function getWMultiCylinderStates(crankDeg: number, count: 12 | 16): MultiCylinderState[] {
  const interval = 720 / count;
  const specs: { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [];
  for (let i = 0; i < count; i++) {
    const cyl = i + 1;
    specs.push({
      cylinderNumber: cyl,
      bank: cyl % 2 === 1 ? 'left' : 'right',
      fireAt: i * interval,
    });
  }
  return buildMultiCylinderStates(crankDeg, specs);
}

/**
 * Twin-crank H-Block (4 cylinders firing every 180°).
 */
export const HBLOCK_SPECS: readonly { cylinderNumber: number; bank: 'left' | 'right'; fireAt: number }[] = [
  { cylinderNumber: 1, bank: 'right', fireAt: 0 },
  { cylinderNumber: 2, bank: 'left', fireAt: 180 },
  { cylinderNumber: 3, bank: 'right', fireAt: 360 },
  { cylinderNumber: 4, bank: 'left', fireAt: 540 },
];

export function getHBlockCylinderStates(crankDeg: number): MultiCylinderState[] {
  return buildMultiCylinderStates(crankDeg, HBLOCK_SPECS);
}

/**
 * Opposed-Piston 2-Stroke: right (exhaust) crank leads left (intake) crank by 12°.
 */
export function getOpposedPistonState(crankDeg: number) {
  const leftCrankDeg = normalizeAngle(crankDeg, 360);
  const rightCrankDeg = normalizeAngle(crankDeg + 12, 360);
  const phase = getTwoStrokePhase(leftCrankDeg);
  const sparkDist = Math.min(leftCrankDeg, 360 - leftCrankDeg);
  return {
    leftCrankDeg,
    rightCrankDeg,
    phase,
    sparkIntensity: sparkDist < 20 ? 1 - sparkDist / 20 : 0,
  };
}

/**
 * Brayton Gas Turbine continuous flow zone mapped across 360° display rotation.
 */
export function getGasTurbineState(angleDeg: number) {
  const rotorAngleDeg = normalizeAngle(angleDeg, 360);
  let activeZone: StrokePhase = 'intake';
  if (rotorAngleDeg >= 90 && rotorAngleDeg < 180) {
    activeZone = 'compression';
  } else if (rotorAngleDeg >= 180 && rotorAngleDeg < 270) {
    activeZone = 'power';
  } else if (rotorAngleDeg >= 270) {
    activeZone = 'exhaust';
  }
  return {
    rotorAngleDeg,
    activeZone,
  };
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

  if (engineId === 'wankel' || engineId === 'twin_rotor') {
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
        headline:
          engineId === 'twin_rotor'
            ? 'TWIN 180° PHASED ROTORS · FIRING EVERY 180°'
            : '3 SEALED CHAMBERS, 3 JOBS AT ONCE',
        explanation: spec.phases[2]?.explanation ?? spec.phases[0].explanation,
        sparkIntensity,
      };
    }

    const activePhase: StrokePhase = powerChamber ? 'power' : chambers[0].phase;
    const guide = spec.phases.find((p) => p.phase === activePhase) ?? spec.phases[0];
    return {
      phase: activePhase,
      label: guide.label,
      headline:
        engineId === 'twin_rotor'
          ? 'TWIN 180° PHASED ROTORS · FIRING EVERY 180°'
          : '3 SEALED CHAMBERS, 3 JOBS AT ONCE',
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

  if (engineId === 'opposed_piston') {
    const op = getOpposedPistonState(angleDeg);
    const guide = spec.phases.find((p) => p.phase === op.phase) ?? spec.phases[0];
    return {
      phase: op.phase,
      label: guide.label,
      headline: guide.headline,
      explanation: guide.explanation,
      sparkIntensity: op.sparkIntensity,
    };
  }

  if (engineId === 'gas_turbine') {
    const gt = getGasTurbineState(angleDeg);
    const guide = spec.phases.find((p) => p.phase === gt.activeZone) ?? spec.phases[0];
    return {
      phase: gt.activeZone,
      label: guide.label,
      headline: guide.headline,
      explanation: guide.explanation,
      sparkIntensity: gt.activeZone === 'power' ? 0.85 : 0,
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

  // Multi-cylinder architectures
  const norm = normalizeAngle(angleDeg, 720);
  let multiStates: MultiCylinderState[];
  switch (engineId) {
    case 'inline_3':
      multiStates = getInline3CylinderStates(norm);
      break;
    case 'inline_4':
      multiStates = getInline4CylinderStates(norm);
      break;
    case 'inline_5':
      multiStates = getInline5CylinderStates(norm);
      break;
    case 'inline_6':
      multiStates = getInline6CylinderStates(norm);
      break;
    case 'v_twin':
      multiStates = getVTwinCylinderStates(norm);
      break;
    case 'flat_four':
      multiStates = getFlatFourCylinderStates(norm);
      break;
    case 'flat_six':
      multiStates = getFlatSixCylinderStates(norm);
      break;
    case 'v6':
      multiStates = getV6CylinderStates(norm);
      break;
    case 'v8':
      multiStates = getV8CylinderStates(norm);
      break;
    case 'v10':
      multiStates = getV10CylinderStates(norm);
      break;
    case 'v12':
      multiStates = getV12CylinderStates(norm);
      break;
    case 'w12':
      multiStates = getWMultiCylinderStates(norm, 12);
      break;
    case 'w16':
      multiStates = getWMultiCylinderStates(norm, 16);
      break;
    case 'h_block':
      multiStates = getHBlockCylinderStates(norm);
      break;
    default:
      multiStates = getV8CylinderStates(norm);
      break;
  }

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
