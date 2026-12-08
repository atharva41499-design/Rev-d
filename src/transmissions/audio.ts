import { EV_FINAL_RATIO, MANUAL_RATIOS, TransmissionId } from './catalog';
import {
  AMT_RATIOS,
  DCT_RATIOS,
  TransmissionSimState,
} from './kinematics';

export interface TransmissionAcousticProfile {
  /** Primary helical/planetary gear-tooth count scale for meshing cadence */
  meshTeethFactor: number;
  /** Cast-aluminum gearbox case low resonance (Hz) */
  caseLowHz: number;
  /** Gearbox mid-cavity / gear whine formant (Hz) */
  caseMidHz: number;
  /** Viscous oil-bath & bearing bed level (0..1) */
  oilChurnMix: number;
  /** Tooth-to-tooth micro-jitter for organic non-buzz mechanical feel */
  toothJitter: number;
  /** Straight-cut spur emphasis in Reverse (0..1) */
  reverseSpurMix: number;
}

export const TRANSMISSION_ACOUSTIC_PROFILES: Record<
  TransmissionId,
  TransmissionAcousticProfile
> = {
  manual: {
    meshTeethFactor: 0.42,
    caseLowHz: 175,
    caseMidHz: 620,
    oilChurnMix: 0.34,
    toothJitter: 0.08,
    reverseSpurMix: 0.95,
  },
  automatic: {
    meshTeethFactor: 0.48,
    caseLowHz: 155,
    caseMidHz: 540,
    oilChurnMix: 0.52,
    toothJitter: 0.05,
    reverseSpurMix: 0.55,
  },
  dct: {
    meshTeethFactor: 0.45,
    caseLowHz: 185,
    caseMidHz: 680,
    oilChurnMix: 0.38,
    toothJitter: 0.06,
    reverseSpurMix: 0.4,
  },
  cvt: {
    meshTeethFactor: 0.55,
    caseLowHz: 165,
    caseMidHz: 740,
    oilChurnMix: 0.46,
    toothJitter: 0.04,
    reverseSpurMix: 0,
  },
  amt: {
    meshTeethFactor: 0.44,
    caseLowHz: 180,
    caseMidHz: 650,
    oilChurnMix: 0.35,
    toothJitter: 0.08,
    reverseSpurMix: 0.9,
  },
  ev_drive: {
    meshTeethFactor: 0.52,
    caseLowHz: 195,
    caseMidHz: 860,
    oilChurnMix: 0.16,
    toothJitter: 0.02,
    reverseSpurMix: 0,
  },
};

