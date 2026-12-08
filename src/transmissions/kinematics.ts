import { EV_FINAL_RATIO, MANUAL_RATIOS, TransmissionId } from './catalog';

export type ManualGear = 'R' | 'N' | '1' | '2' | '3' | '4';
export type AutoRange = 'P' | 'R' | 'N' | 'D';
export type DctGear = 1 | 2 | 3 | 4 | 5 | 6;
export type AmtGear = 'R' | 'N' | '1' | '2' | '3' | '4' | '5';
export type AmtPhase = 'engaged' | 'disengaging' | 'shifting' | 'engaging';

export const CVT_RADIUS_SUM = 96;
export const PLANETARY_SUN_TEETH = 24;
export const PLANETARY_RING_TEETH = 72;

export const DCT_RATIOS: Record<DctGear, number> = {
  1: 3.45,
  2: 2.15,
  3: 1.52,
  4: 1.15,
  5: 0.91,
  6: 0.74,
};

export const AMT_RATIOS: Record<AmtGear, number> = {
  R: -3.5,
  N: 0,
  '1': 3.6,
  '2': 2.08,
  '3': 1.4,
  '4': 1.0,
  '5': 0.78,
};

export interface TransmissionSimState {
  id: TransmissionId;
  inputRpm: number;
  outputRpm: number;
  effectiveRatio: number;
  inputAngleRad: number;
  counterAngleRad: number;
  outputAngleRad: number;

  // Manual
  manualGear: ManualGear;
  manualClutchEngaged: boolean;
  manualSync12: number;
  manualSync34: number;
  manualSyncRev: number;

  // Automatic (Planetary + Torque Converter)
  autoRange: AutoRange;
  autoGear: 1 | 2 | 3 | 4;
  autoConverterLockup: boolean;
  autoSunAngleRad: number;
  autoCarrierAngleRad: number;
  autoRingAngleRad: number;
  autoPlanetSpinRad: number;

  // DCT
  dctGear: DctGear;
  dctTargetGear: DctGear;
  dctPreselectGear: DctGear;
  dctClutchA: number;
  dctClutchB: number;
  dctShiftTimer: number;

  // CVT
  cvtRatio: number;
  cvtAutoRatio: boolean;
  cvtPrimaryRadius: number;
  cvtSecondaryRadius: number;
  cvtBeltOffset: number;

  // AMT
  amtGear: AmtGear;
  amtTargetGear: AmtGear;
  amtPhase: AmtPhase;
  amtPhaseTimer: number;
  amtClutchClamp: number;
  amtSyncPos: number;

  // EV Single-Speed
  evRegen: boolean;
  evInterAngleRad: number;

  // Interactive Throttle & Vehicle Momentum Dynamics
  throttleOn: boolean;
  throttleLevel: number;
  brakeOn: boolean;
  wheelRpm: number;
  revLimiterCut: number;
}

export function computeCvtPulleyRadii(ratio: number): {
  primaryRadius: number;
  secondaryRadius: number;
} {
  const safeRatio = Math.max(0.35, Math.min(3.5, ratio));
  const primaryRadius = CVT_RADIUS_SUM / (1 + safeRatio);
  const secondaryRadius = CVT_RADIUS_SUM - primaryRadius;
  return { primaryRadius, secondaryRadius };
}

/**
 * Computes exact planetary gearset speeds obeying Willis equation:
 * (R + S) * carrierRpm = R * ringRpm + S * sunRpm
 */
