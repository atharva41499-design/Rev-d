import { DrivetrainId } from './catalog';
import { DrivetrainSimState } from './kinematics';

export interface DrivetrainAcousticProfile {
  hypoidRingHz: number;
  caseLowHz: number;
  isElectric: boolean;
}

export const DRIVETRAIN_ACOUSTIC_PROFILES: Record<
  DrivetrainId,
  DrivetrainAcousticProfile
> = {
  fwd: { hypoidRingHz: 520, caseLowHz: 155, isElectric: false },
  rwd: { hypoidRingHz: 610, caseLowHz: 165, isElectric: false },
  awd: { hypoidRingHz: 660, caseLowHz: 175, isElectric: false },
  part_time_4wd: { hypoidRingHz: 710, caseLowHz: 145, isElectric: false },
  ev_dual_awd: { hypoidRingHz: 840, caseLowHz: 190, isElectric: true },
};

export interface ComputedDrivetrainAudioParams {
  inputNorm: number;
  speedNorm: number;
  hypoidMeshHz: number;
  spiderChatterRate: number;
  spiderActivity: number;
  tireSlipAmount: number;
  bindScrubAmount: number;
  evMode: number;
  evMotorHz: number;
  engineFiringHz: number;
  throttleLevel: number;
  lowRangeMix: number;
  masterGain: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeDrivetrainAudioParams(
  state: DrivetrainSimState,
  id: DrivetrainId
): ComputedDrivetrainAudioParams {
  const prof = DRIVETRAIN_ACOUSTIC_PROFILES[id];
  const maxRpm = prof.isElectric ? 16000 : 7500;
  const inputNorm = clamp(state.inputRpm / maxRpm, 0, 1);
  const speedNorm = clamp(state.vehicleKmh / 140, 0, 1);

  const avgWheelRpm =
    (Math.abs(state.rpmFL) +
      Math.abs(state.rpmFR) +
      Math.abs(state.rpmRL) +
      Math.abs(state.rpmRR)) *
    0.25;
  const lowRangeMix =
    id === 'part_time_4wd' && state.transferMode === '4L' ? 1.0 : 0.0;

  // Hypoid ring & pinion mesh whine scales cleanly with axle speed & low-range gear load
  const hypoidMeshHz = Math.max(
    45,
    (avgWheelRpm / 60) * 16.5 * (1 + lowRangeMix * 0.45) + prof.hypoidRingHz * 0.25
  );

  // Differential spider gear bevel chatter activates whenever Left != Right RPM!
  const maxSpiderRpm = Math.max(
    Math.abs(state.frontSpiderRpm),
    Math.abs(state.rearSpiderRpm),
    Math.abs(state.centerSpiderRpm)
  );
  const spiderActivity = clamp(maxSpiderRpm / 160, 0, 1);
  const spiderChatterRate = clamp(14 + maxSpiderRpm * 0.42, 12, 180);

  const tireSlipAmount = clamp(state.maxSlip, 0, 1);
  const bindScrubAmount = clamp(state.bindIntensity, 0, 1);
  const evMode = prof.isElectric ? 1.0 : 0.0;
  const evMotorHz = 55 + inputNorm * 480;
  const engineFiringHz = Math.max(20, (state.inputRpm / 60) * 2.0);

  const activity = clamp(speedNorm * 0.65 + inputNorm * 0.35 + tireSlipAmount * 0.3, 0, 1);
  const masterGain =
    state.inputRpm < 15 && avgWheelRpm < 5
      ? 0.0001
      : clamp(
          0.14 +
            activity * 0.16 +
            state.throttleLevel * 0.05 +
            bindScrubAmount * 0.06,
          0.0001,
          0.42
        );

  return {
    inputNorm,
    speedNorm,
    hypoidMeshHz,
    spiderChatterRate,
    spiderActivity,
    tireSlipAmount,
    bindScrubAmount,
    evMode,
    evMotorHz,
    engineFiringHz,
    throttleLevel: clamp(state.throttleLevel, 0, 1),
    lowRangeMix,
    masterGain,
  };
}

export type DrivetrainEventKind =
  | 'diff_lock_clunk'
  | 'transfer_shift'
  | 'surface_switch';

const DT_WORKLET_PROCESSOR_CODE = `
class RevdDrivetrainSynthProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'inputNorm', defaultValue: 0.25, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'speedNorm', defaultValue: 0.2, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'hypoidMeshHz', defaultValue: 220, minValue: 30, maxValue: 2800, automationRate: 'k-rate' },
      { name: 'spiderChatterRate', defaultValue: 24, minValue: 8, maxValue: 300, automationRate: 'k-rate' },
      { name: 'spiderActivity', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'tireSlipAmount', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'bindScrubAmount', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'evMode', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'evMotorHz', defaultValue: 140, minValue: 20, maxValue: 2000, automationRate: 'k-rate' },
      { name: 'engineFiringHz', defaultValue: 36, minValue: 14, maxValue: 400, automationRate: 'k-rate' },
      { name: 'throttleLevel', defaultValue: 0.15, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'lowRangeMix', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'masterGain', defaultValue: 0.2, minValue: 0, maxValue: 0.55, automationRate: 'k-rate' },
    ];
  }

  constructor() {
    super();
    this.engPhase = 0;
    this.engDc = 0;
    this.hypPhase = 0;
    this.spiderPhase = 0;
    this.evPhase = 0;
    this.bindPhase = 0;
    this.rng = 0x9E3779B9;
    this.b0 = 0; this.b1 = 0; this.b2 = 0; this.brown = 0;

    this.svfEngLow = [0, 0];
    this.svfEngMid = [0, 0];
    this.svfHypoid = [0, 0];
    this.svfSpider = [0, 0];
    this.svfSlip = [0, 0];
    this.svfBind = [0, 0];
    this.clunkEnv = 0;
    this.clunkPhase = 0;
    this.clunkHz = 110;
    this.postLp = 0;

    this.port.onmessage = (e) => {
      const msg = e.data;
      if (!msg || msg.type !== 'event') return;
      if (msg.kind === 'diff_lock_clunk') {
        this.clunkEnv = 1.0;
        this.clunkHz = 128;
        this.clunkPhase = 0;
      } else if (msg.kind === 'transfer_shift') {
        this.clunkEnv = 1.15;
        this.clunkHz = 86;
        this.clunkPhase = 0;
      } else if (msg.kind === 'surface_switch') {
        this.clunkEnv = 0.4;
        this.clunkHz = 280;
        this.clunkPhase = 0;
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
    const speedNorm = parameters.speedNorm[0];
    const hypoidMeshHz = parameters.hypoidMeshHz[0];
    const spiderChatterRate = parameters.spiderChatterRate[0];
    const spiderActivity = parameters.spiderActivity[0];
    const tireSlipAmount = parameters.tireSlipAmount[0];
    const bindScrubAmount = parameters.bindScrubAmount[0];
    const evMode = parameters.evMode[0];
    const evMotorHz = parameters.evMotorHz[0];
    const engineFiringHz = parameters.engineFiringHz[0];
    const throttleLevel = parameters.throttleLevel[0];
    const lowRangeMix = parameters.lowRangeMix[0];
    const masterGain = parameters.masterGain[0];

    const clunkDecay = Math.exp(-1 / (sr * 0.048));

    for (let i = 0; i < out.length; i++) {
      const w = this.rand() * 2 - 1;
      this.b0 = 0.99765 * this.b0 + w * 0.0990460;
      this.b1 = 0.96300 * this.b1 + w * 0.2965164;
      this.b2 = 0.57000 * this.b2 + w * 1.0526913;
      const pink = (this.b0 + this.b1 + this.b2 + w * 0.1848) * 0.22;
      this.brown = (this.brown + 0.045 * w) / 1.045;
      const brownScaled = this.brown * 2.4;

      // Primary Power Source (ICE or Dual e-Motor)
      let powerBus = 0;
      if (evMode > 0.5) {
        this.evPhase += evMotorHz / sr;
        if (this.evPhase >= 1) this.evPhase -= 1;
        powerBus =
          (Math.sin(this.evPhase * Math.PI * 2) * 0.52 +
            Math.sin(this.evPhase * Math.PI * 4) * 0.18) *
          (0.2 + 0.7 * inputNorm);
      } else {
        this.engPhase += engineFiringHz / sr;
        if (this.engPhase >= 1) this.engPhase -= 1;
        const ep = this.engPhase;
        const blow = Math.sin(Math.min(1, ep * 2.4) * Math.PI) * Math.exp(-ep * 2.4);
        this.engDc += (blow - this.engDc) * 0.0025;
        const ac = blow - this.engDc;
        const eLow = this.svfStep(this.svfEngLow, ac, 105 + inputNorm * 90 + throttleLevel * 35, 1.3, sr);
        const eMid = this.svfStep(this.svfEngMid, ac, 240 + inputNorm * 420 + throttleLevel * 120, 1.4, sr);
        powerBus = (eLow.lp * 0.6 + eMid.bp * (0.35 + throttleLevel * 0.35)) * 0.58;
      }

      // Hypoid Ring & Pinion Whine (deeper/heavier in 4L)
      this.hypPhase += hypoidMeshHz / sr;
      if (this.hypPhase >= 1) this.hypPhase -= 1;
      const hypWave = Math.sin(this.hypPhase * Math.PI * 2) * (0.28 + 0.55 * speedNorm + 0.22 * lowRangeMix);
      const hypRes = this.svfStep(this.svfHypoid, hypWave + brownScaled * 0.14, 480 + speedNorm * 620, 2.0, sr);

      // Differential Spider Gear Chatter (active when turning or one wheel spins on ice!)
      let spiderBus = 0;
      if (spiderActivity > 0.03) {
        this.spiderPhase += spiderChatterRate / sr;
        if (this.spiderPhase >= 1) this.spiderPhase -= 1;
        const spPulse = Math.sin(Math.min(1, this.spiderPhase * 3.0) * Math.PI) * Math.exp(-this.spiderPhase * 3.5);
        const spRes = this.svfStep(this.svfSpider, spPulse + pink * 0.12, 920 + spiderChatterRate * 2.5, 2.5, sr);
        spiderBus = spRes.bp * spiderActivity * 0.45;
      }

      // Ice Tire Slip Hiss / Wheelspin Wash
      let slipBus = 0;
      if (tireSlipAmount > 0.05) {
        const slRes = this.svfStep(this.svfSlip, pink * 0.8 + w * 0.2, 1150 + tireSlipAmount * 1400, 1.3, sr);
        slipBus = slRes.bp * tireSlipAmount * 0.42;
      }

      // Locked Diff Dry-Pavement Tire Scrub / Hop
      let bindBus = 0;
      if (bindScrubAmount > 0.08) {
        this.bindPhase += (11 + speedNorm * 14) / sr;
        if (this.bindPhase >= 1) this.bindPhase -= 1;
        const hopGate = this.bindPhase < 0.38 ? 1.0 : 0.2;
        const bdRes = this.svfStep(this.svfBind, brownScaled * hopGate + pink * 0.3, 180 + speedNorm * 160, 1.8, sr);
        bindBus = (bdRes.lp * 0.55 + bdRes.bp * 0.65) * bindScrubAmount * 0.68;
      }

      // Tactile Mechanical Lock / Transfer Clunk
      let eventBus = 0;
      if (this.clunkEnv > 0.002) {
        this.clunkEnv *= clunkDecay;
        this.clunkPhase += this.clunkHz / sr;
        if (this.clunkPhase >= 1) this.clunkPhase -= 1;
        eventBus = Math.sin(this.clunkPhase * Math.PI * 2) * this.clunkEnv * 0.46;
      }

      const combined = powerBus + hypRes.bp * 0.42 + spiderBus + slipBus + bindBus + eventBus;
      const warmed = Math.tanh(combined * 1.2);
      this.postLp += (warmed - this.postLp) * 0.44;
      out[i] = this.postLp * masterGain;
    }
    return true;
  }
}

registerProcessor('revd-drivetrain-synth', RevdDrivetrainSynthProcessor);
`;

export class DrivetrainAudioSynth {
  private ctx: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGainNode: GainNode | null = null;

