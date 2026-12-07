import { TransmissionId } from './catalog';
import { TransmissionSimState } from './kinematics';

/**
 * Subtle mechanical gearbox / electric inverter audio synthesizer.
 */
export class TransmissionAudioSynth {
  private ctx: AudioContext | null = null;
  private oscGear: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private enabled = false;

  enable(): void {
    if (this.enabled || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      filter.Q.value = 1.4;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      const oscGear = ctx.createOscillator();
      oscGear.type = 'triangle';
      oscGear.frequency.value = 110;

      const oscSub = ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.value = 55;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.45;

      oscGear.connect(filter);
      oscSub.connect(subGain);
      subGain.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      oscGear.start();
      oscSub.start();

      this.ctx = ctx;
      this.oscGear = oscGear;
      this.oscSub = oscSub;
      this.filter = filter;
      this.masterGain = masterGain;
      this.enabled = true;

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      this.disable();
    }
  }

  update(state: TransmissionSimState, isPlaying: boolean, id: TransmissionId): void {
    if (!this.enabled || !this.ctx || !this.oscGear || !this.oscSub || !this.filter || !this.masterGain) {
      return;
    }

    const now = this.ctx.currentTime;
    if (!isPlaying || state.inputRpm < 10) {
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }

    const norm = Math.min(1, state.inputRpm / (id === 'ev_drive' ? 16000 : 7500));
    const baseFreq = id === 'ev_drive' ? 140 + norm * 420 : 62 + norm * 170;
    const gearWhine =
      Math.abs(state.outputRpm) > 5
        ? Math.min(180, Math.abs(state.outputRpm) * 0.05)
        : 0;

    this.oscGear.frequency.setTargetAtTime(baseFreq + gearWhine, now, 0.04);
    this.oscSub.frequency.setTargetAtTime(Math.max(36, baseFreq * 0.5), now, 0.04);
    this.filter.frequency.setTargetAtTime(id === 'ev_drive' ? 980 : 680 + norm * 420, now, 0.05);
    this.masterGain.gain.setTargetAtTime(0.08 + norm * 0.06, now, 0.05);
  }

  disable(): void {
    this.enabled = false;
    try {
      this.oscGear?.stop();
      this.oscSub?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.oscGear = null;
    this.oscSub = null;
    this.filter = null;
    this.masterGain = null;
  }
}
