import { EngineId, EngineTechId, getEngineSpec } from './catalog';

export interface EngineAcousticSpec {
  /** Acoustic pitch multiplier relative to crank speed (Hz per RPS) */
  pitchMultiplier: number;
  /** Firing cadence multiplier relative to crank speed (LFO lope Hz per RPS) */
  lopeMultiplier: number;
  /** Low-rpm idle filter cutoff (Hz) */
  idleCutoffHz: number;
  /** Peak redline filter cutoff (Hz) — capped for warm, non-fatiguing listening */
  peakCutoffHz: number;
  /** Filter resonance Q */
  filterQ: number;
  /** Harmonic weights [h1, h2, h3, h4, h5, h6] for warm bandlimited PeriodicWave */
  harmonics: readonly [number, number, number, number, number, number];
  /** Depth of low-RPM cylinder firing lope (0..0.45) */
  idleLopeDepth: number;
  /** Warm sub-bass body mix (0..0.5) */
  subBassMix: number;
  /** Induction air body gain on open throttle */
  inductionGain: number;
}

export const ENGINE_ACOUSTIC_SPECS: Record<EngineId, EngineAcousticSpec> = {
  wankel: {
    pitchMultiplier: 2.1,
    lopeMultiplier: 1.0,
    idleCutoffHz: 320,
    peakCutoffHz: 1320,
    filterQ: 0.75,
    harmonics: [1.0, 0.42, 0.58, 0.2, 0.12, 0.05],
    idleLopeDepth: 0.14,
    subBassMix: 0.22,
    inductionGain: 0.14,
  },
  twin_rotor: {
    pitchMultiplier: 2.2,
    lopeMultiplier: 1.5,
    idleCutoffHz: 330,
    peakCutoffHz: 1380,
    filterQ: 0.74,
    harmonics: [1.0, 0.45, 0.55, 0.22, 0.12, 0.05],
    idleLopeDepth: 0.1,
    subBassMix: 0.24,
    inductionGain: 0.15,
  },
  four_stroke: {
    pitchMultiplier: 1.75,
    lopeMultiplier: 0.5,
    idleCutoffHz: 260,
    peakCutoffHz: 1080,
    filterQ: 0.7,
    harmonics: [1.0, 0.58, 0.34, 0.18, 0.08, 0.03],
    idleLopeDepth: 0.32,
    subBassMix: 0.36,
    inductionGain: 0.16,
  },
  two_stroke: {
    pitchMultiplier: 2.35,
    lopeMultiplier: 1.0,
    idleCutoffHz: 340,
    peakCutoffHz: 1260,
    filterQ: 0.9,
    harmonics: [0.95, 0.68, 0.36, 0.24, 0.1, 0.04],
    idleLopeDepth: 0.24,
    subBassMix: 0.2,
    inductionGain: 0.15,
  },
  boxer: {
    pitchMultiplier: 1.5,
    lopeMultiplier: 0.5,
    idleCutoffHz: 240,
    peakCutoffHz: 960,
    filterQ: 0.75,
    harmonics: [1.0, 0.64, 0.38, 0.16, 0.07, 0.02],
    idleLopeDepth: 0.36,
    subBassMix: 0.44,
    inductionGain: 0.14,
  },
  radial: {
    pitchMultiplier: 1.9,
    lopeMultiplier: 1.25,
    idleCutoffHz: 220,
    peakCutoffHz: 780,
    filterQ: 0.65,
    harmonics: [1.0, 0.54, 0.42, 0.22, 0.1, 0.03],
    idleLopeDepth: 0.3,
    subBassMix: 0.48,
    inductionGain: 0.18,
  },
  inline_3: {
    pitchMultiplier: 1.65,
    lopeMultiplier: 1.5,
    idleCutoffHz: 270,
    peakCutoffHz: 1120,
    filterQ: 0.72,
    harmonics: [1.0, 0.48, 0.52, 0.2, 0.09, 0.03],
    idleLopeDepth: 0.22,
    subBassMix: 0.32,
    inductionGain: 0.15,
  },
  inline_4: {
    pitchMultiplier: 2.0,
    lopeMultiplier: 2.0,
    idleCutoffHz: 290,
    peakCutoffHz: 1180,
    filterQ: 0.72,
    harmonics: [1.0, 0.52, 0.36, 0.2, 0.09, 0.03],
    idleLopeDepth: 0.18,
    subBassMix: 0.28,
    inductionGain: 0.16,
  },
  inline_5: {
    pitchMultiplier: 2.1,
    lopeMultiplier: 2.5,
    idleCutoffHz: 280,
    peakCutoffHz: 1200,
    filterQ: 0.71,
    harmonics: [1.0, 0.48, 0.46, 0.24, 0.12, 0.04],
    idleLopeDepth: 0.16,
    subBassMix: 0.34,
    inductionGain: 0.16,
  },
  inline_6: {
    pitchMultiplier: 2.2,
    lopeMultiplier: 3.0,
    idleCutoffHz: 280,
    peakCutoffHz: 1240,
    filterQ: 0.68,
    harmonics: [1.0, 0.44, 0.52, 0.2, 0.09, 0.03],
    idleLopeDepth: 0.1,
    subBassMix: 0.3,
    inductionGain: 0.15,
  },
  v_twin: {
    pitchMultiplier: 1.45,
    lopeMultiplier: 0.5,
    idleCutoffHz: 230,
    peakCutoffHz: 940,
    filterQ: 0.78,
    harmonics: [1.0, 0.65, 0.38, 0.18, 0.08, 0.03],
    idleLopeDepth: 0.38,
    subBassMix: 0.45,
    inductionGain: 0.15,
  },
  flat_four: {
    pitchMultiplier: 1.75,
    lopeMultiplier: 1.0,
    idleCutoffHz: 250,
    peakCutoffHz: 1020,
    filterQ: 0.74,
    harmonics: [1.0, 0.6, 0.4, 0.18, 0.08, 0.03],
    idleLopeDepth: 0.26,
    subBassMix: 0.42,
    inductionGain: 0.15,
  },
  flat_six: {
    pitchMultiplier: 2.15,
    lopeMultiplier: 1.5,
    idleCutoffHz: 270,
    peakCutoffHz: 1280,
    filterQ: 0.7,
    harmonics: [1.0, 0.46, 0.5, 0.22, 0.1, 0.04],
    idleLopeDepth: 0.12,
    subBassMix: 0.32,
    inductionGain: 0.16,
  },
  v6: {
    pitchMultiplier: 2.25,
    lopeMultiplier: 1.5,
    idleCutoffHz: 280,
    peakCutoffHz: 1220,
    filterQ: 0.7,
    harmonics: [1.0, 0.46, 0.52, 0.22, 0.1, 0.04],
    idleLopeDepth: 0.14,
    subBassMix: 0.3,
    inductionGain: 0.16,
  },
  v8: {
    pitchMultiplier: 1.6,
    lopeMultiplier: 1.0,
    idleCutoffHz: 225,
    peakCutoffHz: 980,
    filterQ: 0.72,
    harmonics: [1.0, 0.66, 0.44, 0.22, 0.1, 0.03],
    idleLopeDepth: 0.28,
    subBassMix: 0.48,
    inductionGain: 0.17,
  },
  v10: {
    pitchMultiplier: 2.15,
    lopeMultiplier: 2.5,
    idleCutoffHz: 295,
    peakCutoffHz: 1360,
    filterQ: 0.7,
    harmonics: [1.0, 0.42, 0.54, 0.26, 0.14, 0.05],
    idleLopeDepth: 0.11,
    subBassMix: 0.28,
    inductionGain: 0.16,
  },
  v12: {
    pitchMultiplier: 2.2,
    lopeMultiplier: 3.0,
    idleCutoffHz: 285,
    peakCutoffHz: 1380,
    filterQ: 0.68,
    harmonics: [1.0, 0.4, 0.56, 0.24, 0.12, 0.04],
    idleLopeDepth: 0.08,
    subBassMix: 0.28,
    inductionGain: 0.15,
  },
  w12: {
    pitchMultiplier: 2.0,
    lopeMultiplier: 2.5,
    idleCutoffHz: 245,
    peakCutoffHz: 1080,
    filterQ: 0.68,
    harmonics: [1.0, 0.52, 0.42, 0.2, 0.08, 0.03],
    idleLopeDepth: 0.1,
    subBassMix: 0.4,
    inductionGain: 0.15,
  },
  w16: {
    pitchMultiplier: 2.1,
    lopeMultiplier: 3.0,
    idleCutoffHz: 240,
    peakCutoffHz: 1140,
    filterQ: 0.68,
    harmonics: [1.0, 0.55, 0.44, 0.22, 0.1, 0.03],
    idleLopeDepth: 0.08,
    subBassMix: 0.44,
    inductionGain: 0.18,
  },
  h_block: {
    pitchMultiplier: 1.7,
    lopeMultiplier: 1.0,
    idleCutoffHz: 245,
    peakCutoffHz: 1000,
    filterQ: 0.73,
    harmonics: [1.0, 0.6, 0.4, 0.18, 0.08, 0.03],
    idleLopeDepth: 0.26,
    subBassMix: 0.42,
    inductionGain: 0.15,
  },
  opposed_piston: {
    pitchMultiplier: 1.85,
    lopeMultiplier: 1.0,
    idleCutoffHz: 235,
    peakCutoffHz: 940,
    filterQ: 0.72,
    harmonics: [1.0, 0.62, 0.42, 0.2, 0.09, 0.03],
    idleLopeDepth: 0.28,
    subBassMix: 0.46,
    inductionGain: 0.16,
  },
  gas_turbine: {
    pitchMultiplier: 0.4,
    lopeMultiplier: 0.5,
    idleCutoffHz: 320,
    peakCutoffHz: 1280,
    filterQ: 0.65,
    harmonics: [0.9, 0.35, 0.25, 0.18, 0.12, 0.08],
    idleLopeDepth: 0.06,
    subBassMix: 0.18,
    inductionGain: 0.28,
  },
};

