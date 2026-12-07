import test from 'node:test';
import assert from 'node:assert/strict';
import { computeInternalAudioParams, ENGINE_ACOUSTIC_SPECS } from './audio';
import { ENGINE_CATALOG } from './catalog';

test('every engine has a warm non-fatiguing internal acoustic spec', () => {
  for (const spec of ENGINE_CATALOG) {
    const ac = ENGINE_ACOUSTIC_SPECS[spec.id];
    assert.ok(ac, `Missing acoustic spec for ${spec.id}`);
    assert.ok(ac.peakCutoffHz <= 1450, `Cutoff too bright/harsh for ${spec.id}: ${ac.peakCutoffHz}`);
    assert.ok(ac.idleCutoffHz >= 200 && ac.idleCutoffHz < ac.peakCutoffHz);
    assert.equal(ac.harmonics.length, 6);
  }
});

test('computeInternalAudioParams scales pitch smoothly across rev range within ear-safe bounds', () => {
  for (const spec of ENGINE_CATALOG) {
    const idle = computeInternalAudioParams(spec.id, spec.idleRpm, spec.idleRpm, spec.maxRpm, 0);
    const mid = computeInternalAudioParams(
      spec.id,
      (spec.idleRpm + spec.maxRpm) * 0.5,
      spec.idleRpm,
      spec.maxRpm,
      0.6
    );
    const redline = computeInternalAudioParams(spec.id, spec.maxRpm, spec.idleRpm, spec.maxRpm, 1);

    assert.ok(idle.carrierHz >= 36, `${spec.id} idle carrier too low`);
    assert.ok(mid.carrierHz > idle.carrierHz, `${spec.id} carrier must climb with RPM`);
    assert.ok(redline.carrierHz > mid.carrierHz, `${spec.id} carrier must peak at redline`);
    assert.ok(redline.filter2CutoffHz <= 1500, `${spec.id} filter2 cutoff must stay warm`);
    assert.ok(redline.masterGain <= 0.4, `${spec.id} master gain must stay comfortable`);
    assert.ok(idle.lopeDepth > redline.lopeDepth, `${spec.id} idle firing lope should smooth out at high RPM`);
  }
});
