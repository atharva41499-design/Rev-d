import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getEngineLiveSummary,
  getFlatFourCylinderStates,
  getFlatSixCylinderStates,
  getFourStrokePhase,
  getFourStrokeValveLifts,
  getGasTurbineState,
  getHBlockCylinderStates,
  getInline3CylinderStates,
  getInline4CylinderStates,
  getInline5CylinderStates,
  getInline6CylinderStates,
  getOpposedPistonState,
  getRadialCylinderStates,
  getSliderCrankKinematics,
  getTwinRotorKinematics,
  getTwoStrokePhase,
  getV10CylinderStates,
  getV12CylinderStates,
  getV6CylinderStates,
  getV8CylinderStates,
  getVTwinCylinderStates,
  getWankelHousingPoint,
  getWankelKinematics,
  getWMultiCylinderStates,
  RADIAL_FIRING_ORDER,
  stepRpm,
} from './kinematics';
import { ENGINE_CATALOG } from './catalog';

test('Wankel rotor apexes lie exactly on the epitrochoid housing at all angles', () => {
  const R = 115;
  const e = 18;
  for (let deg = 0; deg <= 1080; deg += 37) {
    const { apexes } = getWankelKinematics(deg, R, e);
    assert.equal(apexes.length, 3);
    for (const apex of apexes) {
      const housingPt = getWankelHousingPoint(apex.u, R, e);
      assert.ok(Math.abs(apex.x - housingPt.x) < 1e-9, `x mismatch at ${deg} deg`);
      assert.ok(Math.abs(apex.y - housingPt.y) < 1e-9, `y mismatch at ${deg} deg`);
    }
  }
});

test('Wankel 3 chambers always represent distinct concurrent jobs near ignition', () => {
  const { chambers } = getWankelKinematics(105, 115, 18);
  const phases = new Set(chambers.map((c) => c.phase));
  assert.ok(phases.size >= 2, 'Multiple concurrent chamber jobs should be active');
});

test('Twin-Rotor Wankel offsets Rotor 2 by 180 rotor-degrees (540 shaft-degrees)', () => {
  const { rotor1, rotor2 } = getTwinRotorKinematics(0, 100, 16);
  const deltaCenter = Math.hypot(rotor1.center.x - rotor2.center.x, rotor1.center.y - rotor2.center.y);
  assert.ok(Math.abs(deltaCenter - 32) < 1e-6);
});

test('Slider-crank kinematics hit exact TDC and BDC limits', () => {
  const r = 40;
  const L = 130;
  const tdc = getSliderCrankKinematics(0, r, L);
  const bdc = getSliderCrankKinematics(180, r, L);

  assert.ok(Math.abs(tdc.pistonDistance - (L + r)) < 1e-9);
  assert.ok(Math.abs(bdc.pistonDistance - (L - r)) < 1e-9);
  assert.ok(Math.abs(tdc.rodAngleRad) < 1e-9);
  assert.ok(Math.abs(bdc.rodAngleRad) < 1e-9);
});

test('4-stroke valve lifts open only during intake and exhaust strokes', () => {
  assert.equal(getFourStrokePhase(90), 'intake');
  assert.equal(getFourStrokePhase(270), 'compression');
  assert.equal(getFourStrokePhase(450), 'power');
  assert.equal(getFourStrokePhase(630), 'exhaust');

  const intake = getFourStrokeValveLifts(90);
  assert.ok(intake.intakeLift > 0.8);
  assert.equal(intake.exhaustLift, 0);

  const compression = getFourStrokeValveLifts(270);
  assert.equal(compression.intakeLift, 0);
  assert.equal(compression.exhaustLift, 0);

  const exhaust = getFourStrokeValveLifts(630);
  assert.equal(exhaust.intakeLift, 0);
  assert.ok(exhaust.exhaustLift > 0.8);
});

test('2-stroke completes full cycle in 360 degrees', () => {
  assert.equal(getTwoStrokePhase(45), 'power');
  assert.equal(getTwoStrokePhase(175), 'exhaust');
  assert.equal(getTwoStrokePhase(255), 'intake');
  assert.equal(getTwoStrokePhase(320), 'compression');
});

test('5-cylinder radial fires in 1-3-5-2-4 sequence every 144 degrees', () => {
  for (let orderIdx = 0; orderIdx < RADIAL_FIRING_ORDER.length; orderIdx++) {
    const crankDeg = orderIdx * 144 + 10;
    const states = getRadialCylinderStates(crankDeg);
    const expectedCylIdx = RADIAL_FIRING_ORDER[orderIdx];
    const target = states.find((s) => s.cylIndex === expectedCylIdx);
    assert.equal(target?.phase, 'power');
  }
});

