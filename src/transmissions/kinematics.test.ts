import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCvtPulleyRadii,
  computePlanetaryAngularSpeeds,
  createInitialTransmissionState,
  CVT_RADIUS_SUM,
  PLANETARY_RING_TEETH,
  PLANETARY_SUN_TEETH,
  stepTransmissionKinematics,
} from './kinematics';
import { EV_FINAL_RATIO, MANUAL_RATIOS } from './catalog';

test('Manual transmission multiplies torque in forward gears, decouples on clutch open, and reverses in R', () => {
  let st = createInitialTransmissionState('manual');
  st.inputRpm = 3550;
  st.manualGear = '1';
  st.manualClutchEngaged = true;
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  assert.ok(Math.abs(st.outputRpm - 3550 / MANUAL_RATIOS['1']) < 1);

  st.manualGear = 'R';
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  assert.ok(st.outputRpm < 0, 'Reverse gear must invert output shaft rotation');

  const prevOut = Math.abs(st.outputRpm);
  st.manualClutchEngaged = false;
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  assert.ok(Math.abs(st.outputRpm) < prevOut, 'Opening clutch must drop driven output RPM');
});

test('Willis planetary equation holds identically across Park, Reverse, and Drive 1–4', () => {
  const S = PLANETARY_SUN_TEETH;
  const R = PLANETARY_RING_TEETH;

  const park = computePlanetaryAngularSpeeds(2000, 'P', 1);
  assert.equal(park.outputRpm, 0);

  const rev = computePlanetaryAngularSpeeds(2000, 'R', 1);
  assert.ok(rev.outputRpm < 0);
  assert.ok(
    Math.abs((R + S) * rev.carrierRpm - (R * rev.ringRpm + S * rev.sunRpm)) < 1e-6
  );

  for (const gear of [1, 2, 3, 4] as const) {
    const d = computePlanetaryAngularSpeeds(2200, 'D', gear);
    assert.ok(d.outputRpm > 0);
    assert.ok(
      Math.abs((R + S) * d.carrierRpm - (R * d.ringRpm + S * d.sunRpm)) < 1e-6,
      `Willis invariant failed for D gear ${gear}`
    );
  }
});

test('DCT shifts smoothly across odd/even shafts via alternating clutch handoff', () => {
  let st = createInitialTransmissionState('dct');
  assert.equal(st.dctGear, 2);
  assert.equal(st.dctPreselectGear, 3);
  assert.equal(st.dctClutchB, 1);
  assert.equal(st.dctClutchA, 0);

  st.dctTargetGear = 3;
  st = stepTransmissionKinematics(st, 0.05, 1 / 30);
  assert.ok(st.dctClutchA > 0 && st.dctClutchB < 1, 'Clutch A & B must cross-fade during shift');
  assert.ok(Math.abs(st.dctClutchA + st.dctClutchB - 1) < 1e-6);

  for (let i = 0; i < 12; i++) {
    st = stepTransmissionKinematics(st, 0.05, 1 / 30);
  }
  assert.equal(st.dctGear, 3);
  assert.equal(st.dctClutchA, 1);
  assert.equal(st.dctClutchB, 0);
  assert.equal(st.dctPreselectGear, 4);
});

test('CVT pulleys maintain constant belt-length radius sum and matched tangential surface speed', () => {
  for (const ratio of [2.6, 1.65, 1.0, 0.48]) {
    const { primaryRadius, secondaryRadius } = computeCvtPulleyRadii(ratio);
    assert.ok(Math.abs(primaryRadius + secondaryRadius - CVT_RADIUS_SUM) < 1e-9);
    assert.ok(Math.abs(secondaryRadius / primaryRadius - ratio) < 1e-9);

    let st = createInitialTransmissionState('cvt');
    st.cvtRatio = ratio;
    st.inputRpm = 2400;
    st = stepTransmissionKinematics(st, 0.02, 1 / 30);
    // Belt linear speed conservation: inputRpm * r1 == outputRpm * r2
    assert.ok(
      Math.abs(st.inputRpm * st.cvtPrimaryRadius - st.outputRpm * st.cvtSecondaryRadius) < 1e-6
    );
  }
});

test('AMT sequences through disengaging -> shifting -> engaging -> engaged', () => {
  let st = createInitialTransmissionState('amt');
  st.amtGear = '2';
  st.amtTargetGear = '3';

  st = stepTransmissionKinematics(st, 0.04, 1 / 30);
  assert.equal(st.amtPhase, 'disengaging');

  for (let i = 0; i < 10; i++) st = stepTransmissionKinematics(st, 0.05, 1 / 30);
  assert.ok(st.amtPhase === 'shifting' || st.amtPhase === 'engaging' || st.amtPhase === 'engaged');

  for (let i = 0; i < 30; i++) st = stepTransmissionKinematics(st, 0.05, 1 / 30);
  assert.equal(st.amtGear, '3');
  assert.equal(st.amtPhase, 'engaged');
  assert.equal(st.amtClutchClamp, 1);
});

test('EV single-speed drive delivers 9.0:1 reduction and supports regen mode', () => {
  let st = createInitialTransmissionState('ev_drive');
  st.inputRpm = 9000;
  st.evRegen = true;
  st = stepTransmissionKinematics(st, 0.02, 1 / 30);
  assert.equal(st.effectiveRatio, EV_FINAL_RATIO);
  assert.equal(st.outputRpm, 1000);
});
