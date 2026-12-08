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
  const carrierHz = Math.max(36, Math.min(340, rps * ac.pitchMultiplier + 18));
  const harmonicHz = carrierHz * 2.0;
  const subBassHz = Math.max(28, carrierHz * 0.5);

  const lopeHz = Math.max(3.5, Math.min(48, rps * ac.lopeMultiplier));
  const lopeFade = Math.max(0.12, 1 - rpmNorm * 0.85);
  const lopeDepth = ac.idleLopeDepth * lopeFade * (0.75 + clampedThrottle * 0.25);

  const loadLift = clampedThrottle * 0.38;
  const effectiveOpen = Math.min(1, rpmNorm * 0.78 + loadLift * (0.35 + rpmNorm * 0.65));
  const filter1CutoffHz = ac.idleCutoffHz + effectiveOpen * (ac.peakCutoffHz - ac.idleCutoffHz);
  const filter2CutoffHz = Math.min(1480, filter1CutoffHz * 1.42 + 120);

  const subBassGain = ac.subBassMix * (0.26 + clampedThrottle * 0.14 + (1 - rpmNorm) * 0.08);
  const inductionFilterHz = 240 + clampedThrottle * 220 + rpmNorm * 260;
  const inductionGain = ac.inductionGain * (0.04 + Math.pow(clampedThrottle, 1.3) * 0.85 + rpmNorm * 0.2);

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

// ============================================================================
// PHYSICAL COMBUSTION-PULSE & RESONANT-EXHAUST AUDIO ENGINE (AudioWorklet DSP)
// ============================================================================

export interface PhysicalEngineAudioProfile {
  /** Number of primary exhaust firing events per crank/eccentric-shaft revolution */
  firingsPerRev: number;
  /** Exhaust muffler low-chamber resonance center (Hz) */
  mufflerHz: number;
  /** Mid-pipe metallic throat formant center (Hz) */
  throatHz: number;
  /** Open-throttle exhaust bark / snarl formant center (Hz) */
  barkHz: number;
  /** Low-order crank/bank rumble depth (0..1) */
  rumbleSub: number;
  /** Firing-interval unevenness (0=perfectly even, >0=V-Twin / V8 / Flat-Four burble) */
  asymmetry: number;
  /** Sharpness of each exhaust blowdown transient (0.8..3.2) */
  pulseSharpness: number;
  /** Cycle-to-cycle natural combustion micro-jitter (0.02..0.28) */
  jitter: number;
  /** Rotary Wankel peripheral-port brap & swirl (0..1) */
  rotaryCharacter: number;
  /** 2-Stroke expansion-chamber ring/ping (0..1) */
  twoStrokePing: number;
  /** Gas Turbine continuous spool + jet efflux blend (0..1) */
  turbineMix: number;
  /** Base turbulent exhaust gas noise mix inside each pulse (0.15..0.65) */
  gasBurstMix: number;
}