export function computePlanetaryAngularSpeeds(
  inputRpm: number,
  range: AutoRange,
  gear: 1 | 2 | 3 | 4
): {
  sunRpm: number;
  carrierRpm: number;
  ringRpm: number;
  outputRpm: number;
  effectiveRatio: number;
} {
  const S = PLANETARY_SUN_TEETH;
  const R = PLANETARY_RING_TEETH;

  if (range === 'P' || range === 'N') {
    return {
      sunRpm: 0,
      carrierRpm: 0,
      ringRpm: 0,
      outputRpm: 0,
      effectiveRatio: 0,
    };
  }

  if (range === 'R') {
    // Carrier locked to casing (0), Sun driven by input -> Ring reverses
    const sunRpm = inputRpm;
    const carrierRpm = 0;
    const ringRpm = -(S / R) * sunRpm;
    return {
      sunRpm,
      carrierRpm,
      ringRpm,
      outputRpm: ringRpm,
      effectiveRatio: -(R / S),
    };
  }

  // Range 'D'
  if (gear === 1) {
    // Ring held (0), Sun driven -> Carrier outputs deep reduction (R+S)/S = 4.0:1
    const sunRpm = inputRpm;
    const ringRpm = 0;
    const carrierRpm = (S / (R + S)) * sunRpm;
    return {
      sunRpm,
      carrierRpm,
      ringRpm,
      outputRpm: carrierRpm,
      effectiveRatio: (R + S) / S,
    };
  }
  if (gear === 2) {
    // Sun held (0), Ring driven -> Carrier outputs medium reduction (R+S)/R = 1.33:1
    const sunRpm = 0;
    const ringRpm = inputRpm;
    const carrierRpm = (R / (R + S)) * ringRpm;
    return {
      sunRpm,
      carrierRpm,
      ringRpm,
      outputRpm: carrierRpm,
      effectiveRatio: (R + S) / R,
    };
  }
  if (gear === 3) {
    // Direct lockup: Sun and Ring locked together -> 1.00:1
    return {
      sunRpm: inputRpm,
      carrierRpm: inputRpm,
      ringRpm: inputRpm,
      outputRpm: inputRpm,
      effectiveRatio: 1.0,
    };
  }
  // Gear 4: Overdrive (Sun held at 0, Carrier driven -> Ring overdrives R/(R+S) = 0.75:1)
  const sunRpm = 0;
  const carrierRpm = inputRpm;
  const ringRpm = ((R + S) / R) * carrierRpm;
  return {
    sunRpm,
    carrierRpm,
    ringRpm,
    outputRpm: ringRpm,
    effectiveRatio: R / (R + S),
  };
}

export function createInitialTransmissionState(id: TransmissionId): TransmissionSimState {
  const cvtRadii = computeCvtPulleyRadii(1.65);
  const baseInput = id === 'ev_drive' ? 1800 : 950;

  let effectiveRatio = MANUAL_RATIOS['1'];
  if (id === 'automatic') effectiveRatio = 4.0;
  else if (id === 'dct') effectiveRatio = DCT_RATIOS[2];
  else if (id === 'cvt') effectiveRatio = 1.65;
  else if (id === 'amt') effectiveRatio = AMT_RATIOS['2'];
  else if (id === 'ev_drive') effectiveRatio = EV_FINAL_RATIO;

  const baseOutput = effectiveRatio === 0 ? 0 : baseInput / effectiveRatio;

  return {
    id,
    inputRpm: baseInput,
    outputRpm: baseOutput,
    effectiveRatio,
    inputAngleRad: 0,
    counterAngleRad: 0,
    outputAngleRad: 0,

    manualGear: '1',
    manualClutchEngaged: true,
    manualSync12: -1,
    manualSync34: 0,
    manualSyncRev: 0,

    autoRange: 'D',
    autoGear: 1,
    autoConverterLockup: false,
    autoSunAngleRad: 0,
    autoCarrierAngleRad: 0,
    autoRingAngleRad: 0,
    autoPlanetSpinRad: 0,

    dctGear: 2,
    dctTargetGear: 2,
    dctPreselectGear: 3,
    dctClutchA: 0,
    dctClutchB: 1,
    dctShiftTimer: 0,

    cvtRatio: 1.65,
    cvtAutoRatio: true,
    cvtPrimaryRadius: cvtRadii.primaryRadius,
    cvtSecondaryRadius: cvtRadii.secondaryRadius,
    cvtBeltOffset: 0,

    amtGear: '2',
    amtTargetGear: '2',
    amtPhase: 'engaged',
    amtPhaseTimer: 0,
    amtClutchClamp: 1,
    amtSyncPos: 0,

    evRegen: false,
    evInterAngleRad: 0,

    throttleOn: false,
    throttleLevel: 0,
    brakeOn: false,
    wheelRpm: baseOutput,
    revLimiterCut: 0,
  };
}