export interface InternalAudioParams {
  carrierHz: number;
  harmonicHz: number;
  subBassHz: number;
  lopeHz: number;
  lopeDepth: number;
  filter1CutoffHz: number;
  filter2CutoffHz: number;
  subBassGain: number;
  inductionFilterHz: number;
  inductionGain: number;
  masterGain: number;
}

export function computeInternalAudioParams(
  engineId: EngineId,
  rpm: number,
  idleRpm: number,
  maxRpm: number,
  throttle: number
): InternalAudioParams {
  const ac = ENGINE_ACOUSTIC_SPECS[engineId];
  const clampedThrottle = Math.max(0, Math.min(1, throttle));
  const span = Math.max(1, maxRpm - idleRpm);
  const rpmNorm = Math.max(0, Math.min(1, (rpm - idleRpm) / span));

  const rps = Math.max(4, rpm / 60);
  // Keep carrier firmly in warm audible engine bass-mid range (36..340 Hz)
  const carrierHz = Math.max(36, Math.min(340, rps * ac.pitchMultiplier + 18));
  const harmonicHz = carrierHz * 2.0;
  const subBassHz = Math.max(28, carrierHz * 0.5);

  const lopeHz = Math.max(3.5, Math.min(48, rps * ac.lopeMultiplier));
  // Smooth firing-cadence thrum prominent at low RPM, blends smoothly into continuous tone at speed
  const lopeFade = Math.max(0.12, 1 - rpmNorm * 0.85);
  const lopeDepth = ac.idleLopeDepth * lopeFade * (0.75 + clampedThrottle * 0.25);

  // Dual-stage warm low-pass: opens with throttle load & RPM, never exceeding ear-safe ceiling
  const loadLift = clampedThrottle * 0.38;
  const effectiveOpen = Math.min(1, rpmNorm * 0.78 + loadLift * (0.35 + rpmNorm * 0.65));
  const filter1CutoffHz = ac.idleCutoffHz + effectiveOpen * (ac.peakCutoffHz - ac.idleCutoffHz);
  const filter2CutoffHz = Math.min(1480, filter1CutoffHz * 1.42 + 120);

  const subBassGain = ac.subBassMix * (0.26 + clampedThrottle * 0.14 + (1 - rpmNorm) * 0.08);
  const inductionFilterHz = 240 + clampedThrottle * 220 + rpmNorm * 260;
  const inductionGain = ac.inductionGain * (0.04 + Math.pow(clampedThrottle, 1.3) * 0.85 + rpmNorm * 0.2);

  // Master level stays gentle, fuller under throttle load, never harsh
  const masterGain = 0.2 + clampedThrottle * 0.09 + rpmNorm * 0.07;

  return {
    carrierHz,
    harmonicHz,
    subBassHz,
    lopeHz,
    lopeDepth,
    filter1CutoffHz,
    filter2CutoffHz,
    subBassGain,
    inductionFilterHz,
    inductionGain,
    masterGain,
  };
}

