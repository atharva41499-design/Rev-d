import * as THREE from 'three';
import { EngineId, EngineTechId, StrokePhase } from '../engines/catalog';
import {
  DEG_TO_RAD,
  getFlatFourCylinderStates,
  getFlatSixCylinderStates,
  getFourStrokePhase,
  getGasTurbineState,
  getHBlockCylinderStates,
  getInline3CylinderStates,
  getInline4CylinderStates,
  getInline5CylinderStates,
  getInline6CylinderStates,
  getOpposedPistonState,
  getRadialCylinderStates,
  getTwinRotorKinematics,
  getTwoStrokePhase,
  getV10CylinderStates,
  getV12CylinderStates,
  getV6CylinderStates,
  getV8CylinderStates,
  getVTwinCylinderStates,
  getWankelKinematics,
  getWMultiCylinderStates,
  MultiCylinderState,
  normalizeAngle,
} from '../engines/kinematics';
import {
  createChamberGlowMaterial,
  createMechanicalMaterials,
  MechanicalMaterials,
  updateChamberGlowMaterial,
} from './materials';
import {
  createEpitrochoidHousingGeometry,
  createPistonCylinderUnit,
  createSpurGearGeometry,
  createWankelRotorGeometry,
  PistonCylinderUnit,
} from './proceduralParts';
import { disposeObjectTree } from './studio';

export interface Engine3DUpdateParams {
  angleDeg: number;
  rpm: number;
  throttle: number;
  explodeFactor: number;
  showCutaway: boolean;
}

export interface Engine3DRig {
  group: THREE.Group;
  recommendedFloorY: number;
  update: (params: Engine3DUpdateParams) => void;
  dispose: () => void;
}

function getEngineStates(engineId: EngineId, angleDeg: number): MultiCylinderState[] {
  const norm = normalizeAngle(angleDeg, 720);
  switch (engineId) {
    case 'inline_3':
      return getInline3CylinderStates(norm);
    case 'inline_4':
      return getInline4CylinderStates(norm);
    case 'inline_5':
      return getInline5CylinderStates(norm);
    case 'inline_6':
      return getInline6CylinderStates(norm);
    case 'v_twin':
      return getVTwinCylinderStates(norm, 45);
    case 'flat_four':
      return getFlatFourCylinderStates(norm);
    case 'flat_six':
      return getFlatSixCylinderStates(norm);
    case 'v6':
      return getV6CylinderStates(norm);
    case 'v8':
      return getV8CylinderStates(norm);
    case 'v10':
      return getV10CylinderStates(norm);
    case 'v12':
      return getV12CylinderStates(norm);
    case 'w12':
      return getWMultiCylinderStates(norm, 12);
    case 'w16':
      return getWMultiCylinderStates(norm, 16);
    case 'h_block':
      return getHBlockCylinderStates(norm);
    default:
      return getInline4CylinderStates(norm);
  }
}