export function stepTransmissionKinematics(
  state: TransmissionSimState,
  dt: number,
  speedScale: number
): TransmissionSimState {
  const next: TransmissionSimState = { ...state };
  const absDt = Math.abs(dt);
  const dir = dt < 0 ? -1 : 1;
  const visualFactor = absDt * Math.max(0.25, speedScale * 12) * dir;
  const inputOmega = (next.inputRpm / 60) * Math.PI * 2;
  next.inputAngleRad += inputOmega * visualFactor;

  if (next.id === 'manual') {
    const targetSync12 = next.manualGear === '1' ? -1 : next.manualGear === '2' ? 1 : 0;
    const targetSync34 = next.manualGear === '3' ? -1 : next.manualGear === '4' ? 1 : 0;
    const targetSyncRev = next.manualGear === 'R' ? 1 : 0;
    const lerp = Math.min(1, absDt * 14);
    next.manualSync12 += (targetSync12 - next.manualSync12) * lerp;
    next.manualSync34 += (targetSync34 - next.manualSync34) * lerp;
    next.manualSyncRev += (targetSyncRev - next.manualSyncRev) * lerp;

    const ratio = MANUAL_RATIOS[next.manualGear];
    if (!next.manualClutchEngaged || ratio === 0) {
      next.effectiveRatio = 0;
      next.outputRpm = next.outputRpm * 0.85;
      next.counterAngleRad += (next.manualClutchEngaged ? -inputOmega * 0.65 : 0) * visualFactor;
    } else {
      next.effectiveRatio = ratio;
      next.outputRpm = next.inputRpm / ratio;
      next.counterAngleRad -= inputOmega * 0.65 * visualFactor;
    }
    const outputOmega = (next.outputRpm / 60) * Math.PI * 2;
    next.outputAngleRad += outputOmega * visualFactor;
    return next;
  }

  if (next.id === 'automatic') {
    let autoGear: 1 | 2 | 3 | 4 = next.autoGear;
    if (next.autoRange === 'D') {
      // Preserve speed-scheduled gear if managed by drivetrain dynamics, else use inputRpm bands
      if (next.wheelRpm <= 0 && next.inputRpm > 0) {
        if (next.inputRpm > 4800) autoGear = 4;
        else if (next.inputRpm > 3400) autoGear = 3;
        else if (next.inputRpm > 2000) autoGear = 2;
        else autoGear = 1;
      }
    } else {
      autoGear = 1;
    }
    next.autoGear = autoGear;
    next.autoConverterLockup = next.autoRange === 'D' && autoGear >= 3 && next.inputRpm >= 2600;

    const speeds = computePlanetaryAngularSpeeds(next.inputRpm, next.autoRange, autoGear);
    next.effectiveRatio = speeds.effectiveRatio;
    next.outputRpm = speeds.outputRpm;

    const toRad = (rpmVal: number) => (rpmVal / 60) * Math.PI * 2 * visualFactor;
    next.autoSunAngleRad += toRad(speeds.sunRpm);
    next.autoCarrierAngleRad += toRad(speeds.carrierRpm);
    next.autoRingAngleRad += toRad(speeds.ringRpm);
    next.autoPlanetSpinRad += toRad(speeds.sunRpm - speeds.carrierRpm) * 1.4;
    next.outputAngleRad += toRad(speeds.outputRpm);
    return next;
  }

  if (next.id === 'dct') {
    const SHIFT_DURATION = 0.35;
    if (next.dctTargetGear !== next.dctGear) {
      next.dctShiftTimer += absDt;
      const p = Math.min(1, next.dctShiftTimer / SHIFT_DURATION);
      const targetOdd = next.dctTargetGear % 2 === 1;
      if (p < 1) {
        next.dctClutchA = targetOdd ? p : 1 - p;
        next.dctClutchB = 1 - next.dctClutchA;
      } else {
        next.dctGear = next.dctTargetGear;
        next.dctShiftTimer = 0;
        next.dctClutchA = targetOdd ? 1 : 0;
        next.dctClutchB = targetOdd ? 0 : 1;
        next.dctPreselectGear = (next.dctGear < 6 ? next.dctGear + 1 : 5) as DctGear;
      }
    } else {
      const activeOdd = next.dctGear % 2 === 1;
      next.dctClutchA = activeOdd ? 1 : 0;
      next.dctClutchB = activeOdd ? 0 : 1;
      next.dctPreselectGear = (next.dctGear < 6 ? next.dctGear + 1 : 5) as DctGear;
    }

    const activeRatio = DCT_RATIOS[next.dctGear];
    const targetRatio = DCT_RATIOS[next.dctTargetGear];
    const blend = next.dctTargetGear !== next.dctGear ? Math.min(1, next.dctShiftTimer / SHIFT_DURATION) : 0;
    next.effectiveRatio = activeRatio + (targetRatio - activeRatio) * blend;
    next.outputRpm = next.inputRpm / next.effectiveRatio;

    const outputOmega = (next.outputRpm / 60) * Math.PI * 2;
    next.counterAngleRad -= inputOmega * 0.7 * visualFactor;
    next.outputAngleRad += outputOmega * visualFactor;
    return next;
  }

  if (next.id === 'cvt') {
    const { primaryRadius, secondaryRadius } = computeCvtPulleyRadii(next.cvtRatio);
    next.cvtPrimaryRadius = primaryRadius;
    next.cvtSecondaryRadius = secondaryRadius;
    next.effectiveRatio = next.cvtRatio;
    next.outputRpm = next.inputRpm / next.cvtRatio;

    const outputOmega = (next.outputRpm / 60) * Math.PI * 2;
    next.outputAngleRad += outputOmega * visualFactor;
    next.cvtBeltOffset = (next.cvtBeltOffset + inputOmega * primaryRadius * visualFactor * 0.15) % 24;
    return next;
  }

  if (next.id === 'amt') {
    if (next.amtTargetGear !== next.amtGear && next.amtPhase === 'engaged') {
      next.amtPhase = 'disengaging';
      next.amtPhaseTimer = 0;
    }

    if (next.amtPhase !== 'engaged') {
      next.amtPhaseTimer += absDt;
      if (next.amtPhaseTimer < 0.25) {
        next.amtPhase = 'disengaging';
        next.amtClutchClamp = Math.max(0, 1 - next.amtPhaseTimer / 0.25);
      } else if (next.amtPhaseTimer < 0.55) {
        next.amtPhase = 'shifting';
        next.amtClutchClamp = 0;
        next.amtSyncPos = (next.amtPhaseTimer - 0.25) / 0.3;
        if (next.amtPhaseTimer >= 0.5) {
          next.amtGear = next.amtTargetGear;
        }
      } else if (next.amtPhaseTimer < 0.85) {
        next.amtPhase = 'engaging';
        next.amtGear = next.amtTargetGear;
        next.amtClutchClamp = Math.min(1, (next.amtPhaseTimer - 0.55) / 0.3);
        next.amtSyncPos = 1;
      } else {
        next.amtPhase = 'engaged';
        next.amtGear = next.amtTargetGear;
        next.amtPhaseTimer = 0;
        next.amtClutchClamp = 1;
        next.amtSyncPos = 0;
      }
    }

    const ratio = AMT_RATIOS[next.amtGear];
    if (ratio === 0 || next.amtClutchClamp < 0.15) {
      next.effectiveRatio = 0;
      next.outputRpm = next.outputRpm * 0.9;
    } else {
      next.effectiveRatio = ratio;
      next.outputRpm = (next.inputRpm / ratio) * next.amtClutchClamp;
    }
    const outputOmega = (next.outputRpm / 60) * Math.PI * 2;
    next.counterAngleRad -= inputOmega * 0.65 * visualFactor;
    next.outputAngleRad += outputOmega * visualFactor;
    return next;
  }

  // EV single-speed
  next.effectiveRatio = EV_FINAL_RATIO;
  next.outputRpm = next.inputRpm / EV_FINAL_RATIO;
  const interOmega = -(inputOmega / 3.0);
  const outOmega = (next.outputRpm / 60) * Math.PI * 2;
  next.evInterAngleRad += interOmega * visualFactor;
  next.outputAngleRad += outOmega * visualFactor;
  return next;
}