export const ENGINE_PHYSICAL_PROFILES: Record<EngineId, PhysicalEngineAudioProfile> = {
  wankel: {
    firingsPerRev: 1.85,
    mufflerHz: 118,
    throatHz: 350,
    barkHz: 1020,
    rumbleSub: 0.34,
    asymmetry: 0.14,
    pulseSharpness: 2.35,
    jitter: 0.14,
    rotaryCharacter: 0.9,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.38,
  },
  twin_rotor: {
    firingsPerRev: 2.65,
    mufflerHz: 112,
    throatHz: 365,
    barkHz: 1100,
    rumbleSub: 0.36,
    asymmetry: 0.1,
    pulseSharpness: 2.45,
    jitter: 0.1,
    rotaryCharacter: 1.0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.36,
  },
  four_stroke: {
    firingsPerRev: 0.9,
    mufflerHz: 94,
    throatHz: 250,
    barkHz: 740,
    rumbleSub: 0.55,
    asymmetry: 0.08,
    pulseSharpness: 2.1,
    jitter: 0.22,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.44,
  },
  two_stroke: {
    firingsPerRev: 1.35,
    mufflerHz: 130,
    throatHz: 380,
    barkHz: 1120,
    rumbleSub: 0.22,
    asymmetry: 0.06,
    pulseSharpness: 2.8,
    jitter: 0.18,
    rotaryCharacter: 0,
    twoStrokePing: 0.9,
    turbineMix: 0,
    gasBurstMix: 0.4,
  },
  boxer: {
    firingsPerRev: 1.05,
    mufflerHz: 88,
    throatHz: 235,
    barkHz: 680,
    rumbleSub: 0.68,
    asymmetry: 0.14,
    pulseSharpness: 1.85,
    jitter: 0.18,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.42,
  },
  radial: {
    firingsPerRev: 2.5,
    mufflerHz: 82,
    throatHz: 215,
    barkHz: 620,
    rumbleSub: 0.78,
    asymmetry: 0.16,
    pulseSharpness: 1.9,
    jitter: 0.2,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.5,
  },
  inline_3: {
    firingsPerRev: 1.5,
    mufflerHz: 102,
    throatHz: 280,
    barkHz: 820,
    rumbleSub: 0.45,
    asymmetry: 0.06,
    pulseSharpness: 2.0,
    jitter: 0.13,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.36,
  },
  inline_4: {
    firingsPerRev: 2.0,
    mufflerHz: 108,
    throatHz: 295,
    barkHz: 890,
    rumbleSub: 0.42,
    asymmetry: 0.04,
    pulseSharpness: 2.15,
    jitter: 0.09,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.34,
  },
  inline_5: {
    firingsPerRev: 2.5,
    mufflerHz: 104,
    throatHz: 305,
    barkHz: 910,
    rumbleSub: 0.48,
    asymmetry: 0.12,
    pulseSharpness: 2.05,
    jitter: 0.09,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.34,
  },
  inline_6: {
    firingsPerRev: 3.0,
    mufflerHz: 108,
    throatHz: 325,
    barkHz: 960,
    rumbleSub: 0.4,
    asymmetry: 0.02,
    pulseSharpness: 1.85,
    jitter: 0.05,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.3,
  },
  v_twin: {
    firingsPerRev: 1.0,
    mufflerHz: 84,
    throatHz: 225,
    barkHz: 660,
    rumbleSub: 0.72,
    asymmetry: 0.34,
    pulseSharpness: 2.0,
    jitter: 0.2,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.45,
  },
  flat_four: {
    firingsPerRev: 2.0,
    mufflerHz: 90,
    throatHz: 255,
    barkHz: 760,
    rumbleSub: 0.64,
    asymmetry: 0.24,
    pulseSharpness: 1.95,
    jitter: 0.12,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.38,
  },
  flat_six: {
    firingsPerRev: 3.0,
    mufflerHz: 112,
    throatHz: 345,
    barkHz: 1040,
    rumbleSub: 0.42,
    asymmetry: 0.05,
    pulseSharpness: 2.1,
    jitter: 0.06,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.32,
  },
  v6: {
    firingsPerRev: 3.0,
    mufflerHz: 108,
    throatHz: 320,
    barkHz: 960,
    rumbleSub: 0.44,
    asymmetry: 0.06,
    pulseSharpness: 2.05,
    jitter: 0.07,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.32,
  },
  v8: {
    firingsPerRev: 4.0,
    mufflerHz: 84,
    throatHz: 245,
    barkHz: 820,
    rumbleSub: 0.85,
    asymmetry: 0.3,
    pulseSharpness: 2.0,
    jitter: 0.11,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.38,
  },
  v10: {
    firingsPerRev: 4.4,
    mufflerHz: 118,
    throatHz: 375,
    barkHz: 1180,
    rumbleSub: 0.38,
    asymmetry: 0.08,
    pulseSharpness: 2.25,
    jitter: 0.05,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.3,
  },
  v12: {
    firingsPerRev: 4.8,
    mufflerHz: 115,
    throatHz: 385,
    barkHz: 1220,
    rumbleSub: 0.36,
    asymmetry: 0.02,
    pulseSharpness: 2.1,
    jitter: 0.04,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.28,
  },
  w12: {
    firingsPerRev: 4.5,
    mufflerHz: 94,
    throatHz: 280,
    barkHz: 860,
    rumbleSub: 0.62,
    asymmetry: 0.04,
    pulseSharpness: 1.7,
    jitter: 0.04,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.3,
  },
  w16: {
    firingsPerRev: 5.2,
    mufflerHz: 90,
    throatHz: 290,
    barkHz: 920,
    rumbleSub: 0.7,
    asymmetry: 0.03,
    pulseSharpness: 1.75,
    jitter: 0.04,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.34,
  },
  h_block: {
    firingsPerRev: 2.0,
    mufflerHz: 92,
    throatHz: 245,
    barkHz: 720,
    rumbleSub: 0.62,
    asymmetry: 0.16,
    pulseSharpness: 1.9,
    jitter: 0.14,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.4,
  },
  opposed_piston: {
    firingsPerRev: 2.0,
    mufflerHz: 86,
    throatHz: 230,
    barkHz: 680,
    rumbleSub: 0.7,
    asymmetry: 0.1,
    pulseSharpness: 2.1,
    jitter: 0.16,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 0,
    gasBurstMix: 0.46,
  },
  gas_turbine: {
    firingsPerRev: 1.0,
    mufflerHz: 140,
    throatHz: 420,
    barkHz: 1200,
    rumbleSub: 0.2,
    asymmetry: 0,
    pulseSharpness: 1.0,
    jitter: 0,
    rotaryCharacter: 0,
    twoStrokePing: 0,
    turbineMix: 1.0,
    gasBurstMix: 0.65,
  },
};