export function buildEngine3DRig(engineId: EngineId, techId: EngineTechId): Engine3DRig {
  const mats: MechanicalMaterials = createMechanicalMaterials();
  const group = new THREE.Group();
  const isDiesel = techId === 'diesel';

  const crankShaftGroup = new THREE.Group();
  group.add(crankShaftGroup);

  // Tech auxiliary spinning rotors
  let turboWheel: THREE.Group | null = null;
  let blowerRotor: THREE.Group | null = null;
  let blowerGroup: THREE.Group | null = null;
  let turboGroup: THREE.Group | null = null;
  let mguGroup: THREE.Group | null = null;
  let flywheelMesh: THREE.Mesh | null = null;

  let recommendedFloorY = -1.75;
  let updateCore: (p: Engine3DUpdateParams) => void = () => {};

  if (engineId === 'wankel' || engineId === 'twin_rotor') {
    const isTwin = engineId === 'twin_rotor';
    const R = 1.48;
    const e = 0.24;
    const depth = 0.72;

    const housingGeo = createEpitrochoidHousingGeometry(R, e, 0.28, depth);
    const rotorGeo = createWankelRotorGeometry(R * 0.97, depth * 0.88);
    const glassCoverGeo = new THREE.CylinderGeometry(R * 1.18, R * 1.18, 0.06, 36);
    glassCoverGeo.rotateX(Math.PI / 2);

    const buildRotorModule = (zPos: number) => {
      const mod = new THREE.Group();
      mod.position.z = zPos;

      const housing = new THREE.Mesh(housingGeo, mats.castAluminum);
      housing.castShadow = true;
      mod.add(housing);

      const frontPlate = new THREE.Mesh(glassCoverGeo, mats.cutawayGlass);
      frontPlate.position.z = depth * 0.56;
      frontPlate.renderOrder = 2;
      mod.add(frontPlate);

      const rearPlate = new THREE.Mesh(glassCoverGeo, mats.darkBlock);
      rearPlate.position.z = -depth * 0.54;
      mod.add(rearPlate);

      const rotorGroup = new THREE.Group();
      const rotorMesh = new THREE.Mesh(rotorGeo, mats.forgedPiston);
      rotorMesh.castShadow = true;
      const internalGear = new THREE.Mesh(
        createSpurGearGeometry(R * 0.3, 18, depth * 0.42, 0.16),
        mats.bronzeSynchro
      );
      rotorGroup.add(rotorMesh, internalGear);
      mod.add(rotorGroup);

      // 3 Dynamic chamber glow sectors placed around the rotor mid-flanks
      const chamberMats = [
        createChamberGlowMaterial(),
        createChamberGlowMaterial(),
        createChamberGlowMaterial(),
      ];
      const chamberOrbs = chamberMats.map((cm) => {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), cm);
        orb.scale.set(1.5, 0.75, 0.9);
        orb.renderOrder = 1;
        mod.add(orb);
        return orb;
      });

      // Twin spark plugs on pinched right waist
      const plug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 10), mats.machinedSteel);
      plug1.rotation.z = Math.PI / 2;
      plug1.position.set(R + 0.14, 0.25, 0);
      const plug2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 10), mats.machinedSteel);
      plug2.rotation.z = Math.PI / 2;
      plug2.position.set(R + 0.14, -0.25, 0);
      mod.add(plug1, plug2);

      return { mod, rotorGroup, frontPlate, chamberMats, chamberOrbs };
    };

    const r1 = buildRotorModule(isTwin ? 0.65 : 0);
    const r2 = isTwin ? buildRotorModule(-0.65) : null;
    group.add(r1.mod);
    if (r2) group.add(r2.mod);

    // Eccentric central shaft
    const shaftLen = isTwin ? 3.2 : 2.1;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, shaftLen, 20),
      mats.machinedSteel
    );
    shaft.rotation.x = Math.PI / 2;
    crankShaftGroup.add(shaft);

    const flywheel = new THREE.Mesh(
      createSpurGearGeometry(0.95, 36, 0.18, 0.16),
      mats.darkBlock
    );
    flywheel.position.z = -shaftLen * 0.45;
    crankShaftGroup.add(flywheel);
    flywheelMesh = flywheel;

    recommendedFloorY = -1.95;

    updateCore = (p) => {
      const shaftDeg = normalizeAngle(p.angleDeg, 1080);
      crankShaftGroup.rotation.z = -shaftDeg * DEG_TO_RAD;

      if (isTwin && r2) {
        const twin = getTwinRotorKinematics(shaftDeg, R, e);
        r1.rotorGroup.position.set(twin.rotor1.center.x, -twin.rotor1.center.y, 0);
        r1.rotorGroup.rotation.z = -twin.rotor1.rotorAngleRad;
        r1.frontPlate.visible = p.showCutaway;
        r1.frontPlate.position.z = depth * 0.56 + p.explodeFactor * 0.9;

        r2.rotorGroup.position.set(twin.rotor2.center.x, -twin.rotor2.center.y, 0);
        r2.rotorGroup.rotation.z = -twin.rotor2.rotorAngleRad;
        r2.frontPlate.visible = p.showCutaway;
        r2.frontPlate.position.z = depth * 0.56 + p.explodeFactor * 0.9;

        [
          { rig: r1, kin: twin.rotor1 },
          { rig: r2, kin: twin.rotor2 },
        ].forEach(({ rig, kin }) => {
          kin.chambers.forEach((ch, idx) => {
            const ang = (ch.midDeg * Math.PI) / 180;
            const cr = R * 0.85;
            rig.chamberOrbs[idx].position.set(
              kin.center.x + cr * Math.sin(ang),
              -(kin.center.y - cr * Math.cos(ang)),
              0
            );
            rig.chamberOrbs[idx].rotation.z = -ang;
            const spark = ch.phase === 'power' ? 0.65 : 0;
            updateChamberGlowMaterial(rig.chamberMats[idx], ch.phase, spark, false);
          });
        });
      } else {
        const kin = getWankelKinematics(shaftDeg, R, e);
        r1.rotorGroup.position.set(kin.center.x, -kin.center.y, 0);
        r1.rotorGroup.rotation.z = -kin.rotorAngleRad;
        r1.frontPlate.visible = p.showCutaway;
        r1.frontPlate.position.z = depth * 0.56 + p.explodeFactor * 0.95;

        kin.chambers.forEach((ch, idx) => {
          const ang = (ch.midDeg * Math.PI) / 180;
          const cr = R * 0.85;
          r1.chamberOrbs[idx].position.set(
            kin.center.x + cr * Math.sin(ang),
            -(kin.center.y - cr * Math.cos(ang)),
            0
          );
          r1.chamberOrbs[idx].rotation.z = -ang;
          const spark = ch.phase === 'power' ? 0.65 : 0;
          updateChamberGlowMaterial(r1.chamberMats[idx], ch.phase, spark, false);
        });
      }
    };
  } else if (engineId === 'gas_turbine') {
    const turbineRotor = new THREE.Group();
    group.add(turbineRotor);

    const centralShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 4.4, 24),
      mats.machinedSteel
    );
    centralShaft.rotation.z = Math.PI / 2;
    turbineRotor.add(centralShaft);

    const makeStageBlades = (xPos: number, bladeCount: number, rInner: number, rOuter: number, mat: THREE.Material) => {
      const st = new THREE.Group();
      st.position.x = xPos;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(rInner, rInner, 0.24, 20), mats.machinedSteel);
      hub.rotation.z = Math.PI / 2;
      st.add(hub);

      const bladeGeo = new THREE.BoxGeometry(0.18, rOuter - rInner, 0.06);
      const blades = new THREE.InstancedMesh(bladeGeo, mat, bladeCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < bladeCount; i++) {
        const a = (i / bladeCount) * Math.PI * 2;
        const midR = (rInner + rOuter) * 0.5;
        dummy.position.set(0, Math.cos(a) * midR, Math.sin(a) * midR);
        dummy.rotation.set(a, 0.42, 0);
        dummy.updateMatrix();
        blades.setMatrixAt(i, dummy.matrix);
      }
      blades.instanceMatrix.needsUpdate = true;
      blades.computeBoundingSphere();
      st.add(blades);
      return st;
    };

    // Compressor stages (Left -> -X), Annular Combustor (Center), Power Turbine (Right -> +X)
    turbineRotor.add(makeStageBlades(-1.75, 18, 0.3, 1.05, mats.anodizedBlue));
    turbineRotor.add(makeStageBlades(-1.25, 20, 0.34, 0.92, mats.machinedSteel));
    turbineRotor.add(makeStageBlades(-0.78, 22, 0.38, 0.82, mats.machinedSteel));

    turbineRotor.add(makeStageBlades(0.95, 22, 0.38, 0.88, mats.bronzeSynchro));
    turbineRotor.add(makeStageBlades(1.5, 20, 0.34, 1.02, mats.titaniumExhaust));

    // Glowing annular flame ring in combustor section
    const flameMat = createChamberGlowMaterial();
    updateChamberGlowMaterial(flameMat, 'power', 0.85, false);
    const flameTorus = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.16, 14, 32), flameMat);
    flameTorus.rotation.y = Math.PI / 2;
    flameTorus.position.x = 0.08;
    group.add(flameTorus);

    // Cutaway outer nacelle casing
    const shroudGeo = new THREE.CylinderGeometry(1.14, 1.18, 4.1, 28, 1, true, 0, Math.PI * 1.45);
    shroudGeo.rotateZ(Math.PI / 2);
    const shroudMesh = new THREE.Mesh(shroudGeo, mats.cutawayGlass);
    shroudMesh.renderOrder = 2;
    group.add(shroudMesh);

    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.08, 0.8, 24, 1, true),
      mats.titaniumExhaust
    );
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.x = 2.35;
    group.add(nozzle);

    recommendedFloorY = -1.65;

    updateCore = (p) => {
      const gt = getGasTurbineState(p.angleDeg);
      turbineRotor.rotation.x = -gt.rotorAngleDeg * DEG_TO_RAD * 2;
      shroudMesh.visible = p.showCutaway;
      shroudMesh.position.y = p.explodeFactor * 0.9;
      flameMat.emissiveIntensity = 1.4 + p.throttle * 2.2;
      flameTorus.scale.setScalar(0.92 + p.throttle * 0.16);
    };
  } else if (engineId === 'radial') {
    // 5-cylinder 72° star arrangement around a central hub
    const crankR = 0.42;
    const rodL = 1.15;
    const cylUnits: PistonCylinderUnit[] = [];

    const crankcase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.72, 24),
      mats.castAluminum
    );
    crankcase.rotation.x = Math.PI / 2;
    group.add(crankcase);

    const propHub = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.65, 20),
      mats.machinedSteel
    );
    propHub.rotation.x = Math.PI / 2;
    propHub.position.z = 0.72;
    crankShaftGroup.add(propHub);

    for (let i = 0; i < 5; i++) {
      const unit = createPistonCylinderUnit(mats, {
        crankRadius: crankR,
        rodLength: rodL,
        boreRadius: 0.34,
        pistonHeight: 0.36,
        hasValves: true,
        isDiesel,
        bankAngleZ: -(i * 72) * DEG_TO_RAD,
        zOffset: 0,
      });
      cylUnits.push(unit);
      group.add(unit.group);
    }

    recommendedFloorY = -2.35;

    updateCore = (p) => {
      const norm = normalizeAngle(p.angleDeg, 720);
      crankShaftGroup.rotation.z = -norm * DEG_TO_RAD;
      const states = getRadialCylinderStates(norm);
      states.forEach((st, idx) => {
        const sparkD = Math.abs(st.cycleDeg - 360);
        const spark = sparkD < 22 ? 1 - sparkD / 22 : 0;
        cylUnits[idx].update(st.cycleDeg, st.phase, spark, p.explodeFactor, p.showCutaway);
      });
    };
  } else if (engineId === 'opposed_piston') {
    const crankR = 0.44;
    const rodL = 1.25;
    const leftUnit = createPistonCylinderUnit(mats, {
      crankRadius: crankR,
      rodLength: rodL,
      boreRadius: 0.42,
      pistonHeight: 0.42,
      hasValves: false,
      isTwoStroke: true,
      isDiesel: true,
      bankAngleZ: -Math.PI / 2,
    });
    leftUnit.group.position.x = -2.3;

    const rightUnit = createPistonCylinderUnit(mats, {
      crankRadius: crankR,
      rodLength: rodL,
      boreRadius: 0.42,
      pistonHeight: 0.42,
      hasValves: false,
      isTwoStroke: true,
      isDiesel: true,
      bankAngleZ: Math.PI / 2,
    });
    rightUnit.group.position.x = 2.3;

    // Hide individual heads — opposed pistons share center combustion zone
    leftUnit.headAssembly.visible = false;
    rightUnit.headAssembly.visible = false;

    const sharedChamberMat = createChamberGlowMaterial();
    const sharedChamber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.55, 20),
      sharedChamberMat
    );
    sharedChamber.rotation.z = Math.PI / 2;
    sharedChamber.renderOrder = 1;

    const centerBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 3.2, 24, 1, true),
      mats.cutawayGlass
    );
    centerBarrel.rotation.z = Math.PI / 2;
    centerBarrel.renderOrder = 2;

    const centerInjector = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.52, 12),
      mats.bronzeSynchro
    );
    centerInjector.position.y = 0.56;

    group.add(leftUnit.group, rightUnit.group, sharedChamber, centerBarrel, centerInjector);
    recommendedFloorY = -1.6;

    updateCore = (p) => {
      const op = getOpposedPistonState(p.angleDeg);
      leftUnit.update(op.leftCrankDeg, op.phase, op.sparkIntensity, p.explodeFactor, false);
      rightUnit.update(op.rightCrankDeg, op.phase, op.sparkIntensity, p.explodeFactor, false);
      leftUnit.chamberMesh.visible = false;
      rightUnit.chamberMesh.visible = false;
      centerBarrel.visible = p.showCutaway;
      centerInjector.position.y = 0.56 + p.explodeFactor * 0.85;
      updateChamberGlowMaterial(sharedChamberMat, op.phase, op.sparkIntensity, true);
    };
  } else {
    // Reciprocating Piston Engines (4-stroke, 2-stroke, Inline 3-6, V-Twin, V6-V12, W12-W16, Boxer/Flat, H-Block)
    const isSingle = engineId === 'four_stroke' || engineId === 'two_stroke';
    const isTwoStroke = engineId === 'two_stroke';
    const isBoxer = engineId === 'boxer' || engineId === 'flat_four' || engineId === 'flat_six';
    const isHBlock = engineId === 'h_block';
    const isV =
      engineId === 'v_twin' ||
      engineId === 'v6' ||
      engineId === 'v8' ||
      engineId === 'v10' ||
      engineId === 'v12';
    const isW = engineId === 'w12' || engineId === 'w16';

    const crankR = isSingle ? 0.52 : 0.36;
    const rodL = isSingle ? 1.32 : 0.96;
    const boreR = isSingle ? 0.5 : isW || engineId === 'v12' || engineId === 'v10' ? 0.25 : 0.3;
    const pistonH = boreR * 1.08;

    const units: {
      unit: PistonCylinderUnit;
      specIdx: number;
      isRightBoxer?: boolean;
    }[] = [];

    if (isSingle) {
      const unit = createPistonCylinderUnit(mats, {
        crankRadius: crankR,
        rodLength: rodL,
        boreRadius: boreR,
        pistonHeight: pistonH,
        hasValves: !isTwoStroke,
        isTwoStroke,
        isDiesel,
      });
      units.push({ unit, specIdx: 0 });
      group.add(unit.group);
      recommendedFloorY = -1.35;
    } else if (engineId === 'boxer') {
      const left = createPistonCylinderUnit(mats, {
        crankRadius: crankR,
        rodLength: rodL,
        boreRadius: boreR,
        pistonHeight: pistonH,
        hasValves: true,
        isDiesel,
        bankAngleZ: Math.PI / 2,
        zOffset: 0.25,
      });
      const right = createPistonCylinderUnit(mats, {
        crankRadius: crankR,
        rodLength: rodL,
        boreRadius: boreR,
        pistonHeight: pistonH,
        hasValves: true,
        isDiesel,
        bankAngleZ: -Math.PI / 2,
        zOffset: -0.25,
      });
      units.push({ unit: left, specIdx: 0 }, { unit: right, specIdx: 1, isRightBoxer: true });
      group.add(left.group, right.group);
      recommendedFloorY = -1.3;
    } else {
      const states = getEngineStates(engineId, 0);
      const vHalfRad =
        engineId === 'v_twin'
          ? 22.5 * DEG_TO_RAD
          : engineId === 'v6' || engineId === 'v12'
            ? 30 * DEG_TO_RAD
            : 45 * DEG_TO_RAD;

      let bankPairCount = states.length;
      if (isBoxer || isV || isHBlock) {
        bankPairCount = Math.ceil(states.length / 2);
      } else if (isW) {
        bankPairCount = Math.ceil(states.length / 4);
      }
      const zPitch = boreR * 2.55;
      const zStart = -((bankPairCount - 1) * zPitch) * 0.5;

      states.forEach((st, idx) => {
        let bankAngleZ = 0;
        let zOffset = zStart + idx * zPitch;
        let yOffset = 0;

        if (isV) {
          const row = Math.floor(idx / 2);
          const isLeft = st.bank === 'left';
          bankAngleZ = isLeft ? vHalfRad : -vHalfRad;
          zOffset = zStart + row * zPitch + (isLeft ? boreR * 0.35 : -boreR * 0.35);
        } else if (isBoxer) {
          const row = Math.floor(idx / 2);
          const isLeft = st.bank === 'left';
          bankAngleZ = isLeft ? Math.PI / 2 : -Math.PI / 2;
          zOffset = zStart + row * zPitch + (isLeft ? boreR * 0.35 : -boreR * 0.35);
        } else if (isHBlock) {
          const row = Math.floor(idx / 2);
          const isLeft = st.bank === 'left';
          bankAngleZ = isLeft ? Math.PI / 2 : -Math.PI / 2;
          yOffset = row === 0 ? 0.55 : -0.55;
          zOffset = (isLeft ? 0.24 : -0.24);
        } else if (isW) {
          const row = Math.floor(idx / 4);
          const sub = idx % 4;
          const angles = [38, 13, -13, -38];
          bankAngleZ = angles[sub] * DEG_TO_RAD;
          zOffset = zStart + row * (zPitch * 1.15) + (sub % 2 === 0 ? boreR * 0.25 : -boreR * 0.25);
        }

        const unit = createPistonCylinderUnit(mats, {
          crankRadius: crankR,
          rodLength: rodL,
          boreRadius: boreR,
          pistonHeight: pistonH,
          hasValves: true,
          isDiesel,
          bankAngleZ,
          zOffset,
        });
        if (yOffset !== 0) unit.group.position.y = yOffset;
        units.push({ unit, specIdx: idx });
        group.add(unit.group);
      });

      // Continuous main crankshaft spine
      const spanZ = Math.max(1.2, bankPairCount * zPitch + 0.65);
      const spine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, spanZ, 16),
        mats.machinedSteel
      );
      spine.rotation.x = Math.PI / 2;
      crankShaftGroup.add(spine);

      const flywheel = new THREE.Mesh(
        createSpurGearGeometry(0.76, 36, 0.14, 0.14),
        mats.darkBlock
      );
      flywheel.position.z = -spanZ * 0.5 - 0.08;
      crankShaftGroup.add(flywheel);
      flywheelMesh = flywheel;

      const pulley = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.14, 24),
        mats.anodizedAmber
      );
      pulley.rotation.x = Math.PI / 2;
      pulley.position.z = spanZ * 0.5 + 0.08;
      crankShaftGroup.add(pulley);

      recommendedFloorY = isBoxer || isHBlock ? -1.4 : -1.55;
    }

    updateCore = (p) => {
      const cycleDeg = normalizeAngle(p.angleDeg, isTwoStroke ? 360 : 720);
      crankShaftGroup.rotation.z = -cycleDeg * DEG_TO_RAD;

      if (isSingle) {
        const phase: StrokePhase = isTwoStroke
          ? getTwoStrokePhase(cycleDeg)
          : getFourStrokePhase(cycleDeg);
        const sparkDist = isTwoStroke
          ? Math.min(cycleDeg, 360 - cycleDeg)
          : Math.abs(cycleDeg - 360);
        const spark = sparkDist < 22 ? 1 - sparkDist / 22 : 0;
        units[0].unit.update(cycleDeg, phase, spark, p.explodeFactor, p.showCutaway);
      } else if (engineId === 'boxer') {
        const leftPhase = getFourStrokePhase(cycleDeg);
        const rightDeg = normalizeAngle(cycleDeg + 360, 720);
        const rightPhase = getFourStrokePhase(rightDeg);
        const lSpark = Math.abs(cycleDeg - 360) < 22 ? 1 - Math.abs(cycleDeg - 360) / 22 : 0;
        const rSpark = Math.abs(rightDeg - 360) < 22 ? 1 - Math.abs(rightDeg - 360) / 22 : 0;
        units[0].unit.update(cycleDeg, leftPhase, lSpark, p.explodeFactor, p.showCutaway);
        units[1].unit.update(rightDeg, rightPhase, rSpark, p.explodeFactor, p.showCutaway);
      } else {
        const states = getEngineStates(engineId, cycleDeg);
        units.forEach(({ unit, specIdx }) => {
          const st = states[specIdx];
          if (st) {
            unit.update(st.cycleDeg, st.phase, st.sparkIntensity, p.explodeFactor, p.showCutaway);
          }
        });
      }
    };
  }

  // Forced Induction & Hybrid Hardware Overlays (Turbo / Supercharger / Hybrid MGU)
  if (techId === 'turbo' && engineId !== 'gas_turbine') {
    turboGroup = new THREE.Group();
    turboGroup.position.set(1.45, 0.85, -0.55);
    const hotSide = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.14, 12, 24), mats.titaniumExhaust);
    const coldSide = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.15, 12, 24), mats.anodizedBlue);
    coldSide.position.z = 0.34;
    const centerCartridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.36, 16),
      mats.castAluminum
    );
    centerCartridge.rotation.x = Math.PI / 2;
    centerCartridge.position.z = 0.17;
    turboWheel = new THREE.Group();
    turboWheel.position.z = 0.34;
    const imp = new THREE.Mesh(createSpurGearGeometry(0.24, 10, 0.08, 0.06), mats.machinedSteel);
    turboWheel.add(imp);
    turboGroup.add(hotSide, coldSide, centerCartridge, turboWheel);
    group.add(turboGroup);
  }

  if (techId === 'supercharger' && engineId !== 'gas_turbine') {
    blowerGroup = new THREE.Group();
    blowerGroup.position.set(0, 2.25, 0);
    const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 1.35), mats.castAluminum);
    caseBody.castShadow = true;
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.55, 14), mats.machinedSteel);
    snout.rotation.x = Math.PI / 2;
    snout.position.z = 0.85;
    blowerRotor = new THREE.Group();
    blowerRotor.position.z = 1.14;
    const scPulley = new THREE.Mesh(createSpurGearGeometry(0.22, 18, 0.1, 0.06), mats.anodizedAmber);
    blowerRotor.add(scPulley);
    blowerGroup.add(caseBody, snout, blowerRotor);
    group.add(blowerGroup);
  }

  if (techId === 'hybrid' && engineId !== 'gas_turbine') {
    mguGroup = new THREE.Group();
    mguGroup.position.z = flywheelMesh ? flywheelMesh.position.z - 0.16 : -1.15;
    const stator = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 14, 28), mats.copperWinding);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 10, 28), mats.anodizedBlue);
    mguGroup.add(stator, outerRing);
    group.add(mguGroup);
  }

  const update = (params: Engine3DUpdateParams) => {
    updateCore(params);
    if (turboWheel && turboGroup) {
      turboWheel.rotation.z -= 0.18 + params.throttle * 0.42;
      turboGroup.position.x = 1.45 + params.explodeFactor * 0.65;
    }
    if (blowerRotor && blowerGroup) {
      blowerRotor.rotation.z = -params.angleDeg * DEG_TO_RAD * 2.1;
      blowerGroup.position.y = 2.25 + params.explodeFactor * 0.9;
    }
    if (mguGroup) {
      mguGroup.position.z = (flywheelMesh ? flywheelMesh.position.z - 0.16 : -1.15) - params.explodeFactor * 0.7;
    }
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