const MAX_INPUT_RPM: Record<TransmissionId, number> = {
  manual: 7500,
  automatic: 6800,
  dct: 8500,
  cvt: 6500,
  amt: 7200,
  ev_drive: 16000,
};

const IDLE_INPUT_RPM: Record<TransmissionId, number> = {
  manual: 850,
  automatic: 750,
  dct: 850,
  cvt: 950,
  amt: 850,
  ev_drive: 0,
};

function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getTorqueCurveMultiplier(rpm: number, idleRpm: number, maxRpm: number): number {
  const norm = clampNum((rpm - idleRpm) / Math.max(1, maxRpm - idleRpm), 0, 1);
  // Broad mid-range torque swell with gentle high-RPM taper
  return 0.65 + 0.55 * Math.sin(norm * Math.PI * 0.85) - Math.max(0, norm - 0.88) * 2.2;
}

/**
 * Integrates realistic Throttle ON/OFF, wheel momentum, clutch decoupling,
 * upshift RPM drop, downshift rev-match surge, rev-limiter bounce, and braking
 * for the interactive Transmission Lab experience.
 */
export function stepDrivetrainDynamics(
  state: TransmissionSimState,
  dt: number,
  speedScale: number
): TransmissionSimState {
  const next: TransmissionSimState = { ...state };
  const simSpeed = clampNum(speedScale * 30, 0.35, 3.0);
  const effDt = Math.min(0.05, Math.abs(dt)) * simSpeed;
  if (effDt <= 0) return next;

  const idleRpm = IDLE_INPUT_RPM[next.id];
  const maxRpm = MAX_INPUT_RPM[next.id];
  const limiterThreshold = maxRpm - 180;

  // Smooth pedal response (~130ms open, ~110ms snap-close)
  const targetThrottle = next.throttleOn && !next.brakeOn ? 1 : 0;
  const throttleRate = targetThrottle > next.throttleLevel ? 7.5 : 9.2;
  next.throttleLevel = clampNum(
    next.throttleLevel + (targetThrottle - next.throttleLevel) * Math.min(1, effDt * throttleRate),
    0,
    1
  );

  // Determine mechanical coupling & ratio for current transmission state
  let coupled = false;
  let activeRatio = 0;

  if (next.id === 'manual') {
    activeRatio = MANUAL_RATIOS[next.manualGear];
    coupled = next.manualClutchEngaged && activeRatio !== 0;
  } else if (next.id === 'automatic') {
    if (next.autoRange === 'D') {
      // Hysteretic vehicle-speed + throttle shift schedule
      const w = next.wheelRpm;
      const upBias = next.throttleLevel * 450;
      let g = next.autoGear;
      if (g === 1 && w > 1150 + upBias * 0.8) g = 2;
      else if (g === 2 && w > 2800 + upBias * 1.3) g = 3;
      else if (g === 3 && w > 4200 + upBias * 1.4) g = 4;
      else if (g === 4 && w < 3100) g = 3;
      else if (g === 3 && w < 1900) g = 2;
      else if (g === 2 && w < 720) g = 1;
      next.autoGear = g;
    }
    const speeds = computePlanetaryAngularSpeeds(next.inputRpm, next.autoRange, next.autoGear);
    activeRatio = speeds.effectiveRatio;
    coupled = next.autoRange === 'D' || next.autoRange === 'R';
  } else if (next.id === 'dct') {
    const activeR = DCT_RATIOS[next.dctGear];
    const targetR = DCT_RATIOS[next.dctTargetGear];
    const blend = next.dctTargetGear !== next.dctGear ? clampNum(next.dctShiftTimer / 0.35, 0, 1) : 0;
    activeRatio = activeR + (targetR - activeR) * blend;
    coupled = true;
  } else if (next.id === 'cvt') {
    if (next.cvtAutoRatio) {
      // Continuously vary ratio to keep engine smoothly in its 4200-5200 RPM sweet spot under throttle
      const targetEngineRpm =
        next.throttleLevel > 0.15
          ? 2400 + next.throttleLevel * 2800
          : 1150 + Math.min(1800, Math.abs(next.wheelRpm) * 0.35);
      const desiredRatio =
        Math.abs(next.wheelRpm) > 350
          ? clampNum(targetEngineRpm / Math.max(100, Math.abs(next.wheelRpm)), 0.48, 2.6)
          : 2.6;
      next.cvtRatio += (desiredRatio - next.cvtRatio) * Math.min(1, effDt * 2.8);
    }
    activeRatio = next.cvtRatio;
    coupled = true;
  } else if (next.id === 'amt') {
    activeRatio = AMT_RATIOS[next.amtGear];
    coupled =
      activeRatio !== 0 &&
      next.amtPhase !== 'disengaging' &&
      next.amtPhase !== 'shifting' &&
      next.amtClutchClamp >= 0.2;
  } else {
    activeRatio = EV_FINAL_RATIO;
    coupled = true;
  }

  // Rolling drag & braking on wheel momentum
  const aeroDrag = next.wheelRpm * 0.055 * effDt;
  if (next.brakeOn) {
    const brakeStep = 2600 * effDt;
    if (Math.abs(next.wheelRpm) <= brakeStep) {
      next.wheelRpm = 0;
      next.brakeOn = false;
    } else {
      next.wheelRpm -= Math.sign(next.wheelRpm) * brakeStep;
    }
  } else {
    next.wheelRpm -= aeroDrag;
  }

  // EV Regenerative Braking when coasting off-throttle
  if (next.id === 'ev_drive' && next.evRegen && next.throttleLevel < 0.08 && !next.brakeOn) {
    const regenStep = 920 * effDt;
    if (Math.abs(next.wheelRpm) <= regenStep) {
      next.wheelRpm = 0;
    } else {
      next.wheelRpm -= Math.sign(next.wheelRpm) * regenStep;
    }
  }

  // Soft rev-limiter check
  const atLimiter = next.id !== 'ev_drive' && next.inputRpm >= limiterThreshold && next.throttleLevel > 0.25;
  next.revLimiterCut = atLimiter ? 1 : 0;

  if (coupled && activeRatio !== 0) {
    const absRatio = Math.abs(activeRatio);
    const dirSign = activeRatio < 0 ? -1 : 1;

    // Effective torque drive (reduced automatically during AMT clutch engagement fade or rev limiter)
    const clampScale = next.id === 'amt' ? next.amtClutchClamp : 1.0;
    const effectiveThrottle = atLimiter ? 0.02 : next.throttleLevel * clampScale;

    if (next.id === 'ev_drive') {
      // Smooth instant EV torque up to 16,000 RPM motor limit
      const evMaxWheel = maxRpm / EV_FINAL_RATIO;
      if (effectiveThrottle > 0.02) {
        const taper = clampNum(1 - (Math.abs(next.wheelRpm) / evMaxWheel) * 0.35, 0.2, 1.0);
        next.wheelRpm = clampNum(
          next.wheelRpm + effectiveThrottle * 520 * taper * effDt,
          0,
          evMaxWheel
        );
      }
      next.inputRpm = Math.abs(next.wheelRpm) * EV_FINAL_RATIO;
      return next;
    }

    // Internal combustion engine + gearbox torque multiplication
    if (effectiveThrottle > 0.02 && !next.brakeOn) {
      const torqueMult = getTorqueCurveMultiplier(next.inputRpm, idleRpm, maxRpm);
      const wheelAccel = dirSign * effectiveThrottle * Math.max(0.35, torqueMult) * absRatio * 235;
      next.wheelRpm += wheelAccel * effDt;
    } else if (!next.brakeOn) {
      // Gentle engine braking + coasting
      const engineBrake = (110 + Math.max(0, next.inputRpm - idleRpm) * 0.08) / Math.max(0.9, absRatio);
      if (dirSign > 0 && next.wheelRpm > 0) {
        const minIdleWheel = idleRpm / absRatio;
        next.wheelRpm = Math.max(minIdleWheel, next.wheelRpm - engineBrake * effDt);
      } else if (dirSign < 0 && next.wheelRpm < 0) {
        const maxIdleWheel = -idleRpm / absRatio;
        next.wheelRpm = Math.min(maxIdleWheel, next.wheelRpm + engineBrake * effDt);
      } else if (Math.abs(next.wheelRpm) < 120) {
        // Gentle idle creep into selected direction
        next.wheelRpm += dirSign * 140 * effDt;
      } else {
        // Opposing gear braking (e.g. shifted to Reverse while rolling forward)
        next.wheelRpm += dirSign * 650 * effDt;
      }
    }

    // Prevent wheel speed from overspinning engine beyond maxRpm
    const maxWheelForGear = (maxRpm - (atLimiter ? 140 : 0)) / absRatio;
    if (Math.abs(next.wheelRpm) > maxWheelForGear) {
      next.wheelRpm = Math.sign(next.wheelRpm) * maxWheelForGear;
    }

    // Coupled engine RPM follows wheel momentum * gear ratio!
    // Upshifting 1 -> 2 drops targetInputRpm cleanly; downshifting raises it!
    let targetInputRpm = Math.max(idleRpm, Math.abs(next.wheelRpm) * absRatio);

    // Automatic torque-converter slip lets engine flare slightly higher on throttle launch
    if (next.id === 'automatic' && !next.autoConverterLockup && next.throttleLevel > 0.1) {
      targetInputRpm = Math.min(maxRpm - 100, targetInputRpm + 380 * next.throttleLevel);
    }

    if (atLimiter) {
      targetInputRpm = maxRpm - 180 + Math.sin(next.inputAngleRad * 0.8) * 75;
    }

    const syncRate = next.id === 'dct' || next.id === 'cvt' ? 22 : 16;
    next.inputRpm += (targetInputRpm - next.inputRpm) * Math.min(1, effDt * syncRate);
  } else {
    // Disengaged (Manual clutch pressed, Neutral, Park, or AMT mid-shift torque cut)
    if (next.id === 'automatic' && next.autoRange === 'P') {
      next.wheelRpm = 0;
    } else if (!next.brakeOn) {
      // Pure vehicle coast resistance without engine drag
      next.wheelRpm -= next.wheelRpm * 0.14 * effDt;
      if (Math.abs(next.wheelRpm) < 4) next.wheelRpm = 0;
    }

    // AMT cuts throttle automatically during gear change
    const allowFreeRev = next.id !== 'amt' && next.throttleLevel > 0.05;
    if (allowFreeRev) {
      const cap = next.id === 'automatic' && next.autoRange === 'P' ? 4600 : maxRpm;
      if (next.inputRpm >= cap - 150) {
        next.inputRpm = cap - 170 + Math.sin(next.inputAngleRad * 0.9) * 85;
        next.revLimiterCut = 1;
      } else {
        next.inputRpm = Math.min(cap, next.inputRpm + next.throttleLevel * 5600 * effDt);
      }
    } else {
      // Smooth free-fall back toward idle RPM
      next.inputRpm += (idleRpm - next.inputRpm) * Math.min(1, effDt * 4.8);
    }
  }

  next.inputRpm = clampNum(next.inputRpm, idleRpm, maxRpm);
  return next;
}