export interface PhysicalEngineAudioParams {
  rpmNorm: number;
  firingHz: number;
  throttle: number;
  mufflerDynamicHz: number;
  throatDynamicHz: number;
  barkDynamicHz: number;
  intakeDynamicHz: number;
  intakeGain: number;
  barkGain: number;
  dieselKnock: number;
  turboBoost: number;
  superchargerWhine: number;
  masterGain: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computePhysicalEngineAudioParams(
  engineId: EngineId,
  techId: EngineTechId,
  rpm: number,
  idleRpm: number,
  maxRpm: number,
  throttle: number
): PhysicalEngineAudioParams {
  const spec = getEngineSpec(engineId);
  const prof = ENGINE_PHYSICAL_PROFILES[engineId];
  const t = clamp(throttle, 0, 1);
  const span = Math.max(1, maxRpm - idleRpm);
  const rpmNorm = clamp((rpm - idleRpm) / span, 0, 1);

  const isDiesel = techId === 'diesel' && spec.supportsDiesel;
  const isTurbo = techId === 'turbo' && spec.supportsForcedInduction;
  const isSupercharger = techId === 'supercharger' && spec.supportsForcedInduction;

  const rps = Math.max(4, rpm / 60);
  // Real physical firing rate climbs directly & proportionally with RPM across the whole band
  const firingHz = rps * prof.firingsPerRev * (isDiesel ? 0.92 : 1.0);

  // Exhaust formants track gently upward with gas temperature/velocity and open wide on throttle
  const mufflerDynamicHz = prof.mufflerHz * (1 + rpmNorm * 0.35);
  const throatDynamicHz = prof.throatHz * (1 + rpmNorm * 0.58 + t * 0.18);
  const barkDynamicHz = prof.barkHz * (0.72 + rpmNorm * 0.78 + t * 0.45);
  const intakeDynamicHz = 220 + t * 1450 + rpmNorm * 680;

  const intakeGain = (0.04 + Math.pow(t, 0.9) * 0.55) * (0.45 + 0.55 * rpmNorm);
  const barkGain = 0.14 + t * 0.56 + rpmNorm * 0.45;
  const dieselKnock = isDiesel ? 0.85 : 0;

  const turboBoost = isTurbo ? clamp((rpmNorm - 0.15) * 0.95 + t * 0.5, 0, 1) * t : 0;
  const superchargerWhine = isSupercharger ? (0.18 + t * 0.82) * (0.25 + rpmNorm * 0.75) : 0;

  const masterGain = 0.25 + t * 0.1 + rpmNorm * 0.1;

  return {
    rpmNorm,
    firingHz,
    throttle: t,
    mufflerDynamicHz,
    throatDynamicHz,
    barkDynamicHz,
    intakeDynamicHz,
    intakeGain,
    barkGain,
    dieselKnock,
    turboBoost,
    superchargerWhine,
    masterGain,
  };
}

/**
 * Self-contained AudioWorkletProcessor implementing real-time combustion pulse
 * synthesis, cycle-to-cycle micro-jitter, asymmetric cylinder firing cadences,
 * 3-band Cytomic SVF exhaust pipe resonators, turbulent intake air roar,
 * overrun decel burble, diesel compression knock, turbo/supercharger acoustics,
 * and continuous jet gas-turbine synthesis.
 */
const WORKLET_PROCESSOR_CODE = `
class RevdCombustionEngineProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 800, minValue: 200, maxValue: 15000, automationRate: 'k-rate' },
      { name: 'idleRpm', defaultValue: 800, minValue: 200, maxValue: 3000, automationRate: 'k-rate' },
      { name: 'maxRpm', defaultValue: 8000, minValue: 2000, maxValue: 15000, automationRate: 'k-rate' },
      { name: 'throttle', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'firingsPerRev', defaultValue: 2, minValue: 0.5, maxValue: 10, automationRate: 'k-rate' },
      { name: 'mufflerHz', defaultValue: 105, minValue: 50, maxValue: 300, automationRate: 'k-rate' },
      { name: 'throatHz', defaultValue: 290, minValue: 100, maxValue: 800, automationRate: 'k-rate' },
      { name: 'barkHz', defaultValue: 880, minValue: 300, maxValue: 2400, automationRate: 'k-rate' },
      { name: 'rumbleSub', defaultValue: 0.45, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'asymmetry', defaultValue: 0.08, minValue: 0, maxValue: 0.5, automationRate: 'k-rate' },
      { name: 'pulseSharpness', defaultValue: 2.0, minValue: 0.5, maxValue: 4, automationRate: 'k-rate' },
      { name: 'jitter', defaultValue: 0.1, minValue: 0, maxValue: 0.4, automationRate: 'k-rate' },
      { name: 'rotaryCharacter', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'twoStrokePing', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'turbineMix', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'gasBurstMix', defaultValue: 0.35, minValue: 0.05, maxValue: 0.9, automationRate: 'k-rate' },
      { name: 'dieselKnock', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'turboBoost', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'superchargerWhine', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'masterGain', defaultValue: 0.25, minValue: 0, maxValue: 0.8, automationRate: 'k-rate' },
    ];
  }

  constructor() {
    super();
    this.phase = 0;
    this.subPhase = 0;
    this.cylIdx = 0;
    this.cycleJitterRate = 1.0;
    this.cycleAmp = 1.0;
    this.dcAvg = 0.25;
    this.valveGasBurst = 0;
    this.knockEnv = 0;
    this.popEnv = 0;

    this.throttleSmooth = 0;
    this.prevThrottle = 0;
    this.bovEnv = 0;
    this.turbPhase1 = 0;
    this.turbPhase2 = 0;
    this.boostPhase = 0;
    this.scPhase = 0;

    // Fast deterministic PRNG + 3-stage pink noise state
    this.rng = 0x12345678;
    this.b0 = 0; this.b1 = 0; this.b2 = 0; this.b3 = 0; this.brown = 0;

    // Cytomic SVF filter states [ic1eq, ic2eq]
    this.svfMuffler = [0, 0];
    this.svfThroat = [0, 0];
    this.svfBark = [0, 0];
    this.svfIntake = [0, 0];
    this.svfPing = [0, 0];
    this.svfKnock = [0, 0];
    this.svfJetLow = [0, 0];
    this.svfJetHigh = [0, 0];
    this.svfBov = [0, 0];
    this.postLp = 0;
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
    const rpm = parameters.rpm[0];
    const idleRpm = parameters.idleRpm[0];
    const maxRpm = parameters.maxRpm[0];
    const throttleTarget = parameters.throttle[0];
    const firingsPerRev = parameters.firingsPerRev[0];
    const mufflerBase = parameters.mufflerHz[0];
    const throatBase = parameters.throatHz[0];
    const barkBase = parameters.barkHz[0];
    const rumbleSub = parameters.rumbleSub[0];
    const asymmetry = parameters.asymmetry[0];
    const pulseSharpness = parameters.pulseSharpness[0];
    const jitter = parameters.jitter[0];
    const rotaryChar = parameters.rotaryCharacter[0];
    const twoStrokePing = parameters.twoStrokePing[0];
    const turbineMix = parameters.turbineMix[0];
    const gasBurstMix = parameters.gasBurstMix[0];
    const dieselKnock = parameters.dieselKnock[0];
    const turboBoost = parameters.turboBoost[0];
    const scWhine = parameters.superchargerWhine[0];
    const masterGain = parameters.masterGain[0];

    const span = Math.max(1, maxRpm - idleRpm);
    const rpmNorm = Math.max(0, Math.min(1, (rpm - idleRpm) / span));
    const rps = Math.max(4, rpm / 60);
    const baseFiringHz = rps * firingsPerRev * (dieselKnock > 0.1 ? 0.92 : 1.0);

    // Overrun / BOV detection on rapid throttle lift at high RPM
    const throttleDrop = this.prevThrottle - throttleTarget;
    if (throttleDrop > 0.25 && rpmNorm > 0.35 && turboBoost > 0.05) {
      this.bovEnv = Math.min(1, this.bovEnv + 0.85);
    }
    this.prevThrottle += (throttleTarget - this.prevThrottle) * 0.08;

    const smoothCoeff = throttleTarget > this.throttleSmooth ? 0.0022 : 0.0009;
    const gasDecay = Math.exp(-1 / (sr * Math.max(0.004, 0.022 * (1 - 0.55 * rpmNorm))));
    const knockDecay = Math.exp(-1 / (sr * 0.0055));
    const popDecay = Math.exp(-1 / (sr * 0.018));
    const bovDecay = Math.exp(-1 / (sr * 0.055));

    // Dynamic acoustic resonator frequencies track gas speed up to 10,000 RPM
    const mufflerFc = mufflerBase * (1 + rpmNorm * 0.45);
    const throatFc = throatBase * (1 + rpmNorm * 1.05 + this.throttleSmooth * 0.25);
    const barkFc = barkBase * (0.68 + rpmNorm * 1.25 + this.throttleSmooth * 0.55);
    const intakeFc = 210 + this.throttleSmooth * 1550 + rpmNorm * 720;

    // Asymmetric 8-cylinder / 2-cylinder bank weights
    const bankOffsets = [1.0, -1.0, 0.65, -0.8, 0.9, -0.65, 0.45, -0.55];

    for (let i = 0; i < out.length; i++) {
      this.throttleSmooth += (throttleTarget - this.throttleSmooth) * smoothCoeff;
      const th = this.throttleSmooth;

      // White -> Pink & Brown turbulent gas noise
      const w = this.rand() * 2 - 1;
      this.b0 = 0.99765 * this.b0 + w * 0.0990460;
      this.b1 = 0.96300 * this.b1 + w * 0.2965164;
      this.b2 = 0.57000 * this.b2 + w * 1.0526913;
      const pink = (this.b0 + this.b1 + this.b2 + w * 0.1848) * 0.22;
      this.brown = (this.brown + 0.045 * w) / 1.045;
      const brownScaled = this.brown * 2.6;

      let pistonBus = 0;

      if (turbineMix < 0.99) {
        const dtPhase = (baseFiringHz * this.cycleJitterRate) / sr;
        this.phase += dtPhase;
        this.subPhase += (baseFiringHz * 0.5) / sr;
        if (this.subPhase >= 1) this.subPhase -= 1;

        if (this.phase >= 1) {
          this.phase -= 1;
          this.cylIdx = (this.cylIdx + 1) & 7;

          // Asymmetric bank spacing + natural cycle-to-cycle combustion jitter
          const bankBias = bankOffsets[this.cylIdx] * asymmetry * (1 - 0.45 * rpmNorm);
          const randTime = (this.rand() - 0.5) * jitter * (1 - 0.55 * rpmNorm);
          this.cycleJitterRate = Math.max(0.65, Math.min(1.45, 1 / (1 + bankBias + randTime)));

          // Natural combustion pressure variation + rotary brap modulation at low RPM
          const brapMod = rotaryChar > 0.1 && rpmNorm < 0.35
            ? (this.cylIdx % 3 === 0 ? 1.35 : 0.78)
            : 1.0;
          this.cycleAmp = (1 + (this.rand() - 0.5) * (0.24 - 0.14 * rpmNorm) + bankBias * 0.35) * brapMod;

          this.valveGasBurst = 1.0;
          if (dieselKnock > 0.05) {
            this.knockEnv = dieselKnock * (0.75 + 0.45 * this.rand());
          }
          // Subtle exhaust overrun decel burble when lifting off from mid/high RPM
          if (th < 0.06 && rpmNorm > 0.26 && this.rand() < 0.32) {
            this.popEnv = 0.75 * this.rand();
          }
        }

        // Smooth rounded combustion exhaust pressure transient (zero electronic buzz or sine hum!)
        const p = this.phase;
        const attack = Math.sin(Math.min(1, p * 8.5) * Math.PI * 0.5);
        const decayPower = (2.2 + pulseSharpness * (0.9 + 0.55 * rpmNorm)) * (1 - 0.18 * th);
        const blowdown = Math.exp(-p * decayPower) * attack * this.cycleAmp;
        this.dcAvg += (blowdown - this.dcAvg) * 0.002;
        const acBlowdown = blowdown - this.dcAvg;

        // Hot exhaust gas puff synced to each valve opening
        this.valveGasBurst *= gasDecay;
        this.knockEnv *= knockDecay;
        this.popEnv *= popDecay;

        const gasPuff = pink * this.valveGasBurst * gasBurstMix * (0.65 + 0.9 * th + 0.55 * rpmNorm);
        const pulseExciter = acBlowdown * (1.25 + 0.35 * rumbleSub) + gasPuff + this.popEnv * pink * 0.9;

        // 3 Acoustic Exhaust Pipe Formant Resonators
        const muf = this.svfStep(this.svfMuffler, pulseExciter, mufflerFc, 2.0, sr);
        const thr = this.svfStep(this.svfThroat, pulseExciter, throatFc, 2.2, sr);
        const brk = this.svfStep(this.svfBark, pulseExciter + gasPuff * 0.5, barkFc, 1.7, sr);

        const mufMix = muf.bp * 0.9 + muf.lp * 0.42;
        const thrMix = thr.bp * (0.78 + 0.55 * rpmNorm);
        const brkMix = brk.bp * (0.24 + 0.72 * th + 0.65 * rpmNorm);

        // Turbulent Intake Manifold Air Roar (immediate response to throttle!)
        const suctionPulse = 0.68 + 0.32 * blowdown;
        const intakeAir = (pink * 0.65 + brownScaled * 0.45) * suctionPulse;
        const intRes = this.svfStep(this.svfIntake, intakeAir, intakeFc, 1.15, sr);
        const intakeOut = (intRes.lp * 0.7 + intRes.bp * 0.6) * (0.08 + Math.pow(th, 0.85) * 0.72) * (0.5 + 0.5 * rpmNorm);

        // 2-Stroke Expansion Chamber Metallic Ping
        let pingOut = 0;
        if (twoStrokePing > 0.05) {
          const pingFc = 950 + rpmNorm * 1450 + th * 350;
          const pingRes = this.svfStep(this.svfPing, blowdown * 0.7 + gasPuff * 0.4, pingFc, 3.4, sr);
          pingOut = pingRes.bp * twoStrokePing * (0.32 + 0.45 * th);
        }

        // Diesel Compression-Ignition Clatter Transient
        let knockOut = 0;
        if (dieselKnock > 0.05) {
          const kFc = 1280 + rpmNorm * 580;
          const kRes = this.svfStep(this.svfKnock, w * this.knockEnv, kFc, 2.4, sr);
          knockOut = kRes.bp * 0.68;
        }

        pistonBus = mufMix * 0.58 + thrMix * 0.48 + brkMix * 0.52 + intakeOut + pingOut + knockOut;
      }

      // Dedicated Gas Turbine Acoustics (compressor whine + roaring jet efflux)
      let turbineBus = 0;
      if (turbineMix > 0.01) {
        const compFreq = 720 + rpmNorm * 2450 + th * 280;
        this.turbPhase1 += compFreq / sr;
        this.turbPhase2 += (compFreq * 1.49) / sr;
        if (this.turbPhase1 >= 1) this.turbPhase1 -= 1;
        if (this.turbPhase2 >= 1) this.turbPhase2 -= 1;

        const spoolWhine = (Math.sin(this.turbPhase1 * Math.PI * 2) * 0.6 + Math.sin(this.turbPhase2 * Math.PI * 2) * 0.3)
          * (0.045 + 0.055 * rpmNorm + 0.03 * th);

        const jetLow = this.svfStep(this.svfJetLow, brownScaled + pink * 0.4, 210 + rpmNorm * 340 + th * 180, 1.0, sr);
        const jetHigh = this.svfStep(this.svfJetHigh, pink, 950 + rpmNorm * 1650 + th * 600, 1.25, sr);
        const jetRoar = jetLow.bp * (0.35 + 0.65 * rpmNorm + 0.45 * th) + jetHigh.bp * (0.18 + 0.55 * th + 0.4 * rpmNorm);
        turbineBus = spoolWhine + jetRoar * 0.85;
      }

      // Forced Induction: Turbo Spool + Blow-Off Chirp / Supercharger Twin-Screw Whine
      let boostBus = 0;
      if (turboBoost > 0.01 || this.bovEnv > 0.005) {
        const tWhineHz = 1850 + rpmNorm * 1950 + th * 450;
        this.boostPhase += tWhineHz / sr;
        if (this.boostPhase >= 1) this.boostPhase -= 1;
        boostBus += Math.sin(this.boostPhase * Math.PI * 2) * turboBoost * 0.035;

        this.bovEnv *= bovDecay;
        if (this.bovEnv > 0.005) {
          const bovRes = this.svfStep(this.svfBov, pink * this.bovEnv, 2400 + 800 * this.bovEnv, 3.2, sr);
          boostBus += bovRes.bp * 0.35;
        }
      }
      if (scWhine > 0.01) {
        const scHz = 880 + rpmNorm * 2350;
        this.scPhase += scHz / sr;
        if (this.scPhase >= 1) this.scPhase -= 1;
        boostBus += Math.sin(this.scPhase * Math.PI * 2) * scWhine * 0.038;
      }

      const rawMix = pistonBus * (1 - turbineMix) + turbineBus * turbineMix + boostBus;

      // Warm exhaust manifold saturation + silky top-end smoothing
      const satDrive = 1.25 + th * 0.9 + rpmNorm * 0.4;
      const saturated = Math.tanh(rawMix * satDrive);
      this.postLp += (saturated - this.postLp) * 0.38;
      out[i] = this.postLp * masterGain;
    }

    return true;
  }
}

registerProcessor('revd-combustion-engine', RevdCombustionEngineProcessor);
`;

export class EngineAudioSynth {
  private ctx: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGainNode: GainNode | null = null;

