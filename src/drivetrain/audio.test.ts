import test from 'node:test';
import assert from 'node:assert/strict';
import { DRIVETRAIN_CATALOG } from './catalog.ts';
import {
  createInitialDrivetrainState,
  DrivetrainSimState,
  stepDrivetrain,
} from './kinematics.ts';
import { computeDrivetrainAudioParams, DRIVETRAIN_ACOUSTIC_PROFILES } from './audio.ts';

test('Every drivetrain layout has a defined acoustic profile', () => {
  for (const spec of DRIVETRAIN_CATALOG) {
    const prof = DRIVETRAIN_ACOUSTIC_PROFILES[spec.id];
    assert.ok(prof.hypoidRingHz > 0);
    assert.ok(prof.caseLowHz > 0);
  }
});

test('Spider chatter activates during turns and ice slip, while locked bind activates scrub audio', () => {
  let turnState: DrivetrainSimState = {
    ...createInitialDrivetrainState('rwd'),
    diffType: 'open',
    steeringDeg: 28,
    throttleOn: true,
  };
  for (let i = 0; i < 30; i++) turnState = stepDrivetrain(turnState, 0.03, 1);

  const turnAudio = computeDrivetrainAudioParams(turnState, 'rwd');
  assert.ok(turnAudio.spiderActivity > 0.1, 'Cornering should activate spider gear chatter audio');

  let lockTurn: DrivetrainSimState = { ...turnState, diffType: 'locked' };
  for (let i = 0; i < 30; i++) lockTurn = stepDrivetrain(lockTurn, 0.03, 1);
  const lockAudio = computeDrivetrainAudioParams(lockTurn, 'rwd');
  assert.equal(lockAudio.spiderActivity, 0, 'Locked diff stops spider gear chatter');
  assert.ok(lockAudio.bindScrubAmount > 0.4, 'Locked turn on dry pavement activates bind scrub audio');
});

test('EV Dual-Motor AWD outputs electric motor mode and 4WD 4L boosts lowRangeMix', () => {
  const evAudio = computeDrivetrainAudioParams(createInitialDrivetrainState('ev_dual_awd'), 'ev_dual_awd');
  assert.equal(evAudio.evMode, 1);

  const fourL = { ...createInitialDrivetrainState('part_time_4wd'), transferMode: '4L' as const };
  const fourLAudio = computeDrivetrainAudioParams(fourL, 'part_time_4wd');
  assert.equal(fourLAudio.lowRangeMix, 1);
});