function buildEnginePeriodicWave(
  ctx: AudioContext,
  harmonics: readonly [number, number, number, number, number, number]
): PeriodicWave {
  const real = new Float32Array(harmonics.length + 1);
  const imag = new Float32Array(harmonics.length + 1);
  // Zero DC, cosine-weighted phase dispersion for smooth warm waveform crest factor
  for (let i = 0; i < harmonics.length; i++) {
    const order = i + 1;
    // Slight phase offset avoids spiky impulse crests
    const phase = i * 0.65;
    real[order] = harmonics[i] * Math.cos(phase);
    imag[order] = harmonics[i] * Math.sin(phase);
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

function createWarmClipCurve(drive = 1.35): Float32Array<ArrayBuffer> {
  const n = 512;
  const buffer = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  return curve;
}

function createBrownNoiseBuffer(ctx: AudioContext, durationSec = 2.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = Math.max(-1, Math.min(1, last * 2.8));
  }
  return buffer;
}

/**
 * Warm Bandlimited Harmonic Engine Synthesizer.
 * Uses custom bandlimited PeriodicWave tables, sub-bass crankshaft weight,
 * low-RPM firing-order lope, and dual-stage 24dB/oct lowpass warmth so revving
 * feels deep and realistic without harsh buzzing or ear fatigue.
 */
export class EngineAudioSynth {
  private ctx: AudioContext | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscUpper: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscLfo: OscillatorNode | null = null;

  private lopeGain: GainNode | null = null;
  private lfoDepthGain: GainNode | null = null;
  private upperGain: GainNode | null = null;
  private subGain: GainNode | null = null;

  private filter1: BiquadFilterNode | null = null;
  private shaper: WaveShaperNode | null = null;
  private filter2: BiquadFilterNode | null = null;

  private inductionSrc: AudioBufferSourceNode | null = null;
  private inductionFilter: BiquadFilterNode | null = null;
  private inductionGain: GainNode | null = null;

  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;

  private waveCache = new Map<EngineId, PeriodicWave>();
  private currentEngineId: EngineId | null = null;
  private enabled = false;

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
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
      this.waveCache.clear();

      // Master dynamics & output
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 14;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.12;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Dual-stage warm low-pass + subtle analog saturation
      const filter1 = ctx.createBiquadFilter();
      filter1.type = 'lowpass';
      filter1.frequency.value = 300;
      filter1.Q.value = 0.75;

      const shaper = ctx.createWaveShaper();
      shaper.curve = createWarmClipCurve(1.35);
      shaper.oversample = '2x';

      const filter2 = ctx.createBiquadFilter();
      filter2.type = 'lowpass';
      filter2.frequency.value = 560;
      filter2.Q.value = 0.6;

      // Lope amplitude stage (modulated smoothly by firing-order LFO)
      const lopeGain = ctx.createGain();
      lopeGain.gain.value = 0.85;

      lopeGain.connect(filter1);
      filter1.connect(shaper);
      shaper.connect(filter2);
      filter2.connect(compressor);

      // Oscillators
      const oscPrimary = ctx.createOscillator();
      const oscUpper = ctx.createOscillator();
      const oscSub = ctx.createOscillator();
      oscSub.type = 'sine';

      const upperGain = ctx.createGain();
      upperGain.gain.value = 0.32;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.25;

      oscPrimary.connect(lopeGain);
      oscUpper.connect(upperGain);
      upperGain.connect(lopeGain);
      oscSub.connect(subGain);
      subGain.connect(filter2);

      // Smooth sinusoidal firing lope LFO
      const oscLfo = ctx.createOscillator();
      oscLfo.type = 'sine';
      oscLfo.frequency.value = 8;

      const lfoDepthGain = ctx.createGain();
      lfoDepthGain.gain.value = 0.2;

      oscLfo.connect(lfoDepthGain);
      lfoDepthGain.connect(lopeGain.gain);

      // Warm brown-noise induction body (soft air roar under throttle, zero hiss)
      const inductionSrc = ctx.createBufferSource();
      inductionSrc.buffer = createBrownNoiseBuffer(ctx, 2.0);
      inductionSrc.loop = true;

      const inductionFilter = ctx.createBiquadFilter();
      inductionFilter.type = 'bandpass';
      inductionFilter.frequency.value = 320;
      inductionFilter.Q.value = 1.1;

      const inductionGain = ctx.createGain();
      inductionGain.gain.value = 0.0001;

      inductionSrc.connect(inductionFilter);
      inductionFilter.connect(inductionGain);
      inductionGain.connect(compressor);

      oscPrimary.start();
      oscUpper.start();
      oscSub.start();
      oscLfo.start();
      inductionSrc.start();

      this.oscPrimary = oscPrimary;
      this.oscUpper = oscUpper;
      this.oscSub = oscSub;
      this.oscLfo = oscLfo;
      this.lopeGain = lopeGain;
      this.lfoDepthGain = lfoDepthGain;
      this.upperGain = upperGain;
      this.subGain = subGain;
      this.filter1 = filter1;
      this.shaper = shaper;
      this.filter2 = filter2;
      this.inductionSrc = inductionSrc;
      this.inductionFilter = inductionFilter;
      this.inductionGain = inductionGain;
      this.compressor = compressor;
      this.masterGain = masterGain;

      this.enabled = true;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      this.disable();
    }
  }

  private applyEngineWave(engineId: EngineId): void {
    if (!this.ctx || !this.oscPrimary || !this.oscUpper) return;
    let wave = this.waveCache.get(engineId);
    if (!wave) {
      wave = buildEnginePeriodicWave(this.ctx, ENGINE_ACOUSTIC_SPECS[engineId].harmonics);
      this.waveCache.set(engineId, wave);
    }
    this.oscPrimary.setPeriodicWave(wave);
    this.oscUpper.setPeriodicWave(wave);
    if (this.filter1) {
      this.filter1.Q.value = ENGINE_ACOUSTIC_SPECS[engineId].filterQ;
    }
  }

  update(
    engineId: EngineId,
    rpm: number,
    throttle: number,
    isPlaying: boolean,
    _dtSec?: number,
    techId: EngineTechId = 'na'
  ): void {
    if (
      !this.enabled ||
      !this.ctx ||
      !this.oscPrimary ||
      !this.oscUpper ||
      !this.oscSub ||
      !this.oscLfo ||
      !this.lfoDepthGain ||
      !this.upperGain ||
      !this.subGain ||
      !this.filter1 ||
      !this.filter2 ||
      !this.inductionFilter ||
      !this.inductionGain ||
      !this.masterGain
    ) {
      return;
    }

    if (this.currentEngineId !== engineId) {
      this.currentEngineId = engineId;
      this.applyEngineWave(engineId);
    }

    const now = this.ctx.currentTime;
    if (!isPlaying) {
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }

    const spec = getEngineSpec(engineId);
    const params = computeInternalAudioParams(
      engineId,
      rpm,
      spec.idleRpm,
      spec.maxRpm,
      throttle
    );

    const pitchScale = techId === 'diesel' ? 0.86 : 1.0;
    const boostFilterAdd =
      techId === 'turbo' || techId === 'supercharger' ? throttle * 110 : 0;

    this.oscPrimary.frequency.setTargetAtTime(params.carrierHz * pitchScale, now, 0.03);
    this.oscUpper.frequency.setTargetAtTime(params.harmonicHz * pitchScale, now, 0.03);
    this.oscSub.frequency.setTargetAtTime(params.subBassHz * pitchScale, now, 0.035);
    this.oscLfo.frequency.setTargetAtTime(params.lopeHz, now, 0.04);

    this.lfoDepthGain.gain.setTargetAtTime(
      techId === 'diesel' ? Math.min(0.42, params.lopeDepth * 1.25) : params.lopeDepth,
      now,
      0.04
    );
    this.upperGain.gain.setTargetAtTime(0.24 + throttle * 0.16, now, 0.04);
    this.subGain.gain.setTargetAtTime(params.subBassGain, now, 0.04);

    this.filter1.frequency.setTargetAtTime(
      Math.min(1450, params.filter1CutoffHz + boostFilterAdd),
      now,
      0.04
    );
    this.filter2.frequency.setTargetAtTime(
      Math.min(1500, params.filter2CutoffHz + boostFilterAdd),
      now,
      0.045
    );

    this.inductionFilter.frequency.setTargetAtTime(params.inductionFilterHz, now, 0.05);
    this.inductionGain.gain.setTargetAtTime(params.inductionGain, now, 0.05);

    this.masterGain.gain.setTargetAtTime(params.masterGain, now, 0.05);
  }

  disable(): void {
    this.enabled = false;
    this.currentEngineId = null;
    try {
      this.oscPrimary?.stop();
      this.oscUpper?.stop();
      this.oscSub?.stop();
      this.oscLfo?.stop();
      this.inductionSrc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.oscPrimary = null;
    this.oscUpper = null;
    this.oscSub = null;
    this.oscLfo = null;
    this.lopeGain = null;
    this.lfoDepthGain = null;
    this.upperGain = null;
    this.subGain = null;
    this.filter1 = null;
    this.shaper = null;
    this.filter2 = null;
    this.inductionSrc = null;
    this.inductionFilter = null;
    this.inductionGain = null;
    this.compressor = null;
    this.masterGain = null;
    this.waveCache.clear();
  }
}
