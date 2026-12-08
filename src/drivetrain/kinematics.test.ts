import test from 'node:test';
import assert from 'node:assert/strict';
import { DRIVETRAIN_CATALOG } from './catalog.ts';
import {
  createInitialDrivetrainState,
  getDifferentialActionSummary,
  getDrivetrainHeadline,
  stepDrivetrain,
} from './kinematics.ts';

function advanceFrames(state: ReturnType<typeof createInitialDrivetrainState>, frames = 45) {
  let s = state;
  for (let i = 0; i < frames; i++) {
    s = stepDrivetrain(s, 0.03, 1);
  }
  return s;
}

test('All 5 drivetrain layouts initialize cleanly and maintain 100% total torque share', () => {
  for (const spec of DRIVETRAIN_CATALOG) {
    let state = createInitialDrivetrainState(spec.id);
    state = { ...state, throttleOn: true };
    state = advanceFrames(state, 35);
    const totalTorque = state.torqueFL + state.torqueFR + state.torqueRL + state.torqueRR;
    assert.ok(Math.abs(totalTorque - 100) < 0.5, `${spec.id} total torque was ${totalTorque}`);
    assert.ok(state.vehicleKmh > 10, `${spec.id} should accelerate under throttle`);
    assert.ok(state.roadTravelDist > 0, `${spec.id} roadTravelDist should advance positively forward`);
  }
});

test('Open diff overspeeds ice wheel while LSD transfers majority torque to dry wheel', () => {
  const baseOpen = {
    ...createInitialDrivetrainState('rwd'),
    diffType: 'open' as const,
    throttleOn: true,
    surfaceRL: 'ice' as const,
    surfaceRR: 'dry' as const,
  };
  const openRes = advanceFrames(baseOpen, 40);
  assert.ok(
    openRes.rpmRL > openRes.rpmRR * 1.25,
    `Open diff ice wheel (${openRes.rpmRL}) should overspeed dry wheel (${openRes.rpmRR})`
  );
  assert.equal(Math.round(openRes.torqueRL), 50);
  assert.equal(Math.round(openRes.torqueRR), 50);
  assert.ok(getDifferentialActionSummary(openRes).title.includes('One-Wheel Peel'));

  const baseLsd = { ...baseOpen, diffType: 'lsd' as const };
  const lsdRes = advanceFrames(baseLsd, 40);
  assert.ok(
    lsdRes.torqueRR > 65,
    `LSD should route majority torque (${lsdRes.torqueRR}%) to dry right wheel`
  );
  assert.ok(lsdRes.slipRL < openRes.slipRL, 'LSD should reduce ice wheelspin compared to open diff');
  assert.ok(getDifferentialActionSummary(lsdRes).title.includes('LSD'));
});

test('Locked diff enforces 1:1 left/right wheel speed and flags dry-pavement cornering bind', () => {
  const lockedTurn = {
    ...createInitialDrivetrainState('rwd'),
    diffType: 'locked' as const,
    throttleOn: true,
    steeringDeg: 30,
  };
  const res = advanceFrames(lockedTurn, 35);
  assert.ok(Math.abs(res.rpmRL - res.rpmRR) < 0.01, 'Locked diff forces identical wheel RPMs');
  assert.equal(res.rearSpiderRpm, 0, 'Locked diff prevents spider gear rotation');
  assert.ok(res.bindIntensity > 0.5, 'Locked diff turning sharply on dry asphalt triggers bind');
  assert.ok(getDrivetrainHeadline(res).includes('BIND'));
  assert.ok(getDifferentialActionSummary(res).title.includes('Binding'));
});

test('Cornering in Open diff spins outer wheel faster and activates differential spider gears', () => {
  const rightTurn = {
    ...createInitialDrivetrainState('rwd'),
    diffType: 'open' as const,
    throttleOn: true,
    steeringDeg: 28,
  };
  const res = advanceFrames(rightTurn, 35);
  assert.ok(res.rpmRL > res.rpmRR, 'Right turn must spin outside left wheel faster than inside right');
  assert.ok(Math.abs(res.rearSpiderRpm) > 5, 'Spider gears must spin when wheel speeds differ');
});

test('Part-time 4WD switches torque routing across 2H, 4H, and 4L low-range reduction', () => {
  const s2h = advanceFrames(
    { ...createInitialDrivetrainState('part_time_4wd'), transferMode: '2H', throttleOn: true },
    30
  );
  assert.equal(s2h.frontAxleShare, 0);
  assert.equal(s2h.rearAxleShare, 100);

  const s4l = advanceFrames(
    { ...createInitialDrivetrainState('part_time_4wd'), transferMode: '4L', throttleOn: true },
    30
  );
  assert.equal(s4l.frontAxleShare, 50);
  assert.equal(s4l.rearAxleShare, 50);
  assert.ok(s4l.effectiveFinalRatio > s2h.effectiveFinalRatio * 2.5, '4L multiplies final drive ratio');
});
