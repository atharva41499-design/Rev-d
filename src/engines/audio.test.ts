import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeInternalAudioParams,
  computePhysicalEngineAudioParams,
  ENGINE_ACOUSTIC_SPECS,
  ENGINE_PHYSICAL_PROFILES,
} from './audio';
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

test('every engine has a valid physical combustion-pulse & exhaust profile', () => {
  for (const spec of ENGINE_CATALOG) {
    const prof = ENGINE_PHYSICAL_PROFILES[spec.id];
    assert.ok(prof, `Missing physical audio profile for ${spec.id}`);
    assert.ok(prof.firingsPerRev >= 0.5 && prof.firingsPerRev <= 10);
    assert.ok(prof.mufflerHz >= 60 && prof.mufflerHz < prof.throatHz);
    assert.ok(prof.throatHz < prof.barkHz);
    assert.ok(prof.gasBurstMix >= 0.1 && prof.gasBurstMix <= 0.9);
  }
});

test('physical engine audio scales firing frequency, formants, and throttle intake roar across 9000+ RPM', () => {
  for (const spec of ENGINE_CATALOG) {
    const idle = computePhysicalEngineAudioParams(spec.id, 'na', spec.idleRpm, spec.idleRpm, spec.maxRpm, 0);
    const throttleSnap = computePhysicalEngineAudioParams(spec.id, 'na', spec.idleRpm, spec.idleRpm, spec.maxRpm, 1);
    const mid = computePhysicalEngineAudioParams(
      spec.id,
      'na',
      (spec.idleRpm + spec.maxRpm) * 0.5,
      spec.idleRpm,
      spec.maxRpm,
      0.6
    );
    const redline = computePhysicalEngineAudioParams(spec.id, 'na', spec.maxRpm, spec.idleRpm, spec.maxRpm, 1);

    // Immediate throttle snap opens intake roar and exhaust bark even at idle RPM
    assert.ok(throttleSnap.intakeGain > idle.intakeGain, `${spec.id} throttle snap must boost intake roar`);
    assert.ok(throttleSnap.barkGain > idle.barkGain, `${spec.id} throttle snap must open exhaust bark`);
    assert.ok(throttleSnap.intakeDynamicHz > idle.intakeDynamicHz);

    // Full rev climb multiplies firing rate proportionally across the entire tach (no stuck idle)
    const minMidRatio = spec.id === 'gas_turbine' ? 1.9 : 2.5;
    assert.ok(mid.firingHz > idle.firingHz * minMidRatio, `${spec.id} firingHz must rise sharply at mid RPM`);
    assert.ok(redline.firingHz > mid.firingHz * 1.4, `${spec.id} firingHz must keep climbing to redline`);
    assert.ok(redline.throatDynamicHz > idle.throatDynamicHz);
    assert.ok(redline.barkDynamicHz > idle.barkDynamicHz);
    assert.ok(redline.masterGain > idle.masterGain && redline.masterGain <= 0.55);

    if (spec.supportsDiesel) {
      const diesel = computePhysicalEngineAudioParams(spec.id, 'diesel', spec.idleRpm, spec.idleRpm, spec.maxRpm, 0.5);
      assert.ok(diesel.dieselKnock > 0.5, `${spec.id} diesel mode should enable compression knock`);
    }
    if (spec.supportsForcedInduction) {
      const turbo = computePhysicalEngineAudioParams(spec.id, 'turbo', spec.maxRpm, spec.idleRpm, spec.maxRpm, 1);
      const sc = computePhysicalEngineAudioParams(spec.id, 'supercharger', spec.maxRpm, spec.idleRpm, spec.maxRpm, 1);
      assert.ok(turbo.turboBoost > 0.5);
      assert.ok(sc.superchargerWhine > 0.5);
    }
  }
});