test('Inline-3, Inline-4, Inline-5, and Inline-6 fire in exact even intervals', () => {
  // Inline-3: 1-2-3 every 240 deg
  [1, 2, 3].forEach((cyl, idx) => {
    const states = getInline3CylinderStates(idx * 240 + 10);
    assert.equal(states.length, 3);
    assert.equal(states.find((s) => s.cylinderNumber === cyl)?.phase, 'power');
  });

  // Inline-4: 1-3-4-2 every 180 deg
  const expectedOrder = [1, 3, 4, 2];
  for (let i = 0; i < expectedOrder.length; i++) {
    const states = getInline4CylinderStates(i * 180 + 12);
    assert.equal(states.length, 4);
    const phases = new Set(states.map((s) => s.phase));
    assert.equal(phases.size, 4, 'All 4 strokes should run concurrently in an Inline-4');
    const firing = states.find((s) => s.cylinderNumber === expectedOrder[i]);
    assert.equal(firing?.phase, 'power');
  }

  // Inline-5: 1-2-4-5-3 every 144 deg
  [1, 2, 4, 5, 3].forEach((cyl, idx) => {
    const states = getInline5CylinderStates(idx * 144 + 10);
    assert.equal(states.length, 5);
    assert.equal(states.find((s) => s.cylinderNumber === cyl)?.phase, 'power');
  });

  // Inline-6: 1-5-3-6-2-4 every 120 deg
  [1, 5, 3, 6, 2, 4].forEach((cyl, idx) => {
    const states = getInline6CylinderStates(idx * 120 + 10);
    assert.equal(states.length, 6);
    assert.equal(states.find((s) => s.cylinderNumber === cyl)?.phase, 'power');
  });
});

test('45° V-Twin produces uneven 315° / 405° firing spacing across shared crankpin', () => {
  const fire1 = getVTwinCylinderStates(0, 45);
  assert.equal(fire1[0].cylinderNumber, 1);
  assert.ok(fire1[0].sparkIntensity > 0.9);
  assert.equal(fire1[1].sparkIntensity, 0);

  const fire2 = getVTwinCylinderStates(315, 45);
  assert.equal(fire2[1].cylinderNumber, 2);
  assert.ok(fire2[1].sparkIntensity > 0.9);
  assert.equal(fire2[0].sparkIntensity, 0);
});

test('Flat-Four and Flat-Six boxers fire smoothly across left and right banks', () => {
  const expected = [
    { deg: 10, cyl: 1, bank: 'right' },
    { deg: 190, cyl: 3, bank: 'right' },
    { deg: 370, cyl: 2, bank: 'left' },
    { deg: 550, cyl: 4, bank: 'left' },
  ];
  for (const item of expected) {
    const states = getFlatFourCylinderStates(item.deg);
    assert.equal(states.length, 4);
    const target = states.find((s) => s.cylinderNumber === item.cyl);
    assert.equal(target?.bank, item.bank);
    assert.equal(target?.phase, 'power');
  }

  // Flat-Six: 1-6-2-4-3-5 every 120 deg
  [1, 6, 2, 4, 3, 5].forEach((cyl, idx) => {
    const states = getFlatSixCylinderStates(idx * 120 + 8);
    assert.equal(states.length, 6);
    assert.equal(states.find((s) => s.cylinderNumber === cyl)?.phase, 'power');
  });
});

test('V6, V8, V10, V12, W12, W16, H-Block, Opposed-Piston, and Gas Turbine kinematics', () => {
  for (let cyl = 1; cyl <= 6; cyl++) {
    const states = getV6CylinderStates((cyl - 1) * 120 + 8);
    assert.equal(states.length, 6);
    assert.equal(states.find((s) => s.cylinderNumber === cyl)?.phase, 'power');
  }

  const v8Order = [1, 8, 4, 3, 6, 5, 7, 2];
  v8Order.forEach((cyl, i) => {
    const states = getV8CylinderStates(i * 90 + 5);
    assert.equal(states.length, 8);
    assert.equal(states.find((s) => s.cylinderNumber === cyl)?.phase, 'power');
  });

  const v10Order = [1, 6, 5, 10, 2, 7, 3, 8, 4, 9];
  v10Order.forEach((cyl, i) => {
    const states = getV10CylinderStates(i * 72 + 4);
    assert.equal(states.length, 10);
    assert.equal(states.find((s) => s.cylinderNumber === cyl)?.phase, 'power');
  });

  const v12 = getV12CylinderStates(5);
  assert.equal(v12.length, 12);
  assert.equal(v12.find((s) => s.cylinderNumber === 1)?.phase, 'power');

  assert.equal(getWMultiCylinderStates(0, 12).length, 12);
  assert.equal(getWMultiCylinderStates(0, 16).length, 16);
  assert.equal(getHBlockCylinderStates(0).length, 4);

  const op = getOpposedPistonState(0);
  assert.equal(op.rightCrankDeg, 12, 'Exhaust crank must lead intake crank by 12 degrees');
  assert.equal(op.phase, 'power');

  const gt = getGasTurbineState(200);
  assert.equal(gt.activeZone, 'power');
});

test('stepRpm climbs with open throttle and settles toward idle when closed', () => {
  const revved = stepRpm(950, {
    idleRpm: 950,
    maxRpm: 9000,
    throttle: 0.92,
    dtSec: 0.1,
  });
  assert.ok(revved > 2500);

  const coasted = stepRpm(7000, {
    idleRpm: 950,
    maxRpm: 9000,
    throttle: 0,
    dtSec: 0.2,
  });
  assert.ok(coasted < 7000 && coasted > 950);
});

test('getEngineLiveSummary succeeds for all 22 engine architectures', () => {
  assert.equal(ENGINE_CATALOG.length, 22);
  for (const spec of ENGINE_CATALOG) {
    const sum = getEngineLiveSummary(spec.id, 360);
    assert.ok(sum.headline.length > 0, `Missing headline for ${spec.id}`);
    assert.ok(sum.explanation.length > 0, `Missing explanation for ${spec.id}`);
  }
});