  // Fallback node chain for rare environments without AudioWorklet support
  private fallbackOsc: OscillatorNode | null = null;
  private fallbackNoise: AudioBufferSourceNode | null = null;
  private fallbackFilter: BiquadFilterNode | null = null;
  private fallbackNoiseFilter: BiquadFilterNode | null = null;
  private fallbackNoiseGain: GainNode | null = null;
  private fallbackGain: GainNode | null = null;

  private blobUrl: string | null = null;
  private enabled = false;
  private workletReady = false;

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

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 14;
      compressor.ratio.value = 4;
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

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      if (ctx.audioWorklet && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
        void this.initWorklet(ctx, compressor);
      } else {
        this.initFallbackNodes(ctx, compressor);
      }
    } catch {
      this.disable();
    }
  }

  private async initWorklet(ctx: AudioContext, destination: AudioNode): Promise<void> {
    try {
      const blob = new Blob([WORKLET_PROCESSOR_CODE], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      this.blobUrl = url;
      await ctx.audioWorklet.addModule(url);

      if (!this.enabled || this.ctx !== ctx) return;
      const node = new AudioWorkletNode(ctx, 'revd-combustion-engine', {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [1],
      });
      node.connect(destination);
      this.workletNode = node;
      this.workletReady = true;
    } catch {
      if (this.enabled && this.ctx === ctx) {
        this.initFallbackNodes(ctx, destination);
      }
    }
  }

  private initFallbackNodes(ctx: AudioContext, destination: AudioNode): void {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 55;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    filter.Q.value = 1.4;

    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.25;

    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(destination);

    // Brown/pink noise buffer for organic intake air in fallback
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.045 * (Math.random() * 2 - 1)) / 1.045;
      data[i] = Math.max(-1, Math.min(1, last * 2.8));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 380;
    noiseFilter.Q.value = 0.9;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.08;

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(destination);

    osc.start();
    noise.start();

    this.fallbackOsc = osc;
    this.fallbackFilter = filter;
    this.fallbackGain = oscGain;
    this.fallbackNoise = noise;
    this.fallbackNoiseFilter = noiseFilter;
    this.fallbackNoiseGain = noiseGain;
  }

  update(
    engineId: EngineId,
    rpm: number,
    throttle: number,
    isPlaying: boolean,
    _dtSec?: number,
    techId: EngineTechId = 'na'
  ): void {
    if (!this.enabled || !this.ctx || !this.masterGainNode) return;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    if (!isPlaying) {
      this.masterGainNode.gain.setTargetAtTime(0.0001, now, 0.04);
      return;
    }

    const spec = getEngineSpec(engineId);
    const prof = ENGINE_PHYSICAL_PROFILES[engineId];
    const dyn = computePhysicalEngineAudioParams(
      engineId,
      techId,
      rpm,
      spec.idleRpm,
      spec.maxRpm,
      throttle
    );

    if (this.workletReady && this.workletNode) {
      const p = this.workletNode.parameters;
      const set = (name: string, value: number, tc = 0.022) => {
        const param = p.get(name);
        if (param) {
          param.setTargetAtTime(value, now, tc);
        }
      };

      set('rpm', rpm, 0.02);
      set('idleRpm', spec.idleRpm, 0.05);
      set('maxRpm', spec.maxRpm, 0.05);
      set('throttle', dyn.throttle, 0.015);
      set('firingsPerRev', prof.firingsPerRev, 0.02);
      set('mufflerHz', prof.mufflerHz, 0.03);
      set('throatHz', prof.throatHz, 0.03);
      set('barkHz', prof.barkHz, 0.03);
      set('rumbleSub', prof.rumbleSub, 0.03);
      set('asymmetry', prof.asymmetry, 0.03);
      set('pulseSharpness', prof.pulseSharpness, 0.03);
      set('jitter', prof.jitter, 0.03);
      set('rotaryCharacter', prof.rotaryCharacter, 0.03);
      set('twoStrokePing', prof.twoStrokePing, 0.03);
      set('turbineMix', prof.turbineMix, 0.03);
      set('gasBurstMix', prof.gasBurstMix, 0.03);
      set('dieselKnock', dyn.dieselKnock, 0.03);
      set('turboBoost', dyn.turboBoost, 0.04);
      set('superchargerWhine', dyn.superchargerWhine, 0.03);
      set('masterGain', dyn.masterGain, 0.025);

      this.masterGainNode.gain.setTargetAtTime(0.95, now, 0.035);
      return;
    }

    if (
      this.fallbackOsc &&
      this.fallbackFilter &&
      this.fallbackGain &&
      this.fallbackNoiseFilter &&
      this.fallbackNoiseGain
    ) {
      this.fallbackOsc.frequency.setTargetAtTime(Math.max(28, dyn.firingHz * 1.3), now, 0.025);
      this.fallbackFilter.frequency.setTargetAtTime(dyn.barkDynamicHz, now, 0.03);
      this.fallbackGain.gain.setTargetAtTime(dyn.masterGain * 0.6, now, 0.03);
      this.fallbackNoiseFilter.frequency.setTargetAtTime(dyn.intakeDynamicHz, now, 0.03);
      this.fallbackNoiseGain.gain.setTargetAtTime(dyn.intakeGain * 0.55, now, 0.03);
      this.masterGainNode.gain.setTargetAtTime(0.85, now, 0.04);
    }
  }

  disable(): void {
    this.enabled = false;
    this.workletReady = false;

    try {
      this.workletNode?.disconnect();
      this.fallbackOsc?.stop();
      this.fallbackNoise?.stop();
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
    this.fallbackNoise = null;
    this.fallbackFilter = null;
    this.fallbackNoiseFilter = null;
    this.fallbackNoiseGain = null;
    this.fallbackGain = null;
    this.blobUrl = null;
  }
}