/**
 * Combined 60fps simulation step for Transmission Lab:
 * integrates throttle ON/OFF + vehicle wheel momentum, runs shaft kinematics,
 * and keeps the output shaft coasting smoothly on wheel momentum during clutch/shift pauses.
 */
export function stepTransmissionWithDrivetrain(
  state: TransmissionSimState,
  dt: number,
  speedScale: number
): TransmissionSimState {
  const dyn = stepDrivetrainDynamics(state, dt, speedScale);
  const kin = stepTransmissionKinematics(dyn, dt, speedScale);

  // When disengaged (clutch pressed, Neutral, or AMT mid-shift), keep output shaft spinning at physical wheel momentum
  if (kin.effectiveRatio === 0 && !(kin.id === 'automatic' && kin.autoRange === 'P')) {
    const absDt = Math.abs(dt);
    const dir = dt < 0 ? -1 : 1;
    const visualFactor = absDt * Math.max(0.25, speedScale * 12) * dir;
    kin.outputRpm = kin.wheelRpm;
    kin.outputAngleRad = dyn.outputAngleRad + ((kin.outputRpm / 60) * Math.PI * 2) * visualFactor;
  }

  return kin;
}

export function getTransmissionHeadline(state: TransmissionSimState): string {
  switch (state.id) {
    case 'manual':
      if (!state.manualClutchEngaged) return 'CLUTCH PRESSED · INPUT SHAFT DISCONNECTED';
      if (state.manualGear === 'N') return 'NEUTRAL · ALL SYNCHRONIZERS CENTERED';
      if (state.manualGear === 'R') return 'REVERSE IDLER ENGAGED · OUTPUT REVERSED';
      return `GEAR ${state.manualGear} LOCKED · ${MANUAL_RATIOS[state.manualGear].toFixed(2)}:1 RATIO`;
    case 'automatic':
      if (state.autoRange === 'P') return 'PARK PAWL LOCKED · OUTPUT IMMOBILIZED';
      if (state.autoRange === 'N') return 'NEUTRAL · PLANETARY ELEMENTS UNCLAMPED';
      if (state.autoRange === 'R') return 'REVERSE · CARRIER HELD, RING REVERSES';
      return `DRIVE GEAR ${state.autoGear} · ${state.autoConverterLockup ? 'CONVERTER LOCKED' : 'TORQUE MULTIPLYING'}`;
    case 'dct':
      if (state.dctTargetGear !== state.dctGear) {
        return `CROSS-FADING CLUTCHES · GEAR ${state.dctGear} → ${state.dctTargetGear}`;
      }
      return `GEAR ${state.dctGear} ACTIVE · GEAR ${state.dctPreselectGear} PRE-SELECTED`;
    case 'cvt':
      return `STEPLESS VARIATOR · ${state.cvtRatio.toFixed(2)}:1 PULLEY RATIO`;
    case 'amt':
      if (state.amtPhase !== 'engaged') {
        return `ACTUATOR ${state.amtPhase.toUpperCase()} → GEAR ${state.amtTargetGear}`;
      }
      return state.amtGear === 'N'
        ? 'NEUTRAL · ELECTRO-HYDRAULIC STANDBY'
        : `AUTOMATED GEAR ${state.amtGear} ENGAGED`;
    case 'ev_drive':
      return state.evRegen
        ? 'REGENERATIVE BRAKING · WHEELS CHARGING BATTERY'
        : '9.0:1 TWO-STAGE HELICAL REDUCTION · INSTANT TORQUE';
  }
}

export function getActiveSequenceStep(state: TransmissionSimState): number {
  switch (state.id) {
    case 'manual':
      if (!state.manualClutchEngaged) return 1;
      if (state.manualGear === 'N') return 2;
      return 4;
    case 'automatic':
      if (state.autoRange === 'P' || state.autoRange === 'N') return 2;
      if (state.autoConverterLockup) return 4;
      return state.inputRpm < 1500 ? 1 : 2;
    case 'dct':
      if (state.dctTargetGear !== state.dctGear) return 3;
      return 2;
    case 'cvt':
      if (state.cvtRatio >= 2.0) return 1;
      if (state.cvtRatio <= 0.8) return 4;
      return 3;
    case 'amt':
      if (state.amtPhase === 'disengaging') return 1;
      if (state.amtPhase === 'shifting') return 2;
      if (state.amtPhase === 'engaging') return 3;
      return 4;
    case 'ev_drive':
      if (state.evRegen) return 4;
      if (state.inputRpm < 1800) return 1;
      return 3;
  }
}
