import * as THREE from 'three';
import { DiffType, DrivetrainId, getDrivetrainSpec, SurfaceType } from '../drivetrain/catalog';
import { DrivetrainSimState } from '../drivetrain/kinematics';
import { createMechanicalMaterials, MechanicalMaterials } from './materials';
import { createSpurGearGeometry } from './proceduralParts';
import { disposeObjectTree } from './studio';

export interface Drivetrain3DRig {
  group: THREE.Group;
  recommendedFloorY: number;
  update: (state: DrivetrainSimState, explodeFactor: number, showCutaway: boolean) => void;
  dispose: () => void;
}

function makeGearMesh(
  pitchR: number,
  teeth: number,
  thickness: number,
  mat: THREE.Material,
  boreR = 0.1
): THREE.Mesh {
  const geo = createSpurGearGeometry(pitchR, teeth, thickness, boreR);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

interface WheelAssembly {
  steerPivot: THREE.Group;
  spinGroup: THREE.Group;
  padMat: THREE.MeshStandardMaterial;
  baseX: number;
  baseZ: number;
  isLeft: boolean;
}

function createWheelAssembly(
  baseX: number,
  baseZ: number,
  isLeft: boolean,
  mats: MechanicalMaterials
): WheelAssembly {
  const steerPivot = new THREE.Group();
  steerPivot.position.set(baseX, 0, baseZ);

  // Surface pad beneath tire contact patch
  const padGeo = new THREE.BoxGeometry(0.92, 0.06, 1.5);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
    metalness: 0.12,
  });
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.y = -0.74;
  padMesh.receiveShadow = true;
  steerPivot.add(padMesh);

  // Brake caliper & upright knuckle
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.28, 0.24),
    mats.anodizedAmber
  );
  caliper.position.set(isLeft ? 0.18 : -0.18, 0.12, -0.16);
  steerPivot.add(caliper);

  // Rotating wheel & tire group (-X rotation = forward travel toward -Z!)
  const spinGroup = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.36, 28);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMesh = new THREE.Mesh(tireGeo, mats.beltRubber);
  tireMesh.castShadow = true;
  spinGroup.add(tireMesh);

  const rimBarrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.38, 22);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  const rimBarrel = new THREE.Mesh(rimBarrelGeo, mats.forgedPiston);
  spinGroup.add(rimBarrel);

  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.41, 0.08, 0.38),
      mats.machinedSteel
    );
    spoke.position.set(0, Math.cos(a) * 0.19, Math.sin(a) * 0.19);
    spoke.rotation.x = a;
    spinGroup.add(spoke);
  }

  // Asymmetric amber & cyan sidewall indicators so forward wheel spin & speed differences pop clearly
  const markerA = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.11, 0.14),
    mats.anodizedBlue
  );
  markerA.position.set(0, 0.56, 0);
  const markerB = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.11, 0.14),
    mats.anodizedAmber
  );
  markerB.position.set(0, -0.56, 0);
  spinGroup.add(markerA, markerB);

  steerPivot.add(spinGroup);
  return { steerPivot, spinGroup, padMat, baseX, baseZ, isLeft };
}

interface CutawayDiffAssembly {
  root: THREE.Group;
  carrier: THREE.Group;
  spiderTop: THREE.Mesh;
  spiderBot: THREE.Mesh;
  lsdClutchGroup: THREE.Group;
  lockCollar: THREE.Mesh;
  tvPackL: THREE.Mesh;
  tvPackR: THREE.Mesh;
  dome: THREE.Mesh;
  pinion: THREE.Mesh | null;
}

