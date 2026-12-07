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
  const baseInput = id === 'ev_drive' ? 5400 : 2200;

  let effectiveRatio = MANUAL_RATIOS['1'];
  if (id === 'automatic') effectiveRatio = 4.0;
  else if (id === 'dct') effectiveRatio = DCT_RATIOS[2];
  else if (id === 'cvt') effectiveRatio = 1.65;
  else if (id === 'amt') effectiveRatio = AMT_RATIOS['2'];
  else if (id === 'ev_drive') effectiveRatio = EV_FINAL_RATIO;

  return {
    id,
    inputRpm: baseInput,
    outputRpm: effectiveRatio === 0 ? 0 : baseInput / effectiveRatio,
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
    let autoGear: 1 | 2 | 3 | 4 = 1;
    if (next.autoRange === 'D') {
      if (next.inputRpm > 4800) autoGear = 4;
      else if (next.inputRpm > 3400) autoGear = 3;
      else if (next.inputRpm > 2000) autoGear = 2;
      else autoGear = 1;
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