export interface ComputedTransmissionAudioParams {
  inputNorm: number;
  outputNorm: number;
  coupling: number;
  meshHz: number;
  secondaryMeshHz: number;
  reverseAmount: number;
  converterSlip: number;
  cvtBeltMode: number;
  cvtBeltHz: number;
  evMode: number;
  evMotorHz: number;
  evRegen: number;
  caseLowDynamicHz: number;
  caseMidDynamicHz: number;
  oilChurnGain: number;
  engineMix: number;
  engineFiringHz: number;
  engineThrottle: number;
  revLimiterCut: number;
  masterGain: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeTransmissionAudioParams(
  state: TransmissionSimState,
  id: TransmissionId
): ComputedTransmissionAudioParams {
  const prof = TRANSMISSION_ACOUSTIC_PROFILES[id];
  const maxInput = id === 'ev_drive' ? 16000 : 7500;
  const inputRpm = Math.max(0, state.inputRpm);
  const absOutputRpm = Math.abs(state.outputRpm);
  const inputNorm = clamp(inputRpm / maxInput, 0, 1);
  const outputNorm = clamp(absOutputRpm / maxInput, 0, 1);

  let coupling = state.effectiveRatio !== 0 ? 1.0 : 0.0;
  let reverseAmount = state.effectiveRatio < 0 ? 1.0 : 0.0;
  let converterSlip = 0;
  let cvtBeltMode = 0;
  let cvtBeltHz = 80;
  let evMode = 0;
  let evMotorHz = 60;
  let evRegen = 0;

  const inputRps = inputRpm / 60;
  const outputRps = absOutputRpm / 60;

  let meshHz = Math.max(18, inputRps * prof.meshTeethFactor * 4.5 + outputRps * 3.2);
  let secondaryMeshHz = Math.max(18, outputRps * 6.5);

  if (id === 'manual') {
    coupling = state.manualGear === 'N' ? 0 : state.manualClutchEngaged ? 1.0 : 0.14;
    const gearRatio = Math.abs(MANUAL_RATIOS[state.manualGear] || 0);
    // Lower gears have higher torque/countershaft gear load; 4th direct is quieter & smoother
    const gearWeight = gearRatio > 0 ? clamp(gearRatio / 3.55, 0.35, 1.0) : 0.15;
    meshHz = Math.max(18, inputRps * (5.2 + gearWeight * 4.5) + outputRps * 4.0);
    secondaryMeshHz = Math.max(18, outputRps * 7.5);
  } else if (id === 'automatic') {
    if (state.autoRange === 'P' || state.autoRange === 'N') {
      coupling = 0;
      converterSlip = 0.08 * inputNorm;
    } else {
      coupling = state.autoConverterLockup ? 1.0 : 0.78;
      // Converter slip builds rich ATF fluid vortex when unlocked under speed differential
      const expectedOut =
        state.effectiveRatio !== 0 ? Math.abs(inputRpm / state.effectiveRatio) : 0;
      const slipRatio =
        expectedOut > 10 ? clamp(Math.abs(expectedOut - absOutputRpm) / expectedOut, 0, 1) : 0.35;
      converterSlip = state.autoConverterLockup ? 0.04 : clamp(0.28 + slipRatio * 0.55, 0, 1);
    }
    meshHz = Math.max(20, inputRps * 6.2 + outputRps * 5.8);
    secondaryMeshHz = Math.max(20, (inputRps + outputRps) * 4.1);
  } else if (id === 'dct') {
    const rA = DCT_RATIOS[state.dctGear];
    const rB = DCT_RATIOS[state.dctTargetGear];
    coupling = clamp(state.dctClutchA + state.dctClutchB, 0.5, 1.0);
    // Dual-clutch cross-blend during shift smoothly transitions mesh frequencies
    meshHz = Math.max(22, inputRps * (5.4 + rA * 1.4) + outputRps * 4.4);
    secondaryMeshHz = Math.max(22, inputRps * (5.4 + rB * 1.4) + outputRps * 4.4);
  } else if (id === 'cvt') {
    cvtBeltMode = 1.0;
    coupling = 1.0;
    // Steel push-belt tangential linear speed scales directly with inputRpm * primaryRadius
    const beltSpeedNorm = clamp((inputRpm * state.cvtPrimaryRadius) / (7500 * 55), 0, 1);
    cvtBeltHz = 68 + beltSpeedNorm * 380 + inputNorm * 110;
    meshHz = cvtBeltHz;
    secondaryMeshHz = Math.max(24, outputRps * 6.8);
    converterSlip = 0.14 + 0.18 * clamp(Math.abs(state.cvtRatio - 1.2) / 1.4, 0, 1);
  } else if (id === 'amt') {
    const gearRatio = Math.abs(AMT_RATIOS[state.amtGear] || 0);
    if (state.amtGear === 'N') {
      coupling = 0;
    } else if (state.amtPhase === 'disengaging' || state.amtPhase === 'shifting') {
      coupling = 0.16;
    } else if (state.amtPhase === 'engaging') {
      coupling = clamp(0.25 + state.amtClutchClamp * 0.75, 0.25, 1.0);
    } else {
      coupling = 1.0;
    }
    const gearWeight = gearRatio > 0 ? clamp(gearRatio / 3.6, 0.35, 1.0) : 0.15;
    meshHz = Math.max(18, inputRps * (5.2 + gearWeight * 4.4) + outputRps * 4.0);
    secondaryMeshHz = Math.max(18, outputRps * 7.2);
  } else if (id === 'ev_drive') {
    evMode = 1.0;
    coupling = 1.0;
    evRegen = state.evRegen ? 1.0 : 0.0;
    // Permanent-magnet 3-phase motor electrical/mechanical tone + 9.0:1 helical reducer
    evMotorHz = 48 + inputNorm * 460;
    meshHz = Math.max(28, inputRps * 3.8 + outputRps * (EV_FINAL_RATIO * 1.1));
    secondaryMeshHz = Math.max(28, outputRps * 14.0);
    reverseAmount = 0;
  }

  const caseLowDynamicHz = prof.caseLowHz * (1 + inputNorm * 0.38);
  const caseMidDynamicHz =
    prof.caseMidHz * (0.85 + inputNorm * 0.65 + (reverseAmount > 0.5 ? 0.35 : 0));

  const oilChurnGain =
    prof.oilChurnMix * (0.18 + inputNorm * 0.55 + outputNorm * 0.35) * (0.45 + 0.55 * coupling);

  const activityFactor = clamp(inputNorm * 0.68 + outputNorm * 0.32, 0, 1);
  const engineThrottle = clamp(state.throttleLevel ?? 0, 0, 1);
  const engineMix = id === 'ev_drive' ? 0 : 0.68;
  // 4-stroke 4-cyl/sports-6 primary exhaust firing cadence (2 events/rev)
  const engineFiringHz = Math.max(20, (inputRpm / 60) * 2.0);
  const revLimiterCut = state.revLimiterCut ?? 0;

  const masterGain =
    inputRpm < 10
      ? 0.0001
      : (0.16 + activityFactor * 0.16 + engineThrottle * 0.05) *
        (id === 'ev_drive' ? 0.95 : 0.65 + 0.35 * coupling + converterSlip * 0.2);

  return {
    inputNorm,
    outputNorm,
    coupling,
    meshHz,
    secondaryMeshHz,
    reverseAmount,
    converterSlip,
    cvtBeltMode,
    cvtBeltHz,
    evMode,
    evMotorHz,
    evRegen,
    caseLowDynamicHz,
    caseMidDynamicHz,
    oilChurnGain,
    engineMix,
    engineFiringHz,
    engineThrottle,
    revLimiterCut,
    masterGain: clamp(masterGain, 0.0001, 0.45),
  };
}

export type TransmissionEventKind =
  | 'sync_snick'
  | 'clutch_bite'
  | 'clutch_release'
  | 'pawl_clack'
  | 'hydraulic_shift'
  | 'actuator_whirr'
  | 'regen_relay';

/**
 * Self-contained AudioWorkletProcessor modeling real helical/spur gear-tooth meshing,
 * cast-aluminum gearbox housing resonances, ATF fluid churn & torque converter slip,
 * CVT steel push-belt variator acoustics, EV 3-phase motor/inverter + regen whine,
 * and tactile mechanical shift/clutch/pawl/actuator transients.
 */
const TX_WORKLET_PROCESSOR_CODE = `
class RevdTransmissionDrivetrainProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'inputNorm', defaultValue: 0.3, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'coupling', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'meshHz', defaultValue: 120, minValue: 10, maxValue: 3000, automationRate: 'k-rate' },
      { name: 'secondaryMeshHz', defaultValue: 80, minValue: 10, maxValue: 3000, automationRate: 'k-rate' },
      { name: 'reverseAmount', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'reverseSpurMix', defaultValue: 0.6, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'converterSlip', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'cvtBeltMode', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'evMode', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'evMotorHz', defaultValue: 140, minValue: 20, maxValue: 2000, automationRate: 'k-rate' },
      { name: 'evRegen', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'caseLowHz', defaultValue: 180, minValue: 60, maxValue: 600, automationRate: 'k-rate' },
      { name: 'caseMidHz', defaultValue: 640, minValue: 200, maxValue: 2400, automationRate: 'k-rate' },
      { name: 'oilChurnGain', defaultValue: 0.25, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'toothJitter', defaultValue: 0.06, minValue: 0, maxValue: 0.3, automationRate: 'k-rate' },
      { name: 'engineMix', defaultValue: 0.65, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'engineFiringHz', defaultValue: 32, minValue: 14, maxValue: 400, automationRate: 'k-rate' },
      { name: 'engineThrottle', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'revLimiterCut', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'masterGain', defaultValue: 0.2, minValue: 0, maxValue: 0.6, automationRate: 'k-rate' },
    ];
  }

  constructor() {
    super();
    this.meshPhase = 0;
    this.secPhase = 0;
    this.evPhase = 0;
    this.invPhase = 0;
    this.beltPhase = 0;

    this.toothAmp = 1.0;
    this.toothRateJitter = 1.0;
    this.dcMesh = 0;
    this.dcSec = 0;

    // Paired ICE combustion engine state
    this.engPhase = 0;
    this.engPulseAmp = 1.0;
    this.engStepJitter = 1.0;
    this.engDc = 0;
    this.limiterPhase = 0;
    this.svfEngMuf = [0, 0];
    this.svfEngThroat = [0, 0];
    this.svfEngBark = [0, 0];
    this.svfEngIntake = [0, 0];

    // Mechanical transient event envelopes
    this.snickEnv = 0;
    this.clunkEnv = 0;
    this.clunkPhase = 0;
    this.clunkFreq = 120;
    this.releaseEnv = 0;
    this.fluidShiftEnv = 0;
    this.actuatorEnv = 0;
    this.actuatorPhase = 0;
    this.relayEnv = 0;

    // RNG + pink/brown noise
    this.rng = 0x5A17C0DE;
    this.b0 = 0; this.b1 = 0; this.b2 = 0; this.brown = 0;

    // Cytomic SVF states
    this.svfLow = [0, 0];
    this.svfMid = [0, 0];
    this.svfSpur = [0, 0];
    this.svfOil = [0, 0];
    this.svfSlip = [0, 0];
    this.svfBelt = [0, 0];
    this.svfSnick = [0, 0];
    this.svfRelay = [0, 0];
    this.postLp = 0;

    this.port.onmessage = (e) => {
      const msg = e.data;
      if (!msg || msg.type !== 'event') return;
      if (msg.kind === 'sync_snick') {
        this.snickEnv = 1.0;
        this.clunkEnv = 0.85;
        this.clunkFreq = 135;
        this.clunkPhase = 0;
      } else if (msg.kind === 'clutch_bite') {
        this.clunkEnv = 1.0;
        this.clunkFreq = 92;
        this.clunkPhase = 0;
      } else if (msg.kind === 'clutch_release') {
        this.releaseEnv = 0.9;
      } else if (msg.kind === 'pawl_clack') {
        this.snickEnv = 1.15;
        this.clunkEnv = 0.75;
        this.clunkFreq = 210;
        this.clunkPhase = 0;
      } else if (msg.kind === 'hydraulic_shift') {
        this.fluidShiftEnv = 0.95;
        this.clunkEnv = 0.65;
        this.clunkFreq = 105;
        this.clunkPhase = 0;
      } else if (msg.kind === 'actuator_whirr') {
        this.actuatorEnv = 1.0;
        this.actuatorPhase = 0;
      } else if (msg.kind === 'regen_relay') {
        this.relayEnv = 0.9;
      }
    };
  }

  rand() {
    let x = this.rng;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rng = x | 0;
    return ((x >>> 0) / 4294967296);
  }

  svfStep(state, input, fc, q, sr) {
    const clampedFc = Math.max(25, Math.min(sr * 0.42, fc));
    const g = Math.tan(Math.PI * clampedFc / sr);
    const k = 1 / Math.max(0.45, q);
    const a1 = 1 / (1 + g * (g + k));
    const a2 = g * a1;
    const a3 = g * a2;
    const v3 = input - state[1];
    const v1 = a1 * state[0] + a2 * v3;
    const v2 = state[1] + a2 * state[0] + a3 * v3;
    state[0] = 2 * v1 - state[0];
    state[1] = 2 * v2 - state[1];
    return { bp: v1, lp: v2 };
  }

  process(_inputs, outputs, parameters) {
    const out = outputs[0][0];
    if (!out) return true;

    const sr = sampleRate;
    const inputNorm = parameters.inputNorm[0];
    const coupling = parameters.coupling[0];
    const meshHz = parameters.meshHz[0];
    const secMeshHz = parameters.secondaryMeshHz[0];
    const reverseAmt = parameters.reverseAmount[0];
    const reverseSpurMix = parameters.reverseSpurMix[0];
    const converterSlip = parameters.converterSlip[0];
    const cvtBeltMode = parameters.cvtBeltMode[0];
    const evMode = parameters.evMode[0];
    const evMotorHz = parameters.evMotorHz[0];
    const evRegen = parameters.evRegen[0];
    const caseLowHz = parameters.caseLowHz[0];
    const caseMidHz = parameters.caseMidHz[0];
    const oilChurnGain = parameters.oilChurnGain[0];
    const toothJitter = parameters.toothJitter[0];
    const engineMix = parameters.engineMix[0];
    const engineFiringHz = parameters.engineFiringHz[0];
    const engineThrottle = parameters.engineThrottle[0];
    const revLimiterCut = parameters.revLimiterCut[0];
    const masterGain = parameters.masterGain[0];

    const snickDecay = Math.exp(-1 / (sr * 0.014));
    const clunkDecay = Math.exp(-1 / (sr * 0.042));
    const releaseDecay = Math.exp(-1 / (sr * 0.024));
    const fluidDecay = Math.exp(-1 / (sr * 0.095));
    const actuatorDecay = Math.exp(-1 / (sr * 0.11));
    const relayDecay = Math.exp(-1 / (sr * 0.045));

    for (let i = 0; i < out.length; i++) {
      const w = this.rand() * 2 - 1;
      this.b0 = 0.99765 * this.b0 + w * 0.0990460;
      this.b1 = 0.96300 * this.b1 + w * 0.2965164;
      this.b2 = 0.57000 * this.b2 + w * 1.0526913;
      const pink = (this.b0 + this.b1 + this.b2 + w * 0.1848) * 0.22;
      this.brown = (this.brown + 0.045 * w) / 1.045;
      const brownScaled = this.brown * 2.5;

      let drivetrainBus = 0;

      if (evMode > 0.5) {
        // EV 3-Phase Permanent Magnet Drive + Precision 9.0:1 Helical Reducer + Soft SiC Inverter
        this.evPhase += evMotorHz / sr;
        if (this.evPhase >= 1) this.evPhase -= 1;

        const invFreq = 2150 + inputNorm * 1150 + evRegen * 340;
        this.invPhase += invFreq / sr;
        if (this.invPhase >= 1) this.invPhase -= 1;

        this.meshPhase += meshHz / sr;
        if (this.meshPhase >= 1) this.meshPhase -= 1;

        // Smooth rounded stator electromagnetic wave + helical tooth contact
        const statorTone = (
          Math.sin(this.evPhase * Math.PI * 2) * 0.55 +
          Math.sin(this.evPhase * Math.PI * 4) * 0.24 +
          Math.sin(this.evPhase * Math.PI * 6) * (0.08 + 0.12 * evRegen)
        ) * (0.28 + 0.72 * inputNorm);

        const helicalTooth = Math.sin(this.meshPhase * Math.PI * 2) * 0.16 * inputNorm;
        const invAccent = Math.sin(this.invPhase * Math.PI * 2) * (0.015 + 0.025 * inputNorm + 0.02 * evRegen);

        const evBody = this.svfStep(this.svfLow, statorTone + brownScaled * 0.14 * inputNorm, caseLowHz + inputNorm * 180, 1.5, sr);
        const evWhir = this.svfStep(this.svfMid, helicalTooth + pink * 0.12 * inputNorm, caseMidHz + inputNorm * 950 + evRegen * 280, 2.1, sr);

        drivetrainBus = evBody.lp * 0.7 + evWhir.bp * 0.65 + invAccent;
      } else {
        // Mechanical Gear-Tooth Meshing (Helical / Planetary / CVT Push-Belt)
        this.meshPhase += (meshHz * this.toothRateJitter) / sr;
        if (this.meshPhase >= 1) {
          this.meshPhase -= 1;
          this.toothRateJitter = 1 + (this.rand() - 0.5) * toothJitter;
          this.toothAmp = 1 + (this.rand() - 0.5) * (toothJitter * 1.8);
        }

        this.secPhase += secMeshHz / sr;
        if (this.secPhase >= 1) this.secPhase -= 1;

        // Smooth rounded tooth-engagement pulse (no harsh sawtooth/square buzz)
        const mp = this.meshPhase;
        const toothPulse = Math.sin(Math.min(1, mp * 2.4) * Math.PI) * Math.exp(-mp * 2.2) * this.toothAmp;
        this.dcMesh += (toothPulse - this.dcMesh) * 0.0025;
        const acMesh = toothPulse - this.dcMesh;

        const sp = this.secPhase;
        const secPulse = Math.sin(Math.min(1, sp * 2.2) * Math.PI) * Math.exp(-sp * 2.4);
        this.dcSec += (secPulse - this.dcSec) * 0.0025;
        const acSec = secPulse - this.dcSec;

        const gearLoad = 0.18 + 0.82 * coupling;
        const meshExciter = (acMesh * 0.72 + acSec * 0.38) * gearLoad * (0.3 + 0.7 * inputNorm);

        const lowRes = this.svfStep(this.svfLow, meshExciter, caseLowHz, 2.0, sr);
        const midRes = this.svfStep(this.svfMid, meshExciter + pink * 0.06 * gearLoad, caseMidHz, 2.2, sr);

        drivetrainBus += lowRes.bp * 0.65 + lowRes.lp * 0.3 + midRes.bp * (0.35 + 0.45 * coupling);

        // Straight-cut Reverse spur gear whine
        if (reverseAmt > 0.05 && reverseSpurMix > 0.05) {
          const spurFc = 920 + inputNorm * 1450;
          const spur = this.svfStep(this.svfSpur, acMesh * 0.9 + pink * 0.12, spurFc, 3.4, sr);
          drivetrainBus += spur.bp * reverseAmt * reverseSpurMix * (0.35 + 0.55 * inputNorm);
        }

        // CVT Steel Push-Belt Variator Whir
        if (cvtBeltMode > 0.5) {
          this.beltPhase += (meshHz * 1.45) / sr;
          if (this.beltPhase >= 1) this.beltPhase -= 1;
          const beltSeg = Math.sin(this.beltPhase * Math.PI * 2) * (0.28 + 0.55 * inputNorm) + pink * 0.2;
          const beltRes = this.svfStep(this.svfBelt, beltSeg, 460 + inputNorm * 720, 2.4, sr);
          drivetrainBus += beltRes.bp * 0.55;
        }

        // Oil-bath bearing churn & Torque Converter ATF hydraulic vortex
        const oilRes = this.svfStep(this.svfOil, brownScaled * 0.7 + pink * 0.35, 190 + inputNorm * 240, 1.1, sr);
        drivetrainBus += (oilRes.lp * 0.5 + oilRes.bp * 0.55) * oilChurnGain;

        if (converterSlip > 0.02) {
          const slipFc = 380 + inputNorm * 580 + this.fluidShiftEnv * 450;
          const slipRes = this.svfStep(this.svfSlip, pink, slipFc, 1.4, sr);
          drivetrainBus += slipRes.bp * (converterSlip * 0.42 + this.fluidShiftEnv * 0.35);
        }
      }

      // Mechanical Tactile Events (Synchronizer snick, Clutch bite, Pawl clack, AMT actuator)
      let eventBus = 0;
      if (this.snickEnv > 0.002) {
        this.snickEnv *= snickDecay;
        const snickRes = this.svfStep(this.svfSnick, w * this.snickEnv, 1850, 3.6, sr);
        eventBus += snickRes.bp * 0.55;
      }
      if (this.clunkEnv > 0.002) {
        this.clunkEnv *= clunkDecay;
        this.clunkPhase += this.clunkFreq / sr;
        if (this.clunkPhase >= 1) this.clunkPhase -= 1;
        eventBus += Math.sin(this.clunkPhase * Math.PI * 2) * this.clunkEnv * 0.42;
      }
      if (this.releaseEnv > 0.002) {
        this.releaseEnv *= releaseDecay;
        eventBus += pink * this.releaseEnv * 0.35;
      }
      if (this.fluidShiftEnv > 0.002) {
        this.fluidShiftEnv *= fluidDecay;
      }
      if (this.actuatorEnv > 0.002) {
        this.actuatorEnv *= actuatorDecay;
        const actHz = 620 + (1 - this.actuatorEnv) * 320;
        this.actuatorPhase += actHz / sr;
        if (this.actuatorPhase >= 1) this.actuatorPhase -= 1;
        eventBus += Math.sin(this.actuatorPhase * Math.PI * 2) * this.actuatorEnv * 0.14;
      }
      if (this.relayEnv > 0.002) {
        this.relayEnv *= relayDecay;
        const relRes = this.svfStep(this.svfRelay, w * this.relayEnv, 2400, 3.0, sr);
        eventBus += relRes.bp * 0.28;
      }

      // Paired ICE Engine Voice (for Mechanical / Automatic / DCT / CVT / AMT)
      let engineBus = 0;
      if (engineMix > 0.02) {
        this.limiterPhase += 16.5 / sr;
        if (this.limiterPhase >= 1) this.limiterPhase -= 1;
        const cutGate = revLimiterCut > 0.5 && this.limiterPhase < 0.38 ? 0.14 : 1.0;

        this.engPhase += (engineFiringHz * this.engStepJitter) / sr;
        if (this.engPhase >= 1) {
          this.engPhase -= 1;
          this.engStepJitter = 1 + (this.rand() - 0.5) * 0.08;
          this.engPulseAmp = 1 + (this.rand() - 0.5) * 0.18;
        }

        const ep = this.engPhase;
        const blowdown = Math.sin(Math.min(1, ep * 2.5) * Math.PI) * Math.exp(-ep * 2.4) * this.engPulseAmp * cutGate;
        this.engDc += (blowdown - this.engDc) * 0.0025;
        const acCombust = blowdown - this.engDc;

        const mufHz = 95 + inputNorm * 95 + engineThrottle * 35;
        const thrHz = 210 + inputNorm * 380 + engineThrottle * 140;
        const brkHz = 620 + inputNorm * 880 + engineThrottle * 240;

        const eMuf = this.svfStep(this.svfEngMuf, acCombust, mufHz, 1.3, sr);
        const eThr = this.svfStep(this.svfEngThroat, acCombust, thrHz, 1.5, sr);
        const eBrk = this.svfStep(this.svfEngBark, acCombust * (0.35 + engineThrottle * 0.65), brkHz, 1.3, sr);
        const eIn = this.svfStep(
          this.svfEngIntake,
          (pink * 0.65 + brownScaled * 0.35) * (0.08 + engineThrottle * 0.92),
          320 + inputNorm * 720 + engineThrottle * 220,
          1.2,
          sr
        );

        const crankRumble = Math.sin(this.engPhase * Math.PI) * 0.22 * (0.5 + engineThrottle * 0.5);
        engineBus =
          (eMuf.lp * 0.68 + eMuf.bp * 0.42 + eThr.bp * (0.4 + engineThrottle * 0.45) + eBrk.bp * (0.28 + engineThrottle * 0.42) + eIn.bp * 0.48 + crankRumble) *
          engineMix;
      }

      const combined = drivetrainBus * 0.72 + engineBus * 0.85 + eventBus;
      const warmed = Math.tanh(combined * 1.25);
      this.postLp += (warmed - this.postLp) * 0.44;
      out[i] = this.postLp * masterGain;
    }

    return true;
  }
}

registerProcessor('revd-transmission-drivetrain', RevdTransmissionDrivetrainProcessor);
`;

export class TransmissionAudioSynth {
  private ctx: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGainNode: GainNode | null = null;

