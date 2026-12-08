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
  stepTransmissionWithDrivetrain,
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

test('Throttle ON accelerates wheel momentum and upshifting drops engine RPM proportionally', () => {
  let st = createInitialTransmissionState('manual');
  st.throttleOn = true;

  // Accelerate in 1st gear
  for (let i = 0; i < 90; i++) {
    st = stepTransmissionWithDrivetrain(st, 0.02, 1 / 30);
  }
  const rpmInFirst = st.inputRpm;
  const wheelInFirst = st.wheelRpm;
  assert.ok(rpmInFirst > 4500, `Expected 1st gear pull > 4500 RPM, got ${rpmInFirst}`);
  assert.ok(wheelInFirst > 1200, `Expected wheel momentum > 1200 RPM, got ${wheelInFirst}`);

  // Shift 1 -> 2 (preserve wheel momentum, drop engine RPM)
  st.manualGear = '2';
  for (let i = 0; i < 10; i++) {
    st = stepTransmissionWithDrivetrain(st, 0.02, 1 / 30);
  }
  assert.ok(
    st.inputRpm < rpmInFirst * 0.72,
    `Expected upshift to drop engine RPM from ${rpmInFirst}, got ${st.inputRpm}`
  );
  assert.ok(st.wheelRpm >= wheelInFirst * 0.98, 'Wheel momentum must carry across upshift');

  // Disengage clutch + Throttle OFF -> engine drops toward idle while wheels coast gently
  const wheelBeforeClutch = st.wheelRpm;
  st.throttleOn = false;
  st.manualClutchEngaged = false;
  for (let i = 0; i < 40; i++) {
    st = stepTransmissionWithDrivetrain(st, 0.02, 1 / 30);
  }
  assert.ok(st.inputRpm < 1600, `Engine should fall toward idle on coast/clutch, got ${st.inputRpm}`);
  assert.ok(st.outputRpm > wheelBeforeClutch * 0.8, 'Output shaft should coast smoothly on wheel momentum');
});

test('Automatic shifts upward with road speed under Throttle ON and EV regen brakes harder off-throttle', () => {
  let autoSt = createInitialTransmissionState('automatic');
  autoSt.throttleOn = true;
  for (let i = 0; i < 200; i++) {
    autoSt = stepTransmissionWithDrivetrain(autoSt, 0.02, 1 / 30);
  }
  assert.ok(autoSt.autoGear >= 2, `Expected automatic to upshift in Drive, stayed in ${autoSt.autoGear}`);
  assert.ok(autoSt.wheelRpm > 1400);

  let evCoast = createInitialTransmissionState('ev_drive');
  evCoast.wheelRpm = 1200;
  evCoast.inputRpm = 1200 * EV_FINAL_RATIO;
  evCoast.evRegen = false;

  let evRegen = { ...evCoast, evRegen: true };
  for (let i = 0; i < 30; i++) {
    evCoast = stepTransmissionWithDrivetrain(evCoast, 0.02, 1 / 30);
    evRegen = stepTransmissionWithDrivetrain(evRegen, 0.02, 1 / 30);
  }
  assert.ok(
    evRegen.wheelRpm < evCoast.wheelRpm - 300,
    `Expected EV regen (${evRegen.wheelRpm}) to decelerate faster than coast (${evCoast.wheelRpm})`
  );
});