function createCutawayDiffAssembly(
  zPos: number,
  mats: MechanicalMaterials,
  hasPinion: boolean,
  ringMat: THREE.Material
): CutawayDiffAssembly {
  const root = new THREE.Group();
  root.position.set(0, 0, zPos);

  const domeGeo = new THREE.SphereGeometry(0.66, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const dome = new THREE.Mesh(domeGeo, mats.cutawayGlass);
  dome.renderOrder = 2;
  root.add(dome);

  const carrier = new THREE.Group();
  const ringGear = makeGearMesh(0.48, 22, 0.12, ringMat, 0.18);
  ringGear.rotation.y = Math.PI / 2;
  ringGear.position.x = -0.24;
  carrier.add(ringGear);

  const flangeR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.06, 18),
    mats.castAluminum
  );
  flangeR.rotation.z = Math.PI / 2;
  flangeR.position.x = 0.24;
  const crossPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.52, 12),
    mats.machinedSteel
  );
  carrier.add(flangeR, crossPin);

  const spiderTop = makeGearMesh(0.15, 10, 0.08, mats.anodizedBlue, 0.04);
  spiderTop.rotation.x = Math.PI / 2;
  spiderTop.position.set(0.02, 0.16, 0);

  const spiderBot = makeGearMesh(0.15, 10, 0.08, mats.anodizedBlue, 0.04);
  spiderBot.rotation.x = Math.PI / 2;
  spiderBot.position.set(0.02, -0.16, 0);
  carrier.add(spiderTop, spiderBot);

  // LSD Multi-Plate Bronze Clutch Packs (visible in LSD mode)
  const lsdClutchGroup = new THREE.Group();
  for (const xOff of [-0.34, -0.29, 0.29, 0.34]) {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.025, 20),
      mats.bronzeSynchro
    );
    plate.rotation.z = Math.PI / 2;
    plate.position.x = xOff;
    lsdClutchGroup.add(plate);
  }
  carrier.add(lsdClutchGroup);

  // Mechanical Spool Lock Dog Collar (slides cleanly across splines in Locked mode)
  const lockCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.42, 16),
    mats.titaniumExhaust
  );
  lockCollar.rotation.z = Math.PI / 2;
  carrier.add(lockCollar);

  // Active Torque Vectoring Outer Overdrive Clutch Packs
  const tvGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 20);
  tvGeo.rotateZ(Math.PI / 2);
  const tvPackL = new THREE.Mesh(tvGeo, mats.anodizedBlue);
  tvPackL.position.x = -0.48;
  const tvPackR = new THREE.Mesh(tvGeo, mats.anodizedAmber);
  tvPackR.position.x = 0.48;
  root.add(tvPackL, tvPackR);

  root.add(carrier);

  let pinion: THREE.Mesh | null = null;
  if (hasPinion) {
    pinion = makeGearMesh(0.2, 12, 0.14, mats.anodizedAmber, 0.08);
    pinion.position.set(-0.24, 0, -0.58);
    root.add(pinion);
  }

  return {
    root,
    carrier,
    spiderTop,
    spiderBot,
    lsdClutchGroup,
    lockCollar,
    tvPackL,
    tvPackR,
    dome,
    pinion,
  };
}

function updateDiffModeHardware(
  diff: CutawayDiffAssembly,
  diffType: DiffType,
  carrierAngle: number,
  spiderAngle: number,
  torqueL: number,
  torqueR: number
) {
  diff.carrier.rotation.x = -carrierAngle;
  diff.spiderTop.rotation.y = spiderAngle;
  diff.spiderBot.rotation.y = -spiderAngle;

  diff.lsdClutchGroup.visible = diffType === 'lsd';
  diff.lockCollar.visible = diffType === 'locked';
  diff.lockCollar.position.x = diffType === 'locked' ? 0 : 0.32;

  diff.tvPackL.visible = diffType === 'torque_vectoring';
  diff.tvPackR.visible = diffType === 'torque_vectoring';
  if (diffType === 'torque_vectoring') {
    const lScale = 0.88 + (torqueL / 60) * 0.24;
    const rScale = 0.88 + (torqueR / 60) * 0.24;
    diff.tvPackL.scale.set(1, lScale, lScale);
    diff.tvPackR.scale.set(1, rScale, rScale);
  }
}