  // Fallback chain for non-AudioWorklet environments
  private fallbackOsc: OscillatorNode | null = null;
  private fallbackFilter: BiquadFilterNode | null = null;
  private fallbackGain: GainNode | null = null;

  private blobUrl: string | null = null;
  private enabled = false;
  private workletReady = false;
  private prevState: TransmissionSimState | null = null;

  isEnabled(): boolean {
    return this.enabled;
  }

  enable(): void {
    if (this.enabled || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 12;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.14;

      const masterGainNode = ctx.createGain();
      masterGainNode.gain.value = 0.0001;

      compressor.connect(masterGainNode);
      masterGainNode.connect(ctx.destination);

      this.compressor = compressor;
      this.masterGainNode = masterGainNode;
      this.enabled = true;
      this.workletReady = false;
      this.prevState = null;

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      if (ctx.audioWorklet && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
        void this.initWorklet(ctx, compressor);
      } else {
        this.initFallback(ctx, compressor);
      }
    } catch {
      this.disable();
    }
  }

  private async initWorklet(ctx: AudioContext, destination: AudioNode): Promise<void> {
    try {
      const blob = new Blob([TX_WORKLET_PROCESSOR_CODE], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      this.blobUrl = url;
      await ctx.audioWorklet.addModule(url);

      if (!this.enabled || this.ctx !== ctx) return;
      const node = new AudioWorkletNode(ctx, 'revd-transmission-drivetrain', {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [1],
      });
      node.connect(destination);
      this.workletNode = node;
      this.workletReady = true;
    } catch {
      if (this.enabled && this.ctx === ctx) {
        this.initFallback(ctx, destination);
      }
    }
  }

  private initFallback(ctx: AudioContext, destination: AudioNode): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.value = 0.15;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 110;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    osc.start();

    this.fallbackOsc = osc;
    this.fallbackFilter = filter;
    this.fallbackGain = gain;
  }

