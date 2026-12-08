import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSMISSION_CATALOG } from './catalog';
import { createInitialTransmissionState, stepTransmissionKinematics } from './kinematics';
import {
  computeTransmissionAudioParams,
  TRANSMISSION_ACOUSTIC_PROFILES,
} from './audio';

test('every transmission architecture has a physical acoustic profile', () => {
  for (const spec of TRANSMISSION_CATALOG) {
    const prof = TRANSMISSION_ACOUSTIC_PROFILES[spec.id];
    assert.ok(prof, `Missing acoustic profile for ${spec.id}`);
    assert.ok(prof.caseLowHz >= 100 && prof.caseLowHz < prof.caseMidHz);
    assert.ok(prof.meshTeethFactor > 0.2);
  }
});

test('Manual transmission responds dynamically to gear selection, reverse spur, clutch disengagement, and input RPM', () => {
  let st = createInitialTransmissionState('manual');
  st.inputRpm = 2200;
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  const g1Low = computeTransmissionAudioParams(st, 'manual');

  st.inputRpm = 6200;
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  const g1High = computeTransmissionAudioParams(st, 'manual');
  assert.ok(g1High.meshHz > g1Low.meshHz * 2.2);
  assert.ok(g1High.masterGain > g1Low.masterGain);

  st.manualGear = 'R';
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  const rev = computeTransmissionAudioParams(st, 'manual');
  assert.equal(rev.reverseAmount, 1.0);
  assert.ok(rev.caseMidDynamicHz > g1High.caseMidDynamicHz);

  st.manualClutchEngaged = false;
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  const disengaged = computeTransmissionAudioParams(st, 'manual');
  assert.ok(disengaged.coupling < 0.25);
});

test('Automatic, DCT, CVT, AMT, and EV Drive produce distinct mode-accurate audio parameters', () => {
  // Automatic: Park decouples; D activates converter slip when unlocked
  let autoSt = createInitialTransmissionState('automatic');
  autoSt.autoRange = 'P';
  autoSt = stepTransmissionKinematics(autoSt, 0.02, 1 / 30);
  assert.equal(computeTransmissionAudioParams(autoSt, 'automatic').coupling, 0);

  autoSt.autoRange = 'D';
  autoSt.autoConverterLockup = false;
  autoSt = stepTransmissionKinematics(autoSt, 0.02, 1 / 30);
  const autoSlip = computeTransmissionAudioParams(autoSt, 'automatic');
  assert.ok(autoSlip.converterSlip > 0.2);

  // DCT: active gear meshing & clutch cross-coupling
  let dctSt = createInitialTransmissionState('dct');
  dctSt.inputRpm = 4500;
  dctSt = stepTransmissionKinematics(dctSt, 0.02, 1 / 30);
  const dctP = computeTransmissionAudioParams(dctSt, 'dct');
  assert.ok(dctP.meshHz > 150 && dctP.coupling >= 0.9);

  // CVT: belt mode + stepless belt speed scaling
  let cvtLow = createInitialTransmissionState('cvt');
  cvtLow.cvtRatio = 2.4;
  cvtLow.inputRpm = 2000;
  cvtLow = stepTransmissionKinematics(cvtLow, 0.02, 1 / 30);
  const pCvtLow = computeTransmissionAudioParams(cvtLow, 'cvt');

  let cvtHigh = createInitialTransmissionState('cvt');
  cvtHigh.cvtRatio = 0.6;
  cvtHigh.inputRpm = 6000;
  cvtHigh = stepTransmissionKinematics(cvtHigh, 0.02, 1 / 30);
  const pCvtHigh = computeTransmissionAudioParams(cvtHigh, 'cvt');
  assert.equal(pCvtHigh.cvtBeltMode, 1.0);
  assert.ok(pCvtHigh.cvtBeltHz > pCvtLow.cvtBeltHz * 2);

  // AMT: decouples during shifting phase
  const amtSt = createInitialTransmissionState('amt');
  amtSt.amtPhase = 'shifting';
  assert.ok(computeTransmissionAudioParams(amtSt, 'amt').coupling < 0.25);

  // EV: high-speed motor + regen state flag + zero combustion voice
  let evSt = createInitialTransmissionState('ev_drive');
  evSt.inputRpm = 12000;
  evSt.evRegen = true;
  evSt = stepTransmissionKinematics(evSt, 0.02, 1 / 30);
  const evP = computeTransmissionAudioParams(evSt, 'ev_drive');
  assert.equal(evP.evMode, 1.0);
  assert.equal(evP.evRegen, 1.0);
  assert.equal(evP.engineMix, 0);
  assert.ok(evP.evMotorHz > 300);

  // Paired ICE voice responds to throttleLevel & engine RPM
  const iceIdle = computeTransmissionAudioParams(
    { ...createInitialTransmissionState('dct'), inputRpm: 900, throttleLevel: 0 },
    'dct'
  );
  const icePull = computeTransmissionAudioParams(
    { ...createInitialTransmissionState('dct'), inputRpm: 6000, throttleLevel: 1 },
    'dct'
  );
  assert.ok(icePull.engineMix > 0.5);
  assert.ok(icePull.engineFiringHz > iceIdle.engineFiringHz * 5);
  assert.ok(icePull.engineThrottle > iceIdle.engineThrottle);
});