function applySurfaceColor(mat: THREE.MeshStandardMaterial, s: SurfaceType, slip: number, bind: number) {
  if (bind > 0.32) {
    mat.color.setHex(0x881337);
    mat.emissive.setHex(0xf43f5e);
    mat.emissiveIntensity = 0.28;
    mat.roughness = 0.72;
    return;
  }
  mat.emissive.setHex(slip > 0.35 ? 0x38bdf8 : 0x000000);
  mat.emissiveIntensity = slip > 0.35 ? 0.22 : 0;
  if (s === 'ice') {
    mat.color.setHex(0xbae6fd);
    mat.roughness = 0.14;
  } else if (s === 'wet') {
    mat.color.setHex(0x0c4a6e);
    mat.roughness = 0.24;
  } else {
    mat.color.setHex(0x1e293b);
    mat.roughness = 0.84;
  }
}

export function buildDrivetrain3DRig(id: DrivetrainId): Drivetrain3DRig {
  const mats = createMechanicalMaterials();
  const spec = getDrivetrainSpec(id);
  const group = new THREE.Group();

  const frontZ = -1.65;
  const rearZ = 1.65;
  const trackHalfX = 1.65;

  // Crisp Front Direction Arrow on Floor Frame (-Z = Forward)
  const noseChevron = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.45, 4),
    mats.anodizedAmber
  );
  noseChevron.rotation.x = -Math.PI / 2;
  noseChevron.rotation.y = Math.PI / 4;
  noseChevron.position.set(0, -0.66, -2.55);
  group.add(noseChevron);

  // Moving road speed markers sliding backward (+Z) beneath the chassis to show forward travel
  const ROAD_SLATS = 8;
  const slatGeo = new THREE.BoxGeometry(0.18, 0.02, 0.42);
  const roadSlats: THREE.Mesh[] = [];
  for (let i = 0; i < ROAD_SLATS; i++) {
    const slat = new THREE.Mesh(slatGeo, mats.machinedSteel);
    slat.position.set(0, -0.76, -2.2 + i * 0.65);
    group.add(slat);
    roadSlats.push(slat);
  }

  // Distinct Chassis Framing per Layout
  if (id === 'part_time_4wd') {
    // Rugged heavy ladder frame rails + 3 crossmembers
    for (const rx of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 3.9), mats.darkBlock);
      rail.position.set(rx, 0.24, 0);
      group.add(rail);
    }
    for (const cz of [-1.1, 0.0, 1.1]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.12), mats.darkBlock);
      cross.position.set(0, 0.22, cz);
      group.add(cross);
    }
  } else if (id === 'ev_dual_awd') {
    // Full Skateboard Underbody HV Battery Pack
    const batteryPack = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.22, 2.25),
      mats.darkBlock
    );
    batteryPack.position.set(0, -0.14, 0);
    const batteryRim = new THREE.Mesh(
      new THREE.BoxGeometry(1.82, 0.08, 2.3),
      mats.anodizedBlue
    );
    batteryRim.position.set(0, -0.02, 0);
    group.add(batteryPack, batteryRim);
  } else {
    const railGeo = new THREE.BoxGeometry(0.07, 0.07, 3.6);
    const leftRail = new THREE.Mesh(railGeo, mats.darkBlock);
    leftRail.position.set(-0.78, 0.22, 0);
    const rightRail = new THREE.Mesh(railGeo, mats.darkBlock);
    rightRail.position.set(0.78, 0.22, 0);
    group.add(leftRail, rightRail);
  }

  // 4 Articulating Wheels
  const fl = createWheelAssembly(-trackHalfX, frontZ, true, mats);
  const fr = createWheelAssembly(trackHalfX, frontZ, false, mats);
  const rl = createWheelAssembly(-trackHalfX, rearZ, true, mats);
  const rr = createWheelAssembly(trackHalfX, rearZ, false, mats);
  group.add(fl.steerPivot, fr.steerPivot, rl.steerPivot, rr.steerPivot);

  // Axle Half-Shafts or Pure Steering Rack / Rear Torsion Beam
  const makeHalfShaft = (xCenter: number, zPos: number, mat: THREE.Material) => {
    const shaft = new THREE.Group();
    shaft.position.set(xCenter, 0, zPos);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.32, 12), mat);
    bar.rotation.z = Math.PI / 2;
    const cvBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 14), mats.beltRubber);
    cvBoot.rotation.z = Math.PI / 2;
    cvBoot.position.x = xCenter < 0 ? -0.45 : 0.45;
    shaft.add(bar, cvBoot);
    group.add(shaft);
    return shaft;
  };

  const shaftFL = spec.hasFrontDrive ? makeHalfShaft(-0.82, frontZ, mats.machinedSteel) : null;
  const shaftFR = spec.hasFrontDrive ? makeHalfShaft(0.82, frontZ, mats.machinedSteel) : null;
  if (!spec.hasFrontDrive) {
    // Pure Front Steering Rack + Tie Rods (visually distinct on RWD!)
    const steerRack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 2.95, 12),
      mats.machinedSteel
    );
    steerRack.rotation.z = Math.PI / 2;
    steerRack.position.set(0, -0.04, frontZ);
    const rackHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.14, 0.14),
      mats.anodizedBlue
    );
    rackHousing.position.set(0, -0.04, frontZ);
    group.add(steerRack, rackHousing);
  }

  const shaftRL = spec.hasRearDrive ? makeHalfShaft(-0.82, rearZ, mats.machinedSteel) : null;
  const shaftRR = spec.hasRearDrive ? makeHalfShaft(0.82, rearZ, mats.machinedSteel) : null;
  if (!spec.hasRearDrive) {
    // FWD Rear Torsion Beam Axle (empty trailing hubs, zero differential!)
    const torsionBeam = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.09, 0.12),
      mats.darkBlock
    );
    torsionBeam.position.set(0, 0, rearZ);
    group.add(torsionBeam);
  }

  // Cutaway Differentials
  const frontDiff = spec.hasFrontDrive
    ? createCutawayDiffAssembly(frontZ, mats, id === 'awd' || id === 'part_time_4wd', mats.anodizedBlue)
    : null;
  if (frontDiff) group.add(frontDiff.root);

  const rearDiff = spec.hasRearDrive
    ? createCutawayDiffAssembly(rearZ, mats, id !== 'ev_dual_awd', mats.anodizedAmber)
    : null;
  if (rearDiff) group.add(rearDiff.root);

  // Layout-Specific Power Unit Hardware
  const powerUnit = new THREE.Group();
  if (id === 'fwd') {
    // Transverse sideways inline-4 block + transaxle case mounted across the front bay
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.54), mats.castAluminum);
    const transaxle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 18), mats.darkBlock);
    transaxle.rotation.z = Math.PI / 2;
    transaxle.position.set(0.45, -0.1, 0.25);
    powerUnit.add(block, transaxle);
    powerUnit.position.set(-0.1, 0.2, frontZ - 0.52);
  } else if (id === 'ev_dual_awd') {
    // Twin copper-wound electric motors (front + rear e-axles) + HV cable conduits
    const frontMotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.78, 22),
      mats.copperWinding
    );
    frontMotor.rotation.z = Math.PI / 2;
    powerUnit.add(frontMotor);
    powerUnit.position.set(0, 0.16, frontZ - 0.35);

    const hvCableL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 10), mats.anodizedAmber);
    hvCableL.rotation.x = Math.PI / 2;
    hvCableL.position.set(-0.24, 0.08, 0);
    const hvCableR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 10), mats.anodizedAmber);
    hvCableR.rotation.x = Math.PI / 2;
    hvCableR.position.set(0.24, 0.08, 0);
    group.add(hvCableL, hvCableR);
  } else {
    // Longitudinal engine block + angled cylinder heads + bellhousing
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.92), mats.darkBlock);
    const bankL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.84), mats.castAluminum);
    bankL.position.set(-0.26, 0.32, 0);
    bankL.rotation.z = 0.38;
    const bankR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.84), mats.castAluminum);
    bankR.position.set(0.26, 0.32, 0);
    bankR.rotation.z = -0.38;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.42, 18), mats.castAluminum);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, -0.05, 0.62);
    powerUnit.add(block, bankL, bankR, bell);
    powerUnit.position.set(0, 0.26, frontZ - 0.38);
  }
  group.add(powerUnit);

  // Longitudinal Propshafts (Rear main + Front forward shaft on AWD/4WD)
  let rearPropshaft: THREE.Group | null = null;
  let frontPropshaft: THREE.Group | null = null;
  if (id === 'rwd' || id === 'awd' || id === 'part_time_4wd') {
    rearPropshaft = new THREE.Group();
    const pBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 16), mats.anodizedAmber);
    pBar.rotation.x = Math.PI / 2;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.21, 2.0), mats.machinedSteel);
    rearPropshaft.add(pBar, stripe);
    rearPropshaft.position.set(0, 0, 0.42);
    group.add(rearPropshaft);

    if (id === 'awd' || id === 'part_time_4wd') {
      frontPropshaft = new THREE.Group();
      const fBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.3, 14), mats.anodizedBlue);
      fBar.rotation.x = Math.PI / 2;
      const fStripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 1.15), mats.machinedSteel);
      frontPropshaft.add(fBar, fStripe);
      frontPropshaft.position.set(-0.22, -0.05, -0.82);
      group.add(frontPropshaft);
    }
  }

  // Center Differential (AWD) or 2H/4H/4L Transfer Case (4WD)
  let centerCarrier: THREE.Group | null = null;
  let tCaseCollar: THREE.Mesh | null = null;
  let tCaseGroup: THREE.Group | null = null;

  if (id === 'awd') {
    centerCarrier = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.56, 20, 1, true), mats.cutawayGlass);
    housing.rotation.x = Math.PI / 2;
    const sunGear = makeGearMesh(0.24, 14, 0.22, mats.anodizedAmber, 0.08);
    centerCarrier.add(housing, sunGear);
    centerCarrier.position.set(0, 0, -0.1);
    group.add(centerCarrier);
  } else if (id === 'part_time_4wd') {
    tCaseGroup = new THREE.Group();
    const caseBox = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.56, 0.72), mats.castAluminum);
    const chainSprocket = makeGearMesh(0.26, 16, 0.14, mats.bronzeSynchro, 0.08);
    chainSprocket.position.set(-0.22, -0.05, 0);
    tCaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 16), mats.anodizedAmber);
    tCaseCollar.rotation.x = Math.PI / 2;
    tCaseCollar.position.set(-0.22, -0.05, 0.16);
    tCaseGroup.add(caseBox, chainSprocket, tCaseCollar);
    tCaseGroup.position.set(-0.08, 0, -0.1);
    group.add(tCaseGroup);
  }

  let rearEvMotor: THREE.Mesh | null = null;
  if (id === 'ev_dual_awd') {
    rearEvMotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.78, 22),
      mats.copperWinding
    );
    rearEvMotor.rotation.z = Math.PI / 2;
    rearEvMotor.position.set(0, 0.16, rearZ - 0.35);
    group.add(rearEvMotor);
  }

  const update = (state: DrivetrainSimState, explodeFactor: number, showCutaway: boolean) => {
    const steerRad = -(state.steeringDeg * Math.PI) / 180;
    fl.steerPivot.rotation.y = steerRad;
    fr.steerPivot.rotation.y = steerRad;

    // Negative X rotation moves wheel top toward -Z (FORWARD!)
    fl.spinGroup.rotation.x = -state.angleFL;
    fr.spinGroup.rotation.x = -state.angleFR;
    rl.spinGroup.rotation.x = -state.angleRL;
    rr.spinGroup.rotation.x = -state.angleRR;

    // Scroll ground centerline slats backward (+Z) proportional to true road progress
    const slatSpan = 5.2;
    const zShift = (state.roadTravelDist * 0.22) % slatSpan;
    for (let i = 0; i < roadSlats.length; i++) {
      let z = -2.4 + ((i * (slatSpan / ROAD_SLATS) + zShift) % slatSpan);
      if (z < -2.4) z += slatSpan;
      roadSlats[i].position.z = z;
    }

    applySurfaceColor(fl.padMat, state.surfaceFL, state.slipFL, state.bindIntensity);
    applySurfaceColor(fr.padMat, state.surfaceFR, state.slipFR, state.bindIntensity);
    applySurfaceColor(rl.padMat, state.surfaceRL, state.slipRL, state.bindIntensity);
    applySurfaceColor(rr.padMat, state.surfaceRR, state.slipRR, state.bindIntensity);

    const wheelExplode = explodeFactor * 0.68;
    fl.steerPivot.position.x = fl.baseX - wheelExplode;
    fr.steerPivot.position.x = fr.baseX + wheelExplode;
    rl.steerPivot.position.x = rl.baseX - wheelExplode;
    rr.steerPivot.position.x = rr.baseX + wheelExplode;

    if (shaftFL) shaftFL.rotation.x = -state.angleFL;
    if (shaftFR) shaftFR.rotation.x = -state.angleFR;
    if (shaftRL) shaftRL.rotation.x = -state.angleRL;
    if (shaftRR) shaftRR.rotation.x = -state.angleRR;

    if (rearPropshaft) {
      rearPropshaft.rotation.z = state.propshaftAngleRad;
      rearPropshaft.position.y = explodeFactor * 0.45;
    }
    if (frontPropshaft) {
      frontPropshaft.rotation.z = state.frontAxleShare > 0.5 ? state.propshaftAngleRad : 0;
      frontPropshaft.position.y = -0.05 + explodeFactor * 0.45;
    }

    if (centerCarrier) {
      centerCarrier.rotation.z = state.propshaftAngleRad * 0.4;
      centerCarrier.position.y = explodeFactor * 0.65;
    }
    if (tCaseGroup && tCaseCollar) {
      tCaseGroup.position.y = explodeFactor * 0.65;
      tCaseCollar.position.z =
        state.transferMode === '2H' ? 0.24 : state.transferMode === '4H' ? 0.0 : -0.22;
    }

    powerUnit.position.y = (id === 'fwd' ? 0.2 : id === 'ev_dual_awd' ? 0.16 : 0.26) + explodeFactor * 0.72;

    if (frontDiff) {
      frontDiff.dome.visible = showCutaway;
      frontDiff.dome.position.y = explodeFactor * 0.75;
      updateDiffModeHardware(
        frontDiff,
        state.diffType,
        (state.angleFL + state.angleFR) * 0.5,
        state.frontSpiderAngleRad,
        state.torqueFL,
        state.torqueFR
      );
      if (frontDiff.pinion) frontDiff.pinion.rotation.z = state.propshaftAngleRad;
    }

    if (rearDiff) {
      rearDiff.dome.visible = showCutaway;
      rearDiff.dome.position.y = explodeFactor * 0.75;
      updateDiffModeHardware(
        rearDiff,
        state.diffType,
        (state.angleRL + state.angleRR) * 0.5,
        state.rearSpiderAngleRad,
        state.torqueRL,
        state.torqueRR
      );
      if (rearDiff.pinion) rearDiff.pinion.rotation.z = state.propshaftAngleRad;
    }

    if (rearEvMotor) {
      rearEvMotor.position.y = 0.16 + explodeFactor * 0.58;
      mats.copperWinding.emissive.setHex(state.evRegen ? 0x10b981 : 0x0ea5e9);
      mats.copperWinding.emissiveIntensity = state.inputRpm > 40 ? 0.38 : 0.12;
    }
  };

  const dispose = () => {
    disposeObjectTree(group);
    mats.dispose();
  };

  return {
    group,
    recommendedFloorY: -0.79,
    update,
    dispose,
  };
}