  private fallbackOsc: OscillatorNode | null = null;
  private fallbackFilter: BiquadFilterNode | null = null;
  private fallbackGain: GainNode | null = null;

  private blobUrl: string | null = null;
  private enabled = false;
  private workletReady = false;
  private prevState: DrivetrainSimState | null = null;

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
      const blob = new Blob([DT_WORKLET_PROCESSOR_CODE], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      this.blobUrl = url;
      await ctx.audioWorklet.addModule(url);

      if (!this.enabled || this.ctx !== ctx) return;
      const node = new AudioWorkletNode(ctx, 'revd-drivetrain-synth', {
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
    filter.frequency.value = 550;

    const gain = ctx.createGain();
    gain.gain.value = 0.14;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 100;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    osc.start();

    this.fallbackOsc = osc;
    this.fallbackFilter = filter;
    this.fallbackGain = gain;
  }

  private emitEvent(kind: DrivetrainEventKind): void {
    if (!this.workletReady || !this.workletNode) return;
    this.workletNode.port.postMessage({ type: 'event', kind });
  }

  update(state: DrivetrainSimState, isPlaying: boolean, id: DrivetrainId): void {
    if (!this.enabled || !this.ctx || !this.masterGainNode) return;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (this.prevState && this.prevState.id === id) {
      if (this.prevState.diffType !== state.diffType) {
        this.emitEvent('diff_lock_clunk');
      } else if (this.prevState.transferMode !== state.transferMode) {
        this.emitEvent('transfer_shift');
      } else if (
        this.prevState.surfaceFL !== state.surfaceFL ||
        this.prevState.surfaceFR !== state.surfaceFR ||
        this.prevState.surfaceRL !== state.surfaceRL ||
        this.prevState.surfaceRR !== state.surfaceRR
      ) {
        this.emitEvent('surface_switch');
      }
    }
    this.prevState = { ...state };

    const now = this.ctx.currentTime;
    if (!isPlaying) {
      this.masterGainNode.gain.setTargetAtTime(0.0001, now, 0.045);
      return;
    }

    const dyn = computeDrivetrainAudioParams(state, id);

    if (this.workletReady && this.workletNode) {
      const p = this.workletNode.parameters;
      const set = (name: string, value: number, tc = 0.024) => {
        const param = p.get(name);
        if (param) param.setTargetAtTime(value, now, tc);
      };
      set('inputNorm', dyn.inputNorm, 0.025);
      set('speedNorm', dyn.speedNorm, 0.025);
      set('hypoidMeshHz', dyn.hypoidMeshHz, 0.022);
      set('spiderChatterRate', dyn.spiderChatterRate, 0.025);
      set('spiderActivity', dyn.spiderActivity, 0.025);
      set('tireSlipAmount', dyn.tireSlipAmount, 0.025);
      set('bindScrubAmount', dyn.bindScrubAmount, 0.02);
      set('evMode', dyn.evMode, 0.025);
      set('evMotorHz', dyn.evMotorHz, 0.022);
      set('engineFiringHz', dyn.engineFiringHz, 0.018);
      set('throttleLevel', dyn.throttleLevel, 0.022);
      set('lowRangeMix', dyn.lowRangeMix, 0.03);
      set('masterGain', dyn.masterGain, 0.025);

      this.masterGainNode.gain.setTargetAtTime(0.95, now, 0.035);
      return;
    }

    if (this.fallbackOsc && this.fallbackFilter && this.fallbackGain) {
      this.fallbackOsc.frequency.setTargetAtTime(
        dyn.evMode > 0.5 ? dyn.evMotorHz : Math.max(40, dyn.hypoidMeshHz * 0.45),
        now,
        0.03
      );
      this.fallbackFilter.frequency.setTargetAtTime(420 + dyn.speedNorm * 450, now, 0.04);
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