  private emitEvent(kind: TransmissionEventKind): void {
    if (!this.workletReady || !this.workletNode) return;
    this.workletNode.port.postMessage({ type: 'event', kind });
  }

  private detectMechanicalEvents(prev: TransmissionSimState | null, curr: TransmissionSimState, id: TransmissionId): void {
    if (!prev || prev.id !== id) return;

    if (id === 'manual') {
      if (prev.manualGear !== curr.manualGear) {
        this.emitEvent('sync_snick');
      }
      if (prev.manualClutchEngaged !== curr.manualClutchEngaged) {
        this.emitEvent(curr.manualClutchEngaged ? 'clutch_bite' : 'clutch_release');
      }
    } else if (id === 'automatic') {
      if (prev.autoRange !== curr.autoRange) {
        this.emitEvent(curr.autoRange === 'P' ? 'pawl_clack' : 'hydraulic_shift');
      } else if (prev.autoGear !== curr.autoGear || prev.autoConverterLockup !== curr.autoConverterLockup) {
        this.emitEvent('hydraulic_shift');
      }
    } else if (id === 'dct') {
      if (prev.dctTargetGear !== curr.dctTargetGear || prev.dctGear !== curr.dctGear) {
        this.emitEvent('sync_snick');
      }
    } else if (id === 'amt') {
      if (prev.amtPhase !== curr.amtPhase) {
        if (curr.amtPhase === 'disengaging') {
          this.emitEvent('actuator_whirr');
        } else if (curr.amtPhase === 'shifting') {
          this.emitEvent('sync_snick');
        } else if (curr.amtPhase === 'engaging') {
          this.emitEvent('clutch_bite');
        }
      }
    } else if (id === 'ev_drive') {
      if (prev.evRegen !== curr.evRegen) {
        this.emitEvent('regen_relay');
      }
    }
  }

