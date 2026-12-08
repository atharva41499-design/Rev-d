import * as THREE from 'three';
import { TransmissionId } from '../transmissions/catalog';
import { TransmissionSimState } from '../transmissions/kinematics';
import { createMechanicalMaterials, MechanicalMaterials } from './materials';
import { createInternalRingGearGeometry, createSpurGearGeometry } from './proceduralParts';
import { disposeObjectTree } from './studio';

export interface Transmission3DRig {
  group: THREE.Group;
  recommendedFloorY: number;
  update: (state: TransmissionSimState, explodeFactor: number, showCutaway: boolean) => void;
  dispose: () => void;
}

function makeGearMesh(
  pitchR: number,
  teeth: number,
  thickness: number,
  mat: THREE.Material,
  boreR = 0.14
): THREE.Mesh {
  const m = new THREE.Mesh(createSpurGearGeometry(pitchR, teeth, thickness, boreR), mat);
  m.rotation.y = Math.PI / 2;
  m.castShadow = true;
  return m;
}

export function buildTransmission3DRig(id: TransmissionId): Transmission3DRig {
  const mats: MechanicalMaterials = createMechanicalMaterials();
  const group = new THREE.Group();
  let recommendedFloorY = -1.7;

  // Common outer cutaway bellhousing/casing shell
  const casingGroup = new THREE.Group();
  const casingGeo = new THREE.CylinderGeometry(1.55, 1.48, 4.3, 28, 1, true, 0, Math.PI * 1.45);
  casingGeo.rotateZ(Math.PI / 2);
  const casingMesh = new THREE.Mesh(casingGeo, mats.cutawayGlass);
  casingMesh.renderOrder = 2;
  casingGroup.add(casingMesh);
  group.add(casingGroup);

  let updateCore: (s: TransmissionSimState, explodeFactor: number) => void = () => {};

  if (id === 'manual' || id === 'amt') {
    const isAmt = id === 'amt';

    // Input shaft + Flywheel + Sliding Clutch Disc
    const inputShaft = new THREE.Group();
    const inBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 2.0, 16),
      mats.anodizedBlue
    );
    inBar.rotation.z = Math.PI / 2;
    inBar.position.x = -1.35;
    const flywheel = makeGearMesh(0.88, 36, 0.14, mats.darkBlock, 0.12);
    flywheel.position.x = -2.2;
    const inputHeadGear = makeGearMesh(0.46, 18, 0.22, mats.anodizedBlue, 0.11);
    inputHeadGear.position.x = -0.55;
    inputShaft.add(inBar, flywheel, inputHeadGear);
    group.add(inputShaft);

    const clutchDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.1, 24),
      mats.bronzeSynchro
    );
    clutchDisc.rotation.z = Math.PI / 2;
    clutchDisc.position.x = -2.02;
    group.add(clutchDisc);

    // Lower Countershaft (Layshaft)
    const counterShaft = new THREE.Group();
    counterShaft.position.y = -0.92;
    const layBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 3.0, 16),
      mats.machinedSteel
    );
    layBar.rotation.z = Math.PI / 2;
    layBar.position.x = 0.2;
    counterShaft.add(layBar);

    const laySpecs = [
      { x: -0.55, r: 0.46, teeth: 18 },
      { x: -0.05, r: 0.26, teeth: 12 },
      { x: 0.4, r: 0.36, teeth: 16 },
      { x: 0.85, r: 0.46, teeth: 20 },
      { x: 1.35, r: 0.28, teeth: 12 },
    ];
    laySpecs.forEach((gs) => {
      const gm = makeGearMesh(gs.r, gs.teeth, 0.2, mats.machinedSteel, 0.1);
      gm.position.x = gs.x;
      counterShaft.add(gm);
    });
    group.add(counterShaft);

    // Upper Output Shaft + Free-spinning / Synchronized Output Gears
    const outputShaft = new THREE.Group();
    const outBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 2.75, 16),
      mats.anodizedAmber
    );
    outBar.rotation.z = Math.PI / 2;
    outBar.position.x = 1.05;
    outputShaft.add(outBar);

    const outSpecs = [
      { x: -0.05, r: 0.66, teeth: 28, mat: mats.forgedPiston }, // 1st
      { x: 0.4, r: 0.56, teeth: 24, mat: mats.forgedPiston }, // 2nd
      { x: 0.85, r: 0.46, teeth: 20, mat: mats.forgedPiston }, // 3rd
      { x: 1.35, r: 0.62, teeth: 26, mat: mats.titaniumExhaust }, // Reverse
    ];
    const outGears = outSpecs.map((gs) => {
      const gm = makeGearMesh(gs.r, gs.teeth, 0.2, gs.mat, 0.12);
      gm.position.x = gs.x;
      outputShaft.add(gm);
      return gm;
    });
    group.add(outputShaft);

    // Sliding Brass Synchronizer Collars
    const makeSyncCollar = (x: number) => {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.18, 18),
        mats.bronzeSynchro
      );
      collar.rotation.z = Math.PI / 2;
      collar.position.x = x;
      group.add(collar);
      return collar;
    };
    const sync12 = makeSyncCollar(0.18);
    const sync34 = makeSyncCollar(-0.3);
    const syncRev = makeSyncCollar(1.12);

    // AMT Robotic Shift Actuator Arm
    const actuatorArm = isAmt
      ? new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.22), mats.anodizedAmber)
      : null;
    if (actuatorArm) {
      actuatorArm.position.set(0.18, 0.9, 0.35);
      group.add(actuatorArm);
    }

    recommendedFloorY = -1.75;

    updateCore = (s, explodeFactor) => {
      inputShaft.rotation.x = -s.inputAngleRad;
      counterShaft.rotation.x = -s.counterAngleRad;
      outputShaft.rotation.x = -s.outputAngleRad;

      const engaged = isAmt ? s.amtClutchClamp : s.manualClutchEngaged ? 1 : 0;
      clutchDisc.position.x = -2.04 + (1 - engaged) * 0.28 - explodeFactor * 0.65;
      flywheel.position.x = -2.2 - explodeFactor * 0.8;

      counterShaft.position.y = -0.92 - explodeFactor * 0.45;

      // Sync collar axial slide
      if (isAmt) {
        const g = s.amtGear;
        sync12.position.x = 0.18 + (g === '1' ? -0.18 : g === '2' ? 0.18 : 0);
        sync34.position.x = -0.3 + (g === '3' ? 0.18 : g === '4' || g === '5' ? -0.18 : 0);
        syncRev.position.x = 1.12 + (g === 'R' ? 0.18 : 0);
        if (actuatorArm) {
          actuatorArm.position.x = sync12.position.x;
          actuatorArm.position.y = 0.9 + (s.amtPhase === 'shifting' ? -0.25 : 0) + explodeFactor * 0.55;
        }
      } else {
        sync12.position.x = 0.18 + s.manualSync12 * 0.18;
        sync34.position.x = -0.3 - s.manualSync34 * 0.18;
        syncRev.position.x = 1.12 + s.manualSyncRev * 0.18;
      }

      // Subtle idle rotation difference on free gears
      outGears.forEach((gm, idx) => {
        gm.rotation.z = s.counterAngleRad * (0.4 + idx * 0.08);
      });
    };
  } else if (id === 'automatic') {
    // Fluid Torque Converter Bell + Epicyclic Planetary Gearset (Sun, 3 Planets on Carrier, Ring)
    const impeller = makeGearMesh(0.92, 24, 0.36, mats.anodizedBlue, 0.16);
    impeller.position.x = -1.35;
    const turbine = makeGearMesh(0.84, 24, 0.28, mats.bronzeSynchro, 0.16);
    turbine.position.x = -0.92;
    group.add(impeller, turbine);

    const sunGroup = new THREE.Group();
    sunGroup.position.x = 0.35;
    const sunGear = makeGearMesh(0.42, 16, 0.42, mats.anodizedAmber, 0.14);
    const sunShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 2.2, 16),
      mats.anodizedAmber
    );
    sunShaft.rotation.z = Math.PI / 2;
    sunShaft.position.x = -0.65;
    sunGroup.add(sunGear, sunShaft);
    group.add(sunGroup);

    const carrierGroup = new THREE.Group();
    carrierGroup.position.x = 0.35;
    const carrierPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24),
      mats.machinedSteel
    );
    carrierPlate.rotation.z = Math.PI / 2;
    carrierPlate.position.x = 0.28;
    const outShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.4, 16),
      mats.machinedSteel
    );
    outShaft.rotation.z = Math.PI / 2;
    outShaft.position.x = 0.95;
    carrierGroup.add(carrierPlate, outShaft);

    const orbitR = 0.84;
    const planetMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const planet = makeGearMesh(0.42, 16, 0.38, mats.forgedPiston, 0.1);
      planet.position.set(0, Math.cos(a) * orbitR, Math.sin(a) * orbitR);
      carrierGroup.add(planet);
      planetMeshes.push(planet);
    }
    group.add(carrierGroup);

    const ringGroup = new THREE.Group();
    ringGroup.position.x = 0.35;
    const ringGeo = createInternalRingGearGeometry(1.52, 1.26, 48, 0.44);
    const ringMesh = new THREE.Mesh(ringGeo, mats.castAluminum);
    ringMesh.rotation.y = Math.PI / 2;
    ringGroup.add(ringMesh);
    group.add(ringGroup);

    recommendedFloorY = -1.85;

    updateCore = (s, explodeFactor) => {
      impeller.rotation.x = -s.inputAngleRad;
      turbine.rotation.x = -s.autoSunAngleRad;
      impeller.position.x = -1.35 - explodeFactor * 0.75;
      turbine.position.x = -0.92 - explodeFactor * 0.35;

      sunGroup.rotation.x = -s.autoSunAngleRad;
      carrierGroup.rotation.x = -s.autoCarrierAngleRad;
      ringGroup.rotation.x = -s.autoRingAngleRad;
      ringGroup.position.x = 0.35 + explodeFactor * 0.6;

      planetMeshes.forEach((pm) => {
        pm.rotation.x = s.autoPlanetSpinRad;
      });
    };
  } else if (id === 'dct') {
    // Dual Concentric Clutches (A = Odd, B = Even) + Odd/Even Countershafts
    const clutchAGroup = new THREE.Group();
    clutchAGroup.position.x = -1.45;
    const packA = makeGearMesh(0.76, 28, 0.22, mats.anodizedAmber, 0.14);
    const innerShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 3.3, 16),
      mats.anodizedAmber
    );
    innerShaft.rotation.z = Math.PI / 2;
    innerShaft.position.x = 1.4;
    const oddG1 = makeGearMesh(0.32, 14, 0.18, mats.anodizedAmber, 0.1);
    oddG1.position.x = 0.9;
    const oddG3 = makeGearMesh(0.46, 20, 0.18, mats.anodizedAmber, 0.1);
    oddG3.position.x = 1.75;
    const oddG5 = makeGearMesh(0.56, 24, 0.18, mats.anodizedAmber, 0.1);
    oddG5.position.x = 2.55;
    clutchAGroup.add(packA, innerShaft, oddG1, oddG3, oddG5);
    group.add(clutchAGroup);

    const clutchBGroup = new THREE.Group();
    clutchBGroup.position.x = -1.12;
    const packB = makeGearMesh(0.66, 24, 0.2, mats.anodizedBlue, 0.18);
    const outerSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 1.5, 16),
      mats.anodizedBlue
    );
    outerSleeve.rotation.z = Math.PI / 2;
    outerSleeve.position.x = 0.7;
    const evenG2 = makeGearMesh(0.38, 16, 0.18, mats.anodizedBlue, 0.16);
    evenG2.position.x = 0.48;
    const evenG4 = makeGearMesh(0.5, 22, 0.18, mats.anodizedBlue, 0.16);
    evenG4.position.x = 1.05;
    clutchBGroup.add(packB, outerSleeve, evenG2, evenG4);
    group.add(clutchBGroup);

    const outputCounter = new THREE.Group();
    outputCounter.position.y = -0.92;
    const outBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 3.0, 16),
      mats.machinedSteel
    );
    outBar.rotation.z = Math.PI / 2;
    outBar.position.x = 0.35;
    const c1 = makeGearMesh(0.58, 24, 0.18, mats.forgedPiston, 0.12);
    c1.position.x = -0.55;
    const c2 = makeGearMesh(0.46, 20, 0.18, mats.forgedPiston, 0.12);
    c2.position.x = 0.25;
    const c3 = makeGearMesh(0.36, 16, 0.18, mats.forgedPiston, 0.12);
    c3.position.x = 1.1;
    outputCounter.add(outBar, c1, c2, c3);
    group.add(outputCounter);

    recommendedFloorY = -1.75;

    updateCore = (s, explodeFactor) => {
      clutchAGroup.rotation.x = -s.inputAngleRad;
      clutchBGroup.rotation.x = -s.inputAngleRad * 0.92;
      outputCounter.rotation.x = -s.outputAngleRad;

      clutchAGroup.position.x = -1.45 - explodeFactor * 0.55;
      outputCounter.position.y = -0.92 - explodeFactor * 0.48;

      packA.scale.setScalar(0.92 + s.dctClutchA * 0.12);
      packB.scale.setScalar(0.92 + s.dctClutchB * 0.12);
    };
  } else if (id === 'cvt') {
    // Primary & Secondary Sliding V-Cone Variator Sheaves + Steel Push-Belt Blocks
    const makePulleyAssembly = (xPos: number, mat: THREE.Material) => {
      const pg = new THREE.Group();
      pg.position.x = xPos;
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 1.5, 16),
        mats.machinedSteel
      );
      shaft.rotation.x = Math.PI / 2;

      const coneGeo = new THREE.ConeGeometry(0.96, 0.38, 28);
      coneGeo.rotateX(Math.PI / 2);
      const fixedSheave = new THREE.Mesh(coneGeo, mat);
      fixedSheave.position.z = -0.26;
      fixedSheave.castShadow = true;

      const movableSheave = new THREE.Mesh(coneGeo, mat);
      movableSheave.rotation.y = Math.PI;
      movableSheave.position.z = 0.26;
      movableSheave.castShadow = true;

      pg.add(shaft, fixedSheave, movableSheave);
      group.add(pg);
      return { pg, movableSheave };
    };

    const primary = makePulleyAssembly(-1.15, mats.anodizedBlue);
    const secondary = makePulleyAssembly(1.15, mats.anodizedAmber);

    // Instanced Steel Push-Belt Segments gliding smoothly around both sheaves
    const BELT_SEGMENTS = 36;
    const segGeo = new THREE.BoxGeometry(0.11, 0.14, 0.26);
    const beltInst = new THREE.InstancedMesh(segGeo, mats.beltRubber, BELT_SEGMENTS);
    beltInst.frustumCulled = false;
    group.add(beltInst);

    const dummy = new THREE.Object3D();
    recommendedFloorY = -1.55;

    updateCore = (s, explodeFactor) => {
      primary.pg.rotation.z = -s.inputAngleRad;
      secondary.pg.rotation.z = -s.outputAngleRad;

      const r1 = (s.cvtPrimaryRadius / 96) * 1.45;
      const r2 = (s.cvtSecondaryRadius / 96) * 1.45;

      // Physically pinch/open the V-sheaves as belt radius grows/shrinks
      primary.movableSheave.position.z = 0.44 - r1 * 0.28 + explodeFactor * 0.45;
      secondary.movableSheave.position.z = 0.44 - r2 * 0.28 + explodeFactor * 0.45;

      const offsetT = (s.cvtBeltOffset / 24) % 1;
      for (let i = 0; i < BELT_SEGMENTS; i++) {
        const u = ((i / BELT_SEGMENTS + offsetT) % 1 + 1) % 1;
        let x = 0;
        let y = 0;
        let ang = 0;
        if (u < 0.25) {
          // Top straight run: primary -> secondary
          const t = u / 0.25;
          x = THREE.MathUtils.lerp(-1.15, 1.15, t);
          y = THREE.MathUtils.lerp(r1, r2, t);
          ang = Math.atan2(r2 - r1, 2.3);
        } else if (u < 0.5) {
          // Wrap right (secondary)
          const t = (u - 0.25) / 0.25;
          const a = Math.PI / 2 - t * Math.PI;
          x = 1.15 + Math.cos(a) * r2;
          y = Math.sin(a) * r2;
          ang = a - Math.PI / 2;
        } else if (u < 0.75) {
          // Bottom straight run: secondary -> primary
          const t = (u - 0.5) / 0.25;
          x = THREE.MathUtils.lerp(1.15, -1.15, t);
          y = THREE.MathUtils.lerp(-r2, -r1, t);
          ang = Math.PI + Math.atan2(r1 - r2, 2.3);
        } else {
          // Wrap left (primary)
          const t = (u - 0.75) / 0.25;
          const a = -Math.PI / 2 - t * Math.PI;
          x = -1.15 + Math.cos(a) * r1;
          y = Math.sin(a) * r1;
          ang = a - Math.PI / 2;
        }
        dummy.position.set(x, y, 0);
        dummy.rotation.set(0, 0, ang);
        dummy.updateMatrix();
        beltInst.setMatrixAt(i, dummy.matrix);
      }
      beltInst.instanceMatrix.needsUpdate = true;
    };
  } else {
    // EV Single-Speed 2-Stage 9.0:1 Helical Reduction Drive
    const motorGroup = new THREE.Group();
    motorGroup.position.set(-1.3, 0.55, 0);
    const statorHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.74, 1.05, 24, 1, true),
      mats.copperWinding
    );
    statorHousing.rotation.z = Math.PI / 2;
    const rotorShaft = new THREE.Group();
    const mShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 1.65, 16),
      mats.anodizedBlue
    );
    mShaft.rotation.z = Math.PI / 2;
    mShaft.position.x = 0.25;
    const motorPinion = makeGearMesh(0.28, 12, 0.24, mats.anodizedBlue, 0.1);
    motorPinion.position.x = 0.85;
    rotorShaft.add(mShaft, motorPinion);
    motorGroup.add(statorHousing, rotorShaft);
    group.add(motorGroup);

    // Stage 1 Intermediate Shaft (3.0:1)
    const interGroup = new THREE.Group();
    interGroup.position.set(-0.45, -0.35, 0);
    const interGear = makeGearMesh(0.76, 36, 0.22, mats.forgedPiston, 0.12);
    const interShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.8, 14),
      mats.machinedSteel
    );
    interShaft.rotation.z = Math.PI / 2;
    interShaft.position.x = 0.22;
    const interPinion = makeGearMesh(0.28, 12, 0.22, mats.bronzeSynchro, 0.1);
    interPinion.position.x = 0.45;
    interGroup.add(interGear, interShaft, interPinion);
    group.add(interGroup);

    // Stage 2 Differential Bull Gear (3.0:1 -> 9.0:1 total)
    const diffGroup = new THREE.Group();
    diffGroup.position.set(0.0, -1.25, 0);
    const bullGear = makeGearMesh(0.88, 36, 0.24, mats.anodizedAmber, 0.14);
    const axleShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 2.5, 16),
      mats.machinedSteel
    );
    axleShaft.rotation.z = Math.PI / 2;
    diffGroup.add(bullGear, axleShaft);
    group.add(diffGroup);

    recommendedFloorY = -2.25;

    updateCore = (s, explodeFactor) => {
      rotorShaft.rotation.x = -s.inputAngleRad;
      interGroup.rotation.x = -s.evInterAngleRad;
      diffGroup.rotation.x = -s.outputAngleRad;

      motorGroup.position.x = -1.3 - explodeFactor * 0.65;
      diffGroup.position.y = -1.25 - explodeFactor * 0.45;

      // Shift stator winding highlight color cleanly between Drive (copper) & Regen (emerald)
      mats.copperWinding.emissive.setHex(s.evRegen ? 0x10b981 : 0x0ea5e9);
      mats.copperWinding.emissiveIntensity = s.inputRpm > 50 ? 0.35 : 0.08;
    };
  }

  const update = (state: TransmissionSimState, explodeFactor: number, showCutaway: boolean) => {
    casingMesh.visible = showCutaway;
    casingMesh.position.y = explodeFactor * 0.95;
    updateCore(state, explodeFactor);
  };

  const dispose = () => {
    disposeObjectTree(group);
    mats.dispose();
  };

  return {
    group,
    recommendedFloorY,
    update,
    dispose,
  };
}
