import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINE_CATALOG } from './catalog';
import {
  ENGINE_INFO_CATALOG,
  resolveEngineTechMeta,
} from './engineInfoCatalog';
import {
  getEnginePresentationData,
  getPresentationDegPerSec,
  getStepAtAngle,
  getStepProgress,
  getStepSpanDeg,
} from './presentationCatalog';

test('All 22 engines have complete Engine Info profiles and structured fields', () => {
  assert.equal(ENGINE_CATALOG.length, 22);
  for (const spec of ENGINE_CATALOG) {
    const info = ENGINE_INFO_CATALOG[spec.id];
    assert.ok(info, `Missing ENGINE_INFO_CATALOG entry for ${spec.id}`);
    assert.ok(info.engineType.length > 0);
    assert.ok(info.cylinderOrRotorCount.length > 0);
    assert.ok(info.configuration.length > 0);
    assert.ok(info.operatingCycle.length > 0);
    assert.ok(info.typicalApplications.length > 0);
    assert.ok(info.keyFeatures.length >= 3, `${spec.id} needs >= 3 keyFeatures`);
    assert.ok(info.advantagesDetailed.length >= 2, `${spec.id} needs >= 2 advantages`);
    assert.ok(info.disadvantagesDetailed.length >= 2, `${spec.id} needs >= 2 disadvantages`);
    assert.ok(info.whereUsed.length >= 2, `${spec.id} needs >= 2 whereUsed examples`);
    assert.ok(info.whatMakesItDifferent.length > 20);
  }
});

test('Every engine presentation sequence partitions its full thermodynamic cycle cleanly', () => {
  for (const spec of ENGINE_CATALOG) {
    const bundle = getEnginePresentationData(spec.id, 'na');
    assert.ok(bundle.steps.length >= 3, `${spec.id} should have at least 3 steps`);

    let totalSpan = 0;
    for (let i = 0; i < bundle.steps.length; i++) {
      const step = bundle.steps[i];
      assert.equal(step.stepNumber, i + 1);
      assert.ok(step.highlightComponents.length > 0, `${spec.id} step ${i + 1} needs highlights`);
      assert.ok(step.callouts.length > 0, `${spec.id} step ${i + 1} needs callouts`);
      assert.ok(step.whatsHappening.length > 10);
      assert.ok(step.theMechanics.length > 20);
      assert.ok(step.didYouKnow.length > 15);
      totalSpan += getStepSpanDeg(step, spec.cycleDegrees);
    }

    assert.equal(
      totalSpan,
      spec.cycleDegrees,
      `${spec.id} step spans (${totalSpan}°) must sum to cycleDegrees (${spec.cycleDegrees}°)`
    );
  }
});

test('Architecture-specific cycles: 4-stroke = 720°/4 steps, 2-stroke = 360°/3 steps, Wankel = 1080°/4 steps', () => {
  const four = getEnginePresentationData('four_stroke', 'na');
  assert.equal(four.steps.length, 4);
  assert.deepEqual(
    four.steps.map((s) => s.phase),
    ['intake', 'compression', 'power', 'exhaust']
  );

  const two = getEnginePresentationData('two_stroke', 'na');
  assert.equal(two.steps.length, 3);
  assert.equal(
    two.steps.reduce((acc, s) => acc + getStepSpanDeg(s, 360), 0),
    360
  );
  assert.ok(two.steps[2].flowCues.includes('scavenge_loop'));

  const wankel = getEnginePresentationData('wankel', 'na');
  assert.equal(wankel.steps.length, 4);
  assert.equal(
    wankel.steps.reduce((acc, s) => acc + getStepSpanDeg(s, 1080), 0),
    1080
  );
});

test('Diesel mode eliminates spark ignition claims and switches intake to pure air', () => {
  const dieselBundle = getEnginePresentationData('four_stroke', 'diesel');
  assert.equal(dieselBundle.isDiesel, true);
  assert.match(dieselBundle.ignitionLabel, /Compression Ignition/i);
  assert.match(dieselBundle.fuelLabel, /CRDI|Common-Rail Diesel/i);

  const intake = dieselBundle.steps.find((s) => s.phase === 'intake')!;
  assert.ok(!intake.flowCues.includes('fuel_spray'), 'Diesel intake must draw pure air only');
  assert.match(intake.whatsHappening, /pure air/i);

  const power = dieselBundle.steps.find((s) => s.phase === 'power')!;
  assert.ok(power.flowCues.includes('fuel_spray'), 'Diesel power step must spray fuel at TDC');
  assert.match(power.whatsHappening, /no spark plug/i);

  const meta = resolveEngineTechMeta(ENGINE_INFO_CATALOG.inline_4, 'diesel');
  assert.equal(meta.isDiesel, true);
});

test('Wrap-around step resolution and progress work cleanly across boundary angles', () => {
  const wankel = getEnginePresentationData('wankel', 'na');
  // Step 1 (compression) wraps 990° -> 105° in 1080° cycle
  assert.equal(getStepAtAngle(wankel.steps, 1000, 1080), 1);
  assert.equal(getStepAtAngle(wankel.steps, 20, 1080), 1);
  assert.ok(getStepProgress(wankel.steps[1], 1000, 1080) > 0);
  assert.ok(getStepProgress(wankel.steps[1], 20, 1080) > 0.5);

  const two = getEnginePresentationData('two_stroke', 'na');
  assert.equal(getStepAtAngle(two.steps, 350, 360), 0);
  assert.equal(getStepAtAngle(two.steps, 10, 360), 1);
  assert.equal(getStepAtAngle(two.steps, 150, 360), 2);

  assert.ok(getPresentationDegPerSec(720, 2) > getPresentationDegPerSec(720, 1));
  assert.ok(getPresentationDegPerSec(720, 1) > getPresentationDegPerSec(720, 0.5));
});
