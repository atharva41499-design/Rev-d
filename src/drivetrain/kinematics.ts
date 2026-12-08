import {
  DIFF_CATALOG,
  DiffType,
  DrivetrainId,
  getDrivetrainSpec,
  SURFACE_MU,
  SurfaceType,
  TransferCaseMode,
} from './catalog';

export interface DrivetrainSimState {
  id: DrivetrainId;
  throttleOn: boolean;
  throttleLevel: number; // 0..1 smooth throttle demand
  brakeOn: boolean;
  steeringDeg: number; // -35 (left) .. +35 (right)
  diffType: DiffType;
  transferMode: TransferCaseMode; // 2H / 4H / 4L for part_time_4wd
  evRegen: boolean;

  surfaceFL: SurfaceType;
  surfaceFR: SurfaceType;
  surfaceRL: SurfaceType;
  surfaceRR: SurfaceType;

  // Dynamic mechanical speeds
  inputRpm: number;
  propshaftRpm: number;
  propshaftAngleRad: number;
  vehicleKmh: number;
  roadTravelDist: number;

  rpmFL: number;
  rpmFR: number;
  rpmRL: number;
  rpmRR: number;

  angleFL: number;
  angleFR: number;
  angleRL: number;
  angleRR: number;

  // Spider gear differential rotation (non-zero when left != right RPM)
  frontSpiderRpm: number;
  rearSpiderRpm: number;
  centerSpiderRpm: number;
  frontSpiderAngleRad: number;
  rearSpiderAngleRad: number;

  // Normalized torque share routed to each wheel (sum of driven wheels ~ 100%)
  torqueFL: number;
  torqueFR: number;
  torqueRL: number;
  torqueRR: number;
  frontAxleShare: number; // 0..100
  rearAxleShare: number; // 0..100

  // Slip & Scrub telemetry (0..1)
  slipFL: number;
  slipFR: number;
  slipRL: number;
  slipRR: number;
  maxSlip: number;
  bindIntensity: number; // Locked-diff dry pavement cornering scrub/bind
  effectiveFinalRatio: number;
}