  update(state: TransmissionSimState, isPlaying: boolean, id: TransmissionId): void {
    if (!this.enabled || !this.ctx || !this.masterGainNode) return;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.detectMechanicalEvents(this.prevState, state, id);
    this.prevState = { ...state };

    const now = this.ctx.currentTime;
    if (!isPlaying || state.inputRpm < 10) {
      this.masterGainNode.gain.setTargetAtTime(0.0001, now, 0.045);
      return;
    }

    const prof = TRANSMISSION_ACOUSTIC_PROFILES[id];
    const dyn = computeTransmissionAudioParams(state, id);

    if (this.workletReady && this.workletNode) {
      const p = this.workletNode.parameters;
      const set = (name: string, value: number, tc = 0.024) => {
        const param = p.get(name);
        if (param) {
          param.setTargetAtTime(value, now, tc);
        }
      };

      set('inputNorm', dyn.inputNorm, 0.025);
      set('coupling', dyn.coupling, 0.025);
      set('meshHz', dyn.meshHz, 0.022);
      set('secondaryMeshHz', dyn.secondaryMeshHz, 0.022);
      set('reverseAmount', dyn.reverseAmount, 0.025);
      set('reverseSpurMix', prof.reverseSpurMix, 0.025);
      set('converterSlip', dyn.converterSlip, 0.03);
      set('cvtBeltMode', dyn.cvtBeltMode, 0.025);
      set('evMode', dyn.evMode, 0.025);
      set('evMotorHz', dyn.evMotorHz, 0.022);
      set('evRegen', dyn.evRegen, 0.03);
      set('caseLowHz', dyn.caseLowDynamicHz, 0.03);
      set('caseMidHz', dyn.caseMidDynamicHz, 0.03);
      set('oilChurnGain', dyn.oilChurnGain, 0.03);
      set('toothJitter', prof.toothJitter, 0.03);
      set('engineMix', dyn.engineMix, 0.025);
      set('engineFiringHz', dyn.engineFiringHz, 0.018);
      set('engineThrottle', dyn.engineThrottle, 0.022);
      set('revLimiterCut', dyn.revLimiterCut, 0.01);
      set('masterGain', dyn.masterGain, 0.025);

      this.masterGainNode.gain.setTargetAtTime(0.95, now, 0.035);
      return;
    }

    if (this.fallbackOsc && this.fallbackFilter && this.fallbackGain) {
      this.fallbackOsc.frequency.setTargetAtTime(
        id === 'ev_drive' ? dyn.evMotorHz : Math.max(40, dyn.meshHz * 0.55),
        now,
        0.03
      );
      this.fallbackFilter.frequency.setTargetAtTime(dyn.caseMidDynamicHz, now, 0.04);
      this.fallbackGain.gain.setTargetAtTime(dyn.masterGain * 0.5, now, 0.04);
      this.masterGainNode.gain.setTargetAtTime(0.85, now, 0.04);
    }
  }

  disable(): void {
    this.enabled = false;
    this.workletReady = false;
    this.prevState = null;

    try {
      this.workletNode?.disconnect();
      this.fallbackOsc?.stop();
      if (this.blobUrl && typeof URL !== 'undefined') {
        URL.revokeObjectURL(this.blobUrl);
      }
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }

    this.ctx = null;
    this.workletNode = null;
    this.compressor = null;
    this.masterGainNode = null;
    this.fallbackOsc = null;
    this.fallbackFilter = null;
    this.fallbackGain = null;
    this.blobUrl = null;
  }
}