export function createInitialDrivetrainState(id: DrivetrainId): DrivetrainSimState {
  const spec = getDrivetrainSpec(id);
  return {
    id,
    throttleOn: false,
    throttleLevel: 0.14,
    brakeOn: false,
    steeringDeg: 0,
    diffType: spec.defaultDiff,
    transferMode: id === 'part_time_4wd' ? '4H' : '2H',
    evRegen: false,
    surfaceFL: 'dry',
    surfaceFR: 'dry',
    surfaceRL: 'dry',
    surfaceRR: 'dry',
    inputRpm: spec.isElectric ? 1400 : 1950,
    propshaftRpm: 495,
    propshaftAngleRad: 0,
    vehicleKmh: 28,
    roadTravelDist: 0,
    rpmFL: 220,
    rpmFR: 220,
    rpmRL: 220,
    rpmRR: 220,
    angleFL: 0,
    angleFR: 0,
    angleRL: 0,
    angleRR: 0,
    frontSpiderRpm: 0,
    rearSpiderRpm: 0,
    centerSpiderRpm: 0,
    frontSpiderAngleRad: 0,
    rearSpiderAngleRad: 0,
    torqueFL: spec.hasFrontDrive ? (spec.hasRearDrive ? 25 : 50) : 0,
    torqueFR: spec.hasFrontDrive ? (spec.hasRearDrive ? 25 : 50) : 0,
    torqueRL: spec.hasRearDrive ? (spec.hasFrontDrive ? 25 : 50) : 0,
    torqueRR: spec.hasRearDrive ? (spec.hasFrontDrive ? 25 : 50) : 0,
    frontAxleShare: spec.hasFrontDrive ? (spec.hasRearDrive ? 50 : 100) : 0,
    rearAxleShare: spec.hasRearDrive ? (spec.hasFrontDrive ? 50 : 100) : 0,
    slipFL: 0,
    slipFR: 0,
    slipRL: 0,
    slipRR: 0,
    maxSlip: 0,
    bindIntensity: 0,
    effectiveFinalRatio: spec.finalDriveRatio,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function approach(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

interface AxleSolveResult {
  rpmL: number;
  rpmR: number;
  torqueShareL: number;
  torqueShareR: number;
  slipL: number;
  slipR: number;
  spiderRpm: number;
  netDriveForce: number;
  bindScrub: number;
}

/**
 * Solves single-axle differential mechanics under steering arc asymmetry and uneven surface grip.
 */
function solveAxle(
  carrierRpm: number,
  driven: boolean,
  diffType: DiffType,
  muL: number,
  muR: number,
  ackermannRatioL: number,
  ackermannRatioR: number,
  steeringAbsNorm: number,
  throttleLevel: number,
  brakeOn: boolean,
  isFrontAxle: boolean
): AxleSolveResult {
  if (!driven) {
    // Free-rolling undriven axle follows road cornering geometry cleanly
    const rpmL = carrierRpm * ackermannRatioL;
    const rpmR = carrierRpm * ackermannRatioR;
    return {
      rpmL,
      rpmR,
      torqueShareL: 0,
      torqueShareR: 0,
      slipL: 0,
      slipR: 0,
      spiderRpm: (rpmL - rpmR) * 0.5,
      netDriveForce: 0,
      bindScrub: 0,
    };
  }

  const targetL = carrierRpm * ackermannRatioL;
  const targetR = carrierRpm * ackermannRatioR;
  const loadDemand = brakeOn ? 0 : throttleLevel;
  const muMin = Math.min(muL, muR);
  const muSum = Math.max(0.05, muL + muR);

  // Wheel overspeed factor when demand exceeds tire traction limit (ice/wet spin)
  const excessL = Math.max(0, loadDemand * 0.85 - muL);
  const excessR = Math.max(0, loadDemand * 0.85 - muR);

  if (diffType === 'open') {
    // Open diff sends equal torque 50/50 -> weak tire spins up wildly while strong tire loses push
    const spinBoostL = excessL * (1.2 + (muR - muMin) * 1.45);
    const spinBoostR = excessR * (1.2 + (muL - muMin) * 1.45);

    // Total traction limited by 2 * muMin
    const slipPenalty = clamp(loadDemand * (1 - muMin) * 0.65, 0, 0.72);
    const rpmL =
      muL < muR && loadDemand > 0.25
        ? targetL * (1 + spinBoostL * 1.35)
        : targetL * (1 - (muR < muL ? slipPenalty * 0.5 : 0)) + targetL * spinBoostL * 0.5;
    const rpmR =
      muR < muL && loadDemand > 0.25
        ? targetR * (1 + spinBoostR * 1.35)
        : targetR * (1 - (muL < muR ? slipPenalty * 0.5 : 0)) + targetR * spinBoostR * 0.5;

    const slipL = clamp((rpmL - targetL) / Math.max(80, carrierRpm * 0.9), 0, 1);
    const slipR = clamp((rpmR - targetR) / Math.max(80, carrierRpm * 0.9), 0, 1);

    // Visual effective thrust balance: open diff leaves 50/50 torque cap -> grippy side cannot exceed slipping side
    return {
      rpmL: Math.max(0, rpmL),
      rpmR: Math.max(0, rpmR),
      torqueShareL: 50,
      torqueShareR: 50,
      slipL: Math.max(slipL, excessL * 0.9),
      slipR: Math.max(slipR, excessR * 0.9),
      spiderRpm: (rpmL - rpmR) * 0.5,
      netDriveForce: clamp(2 * muMin, 0.2, 2.0) * 0.5,
      bindScrub: 0,
    };
  }

  if (diffType === 'lsd') {
    // LSD arrests excessive wheel speed differential & routes up to 78% torque to the gripping tire
    const gripRatioL = muL / muSum;
    const gripRatioR = muR / muSum;
    const torqueShareL = clamp(50 + (gripRatioL - 0.5) * 58, 22, 78);
    const torqueShareR = 100 - torqueShareL;

    const rpmL = targetL * (1 + excessL * 0.28);
    const rpmR = targetR * (1 + excessR * 0.28);
    const slipL = clamp(excessL * 0.42, 0, 0.55);
    const slipR = clamp(excessR * 0.42, 0, 0.55);

    return {
      rpmL,
      rpmR,
      torqueShareL,
      torqueShareR,
      slipL,
      slipR,
      spiderRpm: (rpmL - rpmR) * 0.5,
      netDriveForce: clamp((muMin * 0.35 + Math.max(muL, muR) * 0.85), 0.25, 1.0),
      bindScrub: 0,
    };
  }

  if (diffType === 'locked') {
    // Locked spool forces exact 1:1 left/right RPM -> zero differential spider rotation
    const bothOnIce = muL < 0.25 && muR < 0.25;
    const spin = bothOnIce ? excessL * 0.5 : 0;
    const lockedRpm = carrierRpm * (1 + spin);

    // Steering on dry high-grip pavement forces inner/outer tires to scrub against each other!
    const avgMu = (muL + muR) * 0.5;
    const bindScrub =
      carrierRpm > 40 ? clamp(steeringAbsNorm * avgMu * 1.15, 0, 1) : 0;

    // Torque flows strongly to whichever wheel resists slip best
    const torqueShareL = clamp((muL / muSum) * 100, 12, 88);
    const torqueShareR = 100 - torqueShareL;

    return {
      rpmL: lockedRpm,
      rpmR: lockedRpm,
      torqueShareL,
      torqueShareR,
      slipL: bothOnIce ? 0.55 : bindScrub * 0.4,
      slipR: bothOnIce ? 0.55 : bindScrub * 0.4,
      spiderRpm: 0,
      netDriveForce: clamp(avgMu * 1.08, 0.25, 1.0),
      bindScrub,
    };
  }

  // Torque Vectoring: overdrives outer wheel in turns (+10% speed / up to 80% torque) & clamps ice spin
  const isTurningRight = ackermannRatioL > ackermannRatioR;
  const isTurningLeft = ackermannRatioR > ackermannRatioL;
  const turnBias =
    steeringAbsNorm > 0.08
      ? (isTurningRight ? 1 : isTurningLeft ? -1 : 0) * steeringAbsNorm * (isFrontAxle ? 14 : 24)
      : 0;
  const gripBias = ((muL - muR) / muSum) * 42;
  const torqueShareL = clamp(50 + gripBias + turnBias, 16, 84);
  const torqueShareR = 100 - torqueShareL;

  const rpmL = targetL * (1 + (isTurningRight ? steeringAbsNorm * 0.04 : 0) + excessL * 0.14);
  const rpmR = targetR * (1 + (isTurningLeft ? steeringAbsNorm * 0.04 : 0) + excessR * 0.14);

  return {
    rpmL,
    rpmR,
    torqueShareL,
    torqueShareR,
    slipL: clamp(excessL * 0.22, 0, 0.35),
    slipR: clamp(excessR * 0.22, 0, 0.35),
    spiderRpm: (rpmL - rpmR) * 0.5,
    netDriveForce: clamp((muL + muR) * 0.56, 0.28, 1.0),
    bindScrub: 0,
  };
}

export function stepDrivetrain(
  prev: DrivetrainSimState,
  dtRaw: number,
  speedScale: number
): DrivetrainSimState {
  const dt = clamp(dtRaw, 0.001, 0.05);
  const spec = getDrivetrainSpec(prev.id);

  // Smooth throttle & brake demand
  const targetThrottle = prev.throttleOn ? 1.0 : 0.12;
  const throttleLevel = approach(
    prev.throttleLevel,
    targetThrottle,
    prev.throttleOn ? 5.0 : 4.2,
    dt
  );

  // Effective ratio includes 4L low range when selected on Part-Time 4WD
  const lowMult =
    prev.id === 'part_time_4wd' && prev.transferMode === '4L'
      ? spec.lowRangeRatio ?? 2.72
      : 1.0;
  const effectiveFinalRatio = spec.finalDriveRatio * lowMult;

  const frontDriven =
    prev.id === 'fwd' ||
    prev.id === 'awd' ||
    prev.id === 'ev_dual_awd' ||
    (prev.id === 'part_time_4wd' && prev.transferMode !== '2H');
  const rearDriven =
    prev.id === 'rwd' ||
    prev.id === 'awd' ||
    prev.id === 'ev_dual_awd' ||
    prev.id === 'part_time_4wd';

  const muFL = SURFACE_MU[prev.surfaceFL];
  const muFR = SURFACE_MU[prev.surfaceFR];
  const muRL = SURFACE_MU[prev.surfaceRL];
  const muRR = SURFACE_MU[prev.surfaceRR];

  // Ackermann cornering wheel speed multipliers
  // Steering +deg = Right turn -> Left wheels are outside (faster), Right wheels are inside (slower)
  const steerRad = (prev.steeringDeg * Math.PI) / 180;
  const steerNorm = clamp(prev.steeringDeg / 35, -1, 1);
  const absSteerNorm = Math.abs(steerNorm);

  // Front track travels slightly wider arc than rear track while turning
  const frontArcBoost = 1 + absSteerNorm * 0.06;
  const halfTrackDiffF = Math.sin(steerRad) * 0.24;
  const halfTrackDiffR = Math.sin(steerRad) * 0.18;

  const ackFL = frontArcBoost * (1 + halfTrackDiffF);
  const ackFR = frontArcBoost * (1 - halfTrackDiffF);
  const ackRL = 1 + halfTrackDiffR;
  const ackRR = 1 - halfTrackDiffR;

  // Target propshaft / base wheel carrier speed driven by Throttle ON/OFF + Brake
  const maxCarrierRpm =
    prev.id === 'part_time_4wd' && prev.transferMode === '4L' ? 320 : 880;
  const cruiseCarrierRpm = prev.id === 'part_time_4wd' && prev.transferMode === '4L' ? 120 : 220;

  let targetCarrierRpm = prev.throttleOn ? maxCarrierRpm : cruiseCarrierRpm;
  if (prev.brakeOn) {
    targetCarrierRpm = 0;
  }

  // Approximate current road carrier RPM
  const prevCarrierRpm = clamp(prev.vehicleKmh / 0.128, 0, 1200);
  const accelRate = prev.brakeOn
    ? prev.evRegen
      ? 3.8
      : 3.1
    : prev.throttleOn
      ? 1.15
      : 0.42;

  const carrierRpm = approach(prevCarrierRpm, targetCarrierRpm, accelRate, dt);

  // Solve Front and Rear Axle Differentials
  const frontAxle = solveAxle(
    carrierRpm,
    frontDriven,
    prev.diffType,
    muFL,
    muFR,
    ackFL,
    ackFR,
    absSteerNorm,
    throttleLevel,
    prev.brakeOn,
    true
  );

  const rearAxle = solveAxle(
    carrierRpm,
    rearDriven,
    prev.diffType,
    muRL,
    muRR,
    ackRL,
    ackRR,
    absSteerNorm,
    throttleLevel,
    prev.brakeOn,
    false
  );

  // Center Split Calculation (for AWD / 4WD / Dual EV)
  let frontAxleShare = frontDriven ? 100 : 0;
  let rearAxleShare = rearDriven ? 100 : 0;
  let centerBind = 0;

  if (frontDriven && rearDriven) {
    if (prev.id === 'awd') {
      // Center Torsen/LSD dynamically shifts F/R torque toward the axle with greater traction
      const fGrip = frontAxle.netDriveForce;
      const rGrip = rearAxle.netDriveForce;
      const sum = Math.max(0.05, fGrip + rGrip);
      frontAxleShare = clamp((fGrip / sum) * 100, 28, 72);
      rearAxleShare = 100 - frontAxleShare;
    } else if (prev.id === 'part_time_4wd') {
      // Locked transfer case splits 50/50 — turning on high-grip dry asphalt creates center wind-up!
      frontAxleShare = 50;
      rearAxleShare = 50;
      const avgAllMu = (muFL + muFR + muRL + muRR) * 0.25;
      if (carrierRpm > 40) {
        centerBind = clamp(absSteerNorm * avgAllMu * 0.9, 0, 1);
      }
    } else if (prev.id === 'ev_dual_awd') {
      // Dual motor EV sends more power rearward under hard throttle, forward in regen
      const fGrip = frontAxle.netDriveForce;
      const rGrip = rearAxle.netDriveForce;
      const total = Math.max(0.05, fGrip + rGrip);
      const baseRearBias = prev.evRegen ? 0.42 : prev.throttleOn ? 0.6 : 0.5;
      const weightedR = rGrip * baseRearBias;
      const weightedF = fGrip * (1 - baseRearBias);
      frontAxleShare = clamp((weightedF / Math.max(0.05, weightedF + weightedR)) * 100, 20, 80);
      rearAxleShare = 100 - frontAxleShare;
      void total;
    }
  }

  const torqueFL = frontDriven ? (frontAxleShare * frontAxle.torqueShareL) / 100 : 0;
  const torqueFR = frontDriven ? (frontAxleShare * frontAxle.torqueShareR) / 100 : 0;
  const torqueRL = rearDriven ? (rearAxleShare * rearAxle.torqueShareL) / 100 : 0;
  const torqueRR = rearDriven ? (rearAxleShare * rearAxle.torqueShareR) / 100 : 0;

  // Input RPM scales cleanly with wheel carrier speed * effective final ratio (+ slip rev flare!)
  const slipFlare = Math.max(
    frontAxle.slipL,
    frontAxle.slipR,
    rearAxle.slipL,
    rearAxle.slipR
  );
  const rawInputRpm =
    carrierRpm * effectiveFinalRatio * (1 + slipFlare * 0.26) +
    (prev.throttleOn ? 380 : 0);
  const inputRpm = clamp(
    approach(prev.inputRpm, Math.max(spec.idleRpm, rawInputRpm), 4.5, dt),
    spec.idleRpm,
    spec.maxInputRpm
  );

  // Propshaft speed (0 on pure FWD or wire-connected EV Dual AWD)
  const hasPropshaft = prev.id === 'rwd' || prev.id === 'awd' || prev.id === 'part_time_4wd';
  const propshaftRpm = hasPropshaft ? carrierRpm * spec.finalDriveRatio : 0;

  // Vehicle speed slows slightly under heavy wheelspin or driveline bind
  const totalTractionEfficiency =
    frontDriven && rearDriven
      ? (frontAxle.netDriveForce + rearAxle.netDriveForce) * 0.5
      : frontDriven
        ? frontAxle.netDriveForce
        : rearAxle.netDriveForce;
  const vehicleKmh = clamp(
    carrierRpm * 0.128 * clamp(0.45 + totalTractionEfficiency * 0.55, 0.35, 1.0),
    0,
    185
  );

  const avgFrontRpm = (frontAxle.rpmL + frontAxle.rpmR) * 0.5;
  const avgRearRpm = (rearAxle.rpmL + rearAxle.rpmR) * 0.5;
  const centerSpiderRpm =
    prev.id === 'awd' ? (avgFrontRpm - avgRearRpm) * 0.5 : 0;

  // Advance rotary angles smoothly (scaled by speedPreset)
  const radPerRpmSec = ((Math.PI * 2) / 60) * speedScale * 0.22;
  const angleFL = prev.angleFL + frontAxle.rpmL * radPerRpmSec * dt;
  const angleFR = prev.angleFR + frontAxle.rpmR * radPerRpmSec * dt;
  const angleRL = prev.angleRL + rearAxle.rpmL * radPerRpmSec * dt;
  const angleRR = prev.angleRR + rearAxle.rpmR * radPerRpmSec * dt;
  const propshaftAngleRad = prev.propshaftAngleRad + propshaftRpm * radPerRpmSec * dt;
  const frontSpiderAngleRad = prev.frontSpiderAngleRad + frontAxle.spiderRpm * radPerRpmSec * 2.5 * dt;
  const rearSpiderAngleRad = prev.rearSpiderAngleRad + rearAxle.spiderRpm * radPerRpmSec * 2.5 * dt;
  const roadTravelDist = prev.roadTravelDist + vehicleKmh * speedScale * 0.65 * dt;

  const bindIntensity = clamp(
    Math.max(frontAxle.bindScrub, rearAxle.bindScrub, centerBind),
    0,
    1
  );

  return {
    ...prev,
    throttleLevel,
    inputRpm,
    propshaftRpm,
    propshaftAngleRad,
    vehicleKmh,
    roadTravelDist,
    rpmFL: frontAxle.rpmL,
    rpmFR: frontAxle.rpmR,
    rpmRL: rearAxle.rpmL,
    rpmRR: rearAxle.rpmR,
    angleFL,
    angleFR,
    angleRL,
    angleRR,
    frontSpiderRpm: frontDriven ? frontAxle.spiderRpm : 0,
    rearSpiderRpm: rearDriven ? rearAxle.spiderRpm : 0,
    centerSpiderRpm,
    frontSpiderAngleRad,
    rearSpiderAngleRad,
    torqueFL,
    torqueFR,
    torqueRL,
    torqueRR,
    frontAxleShare,
    rearAxleShare,
    slipFL: frontAxle.slipL,
    slipFR: frontAxle.slipR,
    slipRL: rearAxle.slipL,
    slipRR: rearAxle.slipR,
    maxSlip: Math.max(frontAxle.slipL, frontAxle.slipR, rearAxle.slipL, rearAxle.slipR),
    bindIntensity,
    effectiveFinalRatio,
  };
}

export function getDrivetrainHeadline(state: DrivetrainSimState): string {
  const diffLabel = DIFF_CATALOG[state.diffType].shortLabel.toUpperCase();
  const modePrefix =
    state.id === 'part_time_4wd'
      ? `${state.transferMode} · `
      : state.id === 'ev_dual_awd' && state.evRegen
        ? 'REGEN · '
        : '';

  if (state.bindIntensity > 0.35) {
    return `${modePrefix}${diffLabel} BIND WARNING — HIGH DRY-PAVEMENT SCRUB IN TURN`;
  }
  if (state.maxSlip > 0.45 && state.diffType === 'open') {
    return `${modePrefix}OPEN DIFF SLIP — ICE WHEEL OVERSPEEDING, GRIP WHEEL STARVED`;
  }
  if (state.maxSlip > 0.2) {
    return `${modePrefix}${diffLabel} ACTIVE — BIASING TORQUE AWAY FROM SLIPPING TIRE`;
  }
  if (Math.abs(state.steeringDeg) >= 8) {
    const dir = state.steeringDeg > 0 ? 'RIGHT' : 'LEFT';
    return `${modePrefix}CORNERING ${dir} (${Math.abs(state.steeringDeg)}°) — SPIDER GEARS EQUALIZING ARC`;
  }
  return `${modePrefix}${diffLabel} DIFF · ${Math.round(state.frontAxleShare)}/${Math.round(state.rearAxleShare)} F/R SPLIT`;
}

export function getDrivetrainActiveStep(state: DrivetrainSimState): number {
  if (state.id === 'part_time_4wd') {
    if (state.transferMode === '2H') return 1;
    if (state.transferMode === '4H') return state.diffType === 'locked' ? 4 : 2;
    return 3;
  }
  if (state.maxSlip > 0.35 || state.bindIntensity > 0.3) return 3;
  if (Math.abs(state.steeringDeg) > 6) return 2;
  if (state.throttleOn) return 1;
  return 4;
}

export function getDifferentialActionSummary(state: DrivetrainSimState): {
  title: string;
  detail: string;
} {
  const diffLabel = DIFF_CATALOG[state.diffType].label;
  const activeSpider = Math.round(
    Math.max(Math.abs(state.frontSpiderRpm), Math.abs(state.rearSpiderRpm))
  );

  if (state.bindIntensity > 0.35) {
    return {
      title: `${diffLabel}: Driveline Binding`,
      detail:
        state.id === 'part_time_4wd' && state.transferMode !== '2H' && state.diffType !== 'locked'
          ? 'Locked transfer case binds front & rear propshafts in dry turns — switch to 2H on dry pavement.'
          : 'Spool lock forces 1:1 Left/Right wheel speed, scrubbing dry outer/inner tires across the asphalt.',
    };
  }

  if (state.maxSlip > 0.35) {
    if (state.diffType === 'open') {
      return {
        title: 'Open Diff: One-Wheel Peel',
        detail: `Spider gears spin at ${activeSpider} RPM, dumping speed to the icy tire while the grippy tire stalls at 50/50 torque cap.`,
      };
    }
    if (state.diffType === 'lsd') {
      const highTorque = Math.round(
        Math.max(state.torqueFL, state.torqueFR, state.torqueRL, state.torqueRR)
      );
      return {
        title: 'LSD Clutches Engaging',
        detail: `Friction/helical bias clamps carrier slip, routing ${highTorque}% axle push over to the gripping tire.`,
      };
    }
    if (state.diffType === 'torque_vectoring') {
      return {
        title: 'Active Torque Vectoring',
        detail: 'Dual side-clutches arrest ice wheelspin and dynamically overdrive the high-traction tire.',
      };
    }
    return {
      title: 'Locked Axle: Equal Pull',
      detail: 'Both axle shafts turn locked at 1:1 RPM so the gripping tire pulls the chassis cleanly past the ice patch.',
    };
  }

  if (Math.abs(state.steeringDeg) >= 6) {
    if (state.diffType === 'torque_vectoring') {
      return {
        title: 'Cornering: Outer Overdrive',
        detail: `Steering ${Math.abs(state.steeringDeg)}° — outer overdrive clutch sends extra yaw torque to help pivot the car.`,
      };
    }
    return {
      title: `Cornering: Spider Gears at ${activeSpider} RPM`,
      detail: 'Outside tires trace a longer arc than inside tires; spider gears orbit smoothly to prevent scrubbing.',
    };
  }

  return {
    title: `${diffLabel}: Straight Cruise`,
    detail:
      state.diffType === 'locked'
        ? 'Locking sleeve bolts both half-shafts 1:1. Turn steering or drop one tire onto ice to test trade-offs.'
        : 'Left & right wheels turn at identical speed on dry tarmac — spider gears ride quietly with the ring carrier.',
  };
}
