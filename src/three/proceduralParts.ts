import * as THREE from 'three';
import { getWankelHousingPoint, getFourStrokeValveLifts } from '../engines/kinematics';
import { MechanicalMaterials, createChamberGlowMaterial, updateChamberGlowMaterial } from './materials';
import { StrokePhase } from '../engines/catalog';

/**
 * Generates an extruded beveled spur/helical-style toothed gear geometry centered at origin on XY plane.
 */
export function createSpurGearGeometry(
  pitchRadius: number,
  teeth: number,
  thickness: number,
  boreRadius = pitchRadius * 0.28
): THREE.ExtrudeGeometry {
  const safeTeeth = Math.max(8, Math.round(teeth));
  const toothDepth = Math.min(pitchRadius * 0.16, (2 * Math.PI * pitchRadius) / (safeTeeth * 2.4));
  const outerR = pitchRadius + toothDepth * 0.55;
  const rootR = Math.max(boreRadius + 0.04, pitchRadius - toothDepth * 0.55);

  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / safeTeeth;

  for (let i = 0; i < safeTeeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.72;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  if (boreRadius > 0.02 && boreRadius < rootR - 0.02) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.025, thickness * 0.12),
    bevelSize: Math.min(0.02, toothDepth * 0.2),
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an internal-toothed outer planetary ring gear centered at origin on XY plane.
 */
export function createInternalRingGearGeometry(
  outerRadius: number,
  innerPitchRadius: number,
  teeth: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const safeTeeth = Math.max(18, Math.round(teeth));
  const toothDepth = Math.min(
    (outerRadius - innerPitchRadius) * 0.45,
    (2 * Math.PI * innerPitchRadius) / (safeTeeth * 2.4)
  );
  const tipR = innerPitchRadius - toothDepth * 0.5;
  const valleyR = innerPitchRadius + toothDepth * 0.5;

  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);

  const hole = new THREE.Path();
  const step = (Math.PI * 2) / safeTeeth;
  for (let i = 0; i < safeTeeth; i++) {
    const a0 = -i * step;
    const a1 = a0 - step * 0.2;
    const a2 = a0 - step * 0.34;
    const a3 = a0 - step * 0.56;
    const a4 = a0 - step * 0.7;

    const p0x = Math.cos(a0) * valleyR;
    const p0y = Math.sin(a0) * valleyR;
    if (i === 0) hole.moveTo(p0x, p0y);
    else hole.lineTo(p0x, p0y);

    hole.lineTo(Math.cos(a1) * valleyR, Math.sin(a1) * valleyR);
    hole.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    hole.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    hole.lineTo(Math.cos(a4) * valleyR, Math.sin(a4) * valleyR);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.025, thickness * 0.12),
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Exact mathematical Wankel epitrochoid chamber outer housing (extruded casing ring).
 */
export function createEpitrochoidHousingGeometry(
  R: number,
  e: number,
  wallThickness: number,
  depth: number
): THREE.ExtrudeGeometry {
  const steps = 96;
  const outerShape = new THREE.Shape();
  const innerHole = new THREE.Path();

  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * Math.PI * 2;
    const pt = getWankelHousingPoint(u, R + wallThickness, e);
    // Flip Y for Three.js +Y up
    if (i === 0) outerShape.moveTo(pt.x, -pt.y);
    else outerShape.lineTo(pt.x, -pt.y);
  }
  outerShape.closePath();

  for (let i = steps; i >= 0; i--) {
    const u = (i / steps) * Math.PI * 2;
    const pt = getWankelHousingPoint(u, R + 0.03, e);
    if (i === steps) innerHole.moveTo(pt.x, -pt.y);
    else innerHole.lineTo(pt.x, -pt.y);
  }
  innerHole.closePath();
  outerShape.holes.push(innerHole);

  const geo = new THREE.ExtrudeGeometry(outerShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Beveled Reuleaux triangular Wankel rotor geometry.
 */
export function createWankelRotorGeometry(R: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const apexes = [0, 1, 2].map((k) => {
    const u = (k * 2 * Math.PI) / 3;
    return new THREE.Vector2(R * Math.sin(u), R * Math.cos(u));
  });

  const segsPerEdge = 16;
  for (let edge = 0; edge < 3; edge++) {
    const a = apexes[edge];
    const b = apexes[(edge + 1) % 3];
    const mid = new THREE.Vector2((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
    const outDir = mid.clone().normalize();
    const ctrl = mid.clone().addScaledVector(outDir, R * 0.24);

    if (edge === 0) shape.moveTo(a.x, a.y);
    for (let s = 1; s <= segsPerEdge; s++) {
      const t = s / segsPerEdge;
      const omt = 1 - t;
      const x = omt * omt * a.x + 2 * omt * t * ctrl.x + t * t * b.x;
      const y = omt * omt * a.y + 2 * omt * t * ctrl.y + t * t * b.y;
      shape.lineTo(x, y);
    }
  }
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, R * 0.34, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

export interface PistonUnitOptions {
  crankRadius: number;
  rodLength: number;
  boreRadius: number;
  pistonHeight: number;
  hasValves: boolean;
  isTwoStroke?: boolean;
  isDiesel?: boolean;
  bankAngleZ?: number;
  zOffset?: number;
  cutawayFactor?: number;
}

export interface PistonCylinderUnit {
  group: THREE.Group;
  pistonGroup: THREE.Group;
  rodGroup: THREE.Group;
  crankThrowGroup: THREE.Group;
  intakeValve: THREE.Group | null;
  exhaustValve: THREE.Group | null;
  headAssembly: THREE.Group;
  glassSleeve: THREE.Mesh;
  chamberMesh: THREE.Mesh;
  chamberMat: THREE.MeshStandardMaterial;
  sparkMesh: THREE.Mesh | null;
  sparkMat: THREE.MeshStandardMaterial | null;
  crankRadius: number;
  rodLength: number;
  tdcY: number;
  update: (cycleDeg: number, phase: StrokePhase, sparkIntensity: number, explodeFactor: number, showCutaway: boolean) => void;
}

export function createPistonCylinderUnit(
  mats: MechanicalMaterials,
  opts: PistonUnitOptions
): PistonCylinderUnit {
  const {
    crankRadius,
    rodLength,
    boreRadius,
    pistonHeight,
    hasValves,
    isDiesel = false,
    bankAngleZ = 0,
    zOffset = 0,
  } = opts;

  const tdcY = crankRadius + rodLength;
  const deckY = tdcY + pistonHeight * 0.55 + 0.16;
  const sleeveBottomY = rodLength - crankRadius * 0.85;
  const sleeveHeight = deckY - sleeveBottomY;

  const group = new THREE.Group();
  group.position.set(0, 0, zOffset);
  group.rotation.z = bankAngleZ;

  // Crank throw counterweight + crankpin journal (rotates locally if needed or driven visually)
  const crankThrowGroup = new THREE.Group();
  const webGeo = new THREE.BoxGeometry(crankRadius * 0.9, crankRadius * 1.35, boreRadius * 0.24);
  const web1 = new THREE.Mesh(webGeo, mats.machinedSteel);
  web1.position.set(0, -crankRadius * 0.18, -boreRadius * 0.58);
  const web2 = new THREE.Mesh(webGeo, mats.machinedSteel);
  web2.position.set(0, -crankRadius * 0.18, boreRadius * 0.58);
  const pinGeo = new THREE.CylinderGeometry(boreRadius * 0.16, boreRadius * 0.16, boreRadius * 1.15, 14);
  pinGeo.rotateX(Math.PI / 2);
  const crankPin = new THREE.Mesh(pinGeo, mats.bronzeSynchro);
  crankPin.position.set(0, crankRadius, 0);
  crankThrowGroup.add(web1, web2, crankPin);
  group.add(crankThrowGroup);

  // Articulated H-Beam Connecting Rod (origin at crankpin center, extends to +rodLength)
  const rodGroup = new THREE.Group();
  const bigEndGeo = new THREE.CylinderGeometry(boreRadius * 0.24, boreRadius * 0.24, boreRadius * 0.34, 16);
  bigEndGeo.rotateX(Math.PI / 2);
  const bigEnd = new THREE.Mesh(bigEndGeo, mats.machinedSteel);
  const beamFlangeGeo = new THREE.BoxGeometry(boreRadius * 0.18, rodLength, boreRadius * 0.2);
  const beamFlange = new THREE.Mesh(beamFlangeGeo, mats.machinedSteel);
  beamFlange.position.set(0, rodLength * 0.5, 0);
  const beamWebGeo = new THREE.BoxGeometry(boreRadius * 0.08, rodLength * 0.72, boreRadius * 0.22);
  const beamWeb = new THREE.Mesh(beamWebGeo, mats.darkBlock);
  beamWeb.position.set(0, rodLength * 0.5, 0);
  const smallEndGeo = new THREE.CylinderGeometry(boreRadius * 0.15, boreRadius * 0.15, boreRadius * 0.32, 14);
  smallEndGeo.rotateX(Math.PI / 2);
  const smallEnd = new THREE.Mesh(smallEndGeo, mats.bronzeSynchro);
  smallEnd.position.set(0, rodLength, 0);
  rodGroup.add(bigEnd, beamFlange, beamWeb, smallEnd);
  group.add(rodGroup);

  // Forged Piston + Dual Compression Rings + Oil Ring + Wrist Pin
  const pistonGroup = new THREE.Group();
  const crownGeo = new THREE.CylinderGeometry(boreRadius * 0.94, boreRadius * 0.92, pistonHeight, 24);
  const crown = new THREE.Mesh(crownGeo, mats.forgedPiston);
  crown.castShadow = true;
  const ringGeo = new THREE.TorusGeometry(boreRadius * 0.945, boreRadius * 0.03, 8, 24);
  ringGeo.rotateX(Math.PI / 2);
  const ring1 = new THREE.Mesh(ringGeo, mats.pistonRing);
  ring1.position.y = pistonHeight * 0.3;
  const ring2 = new THREE.Mesh(ringGeo, mats.pistonRing);
  ring2.position.y = pistonHeight * 0.14;
  const oilRing = new THREE.Mesh(ringGeo, mats.darkBlock);
  oilRing.position.y = -pistonHeight * 0.02;
  const wristPinGeo = new THREE.CylinderGeometry(boreRadius * 0.11, boreRadius * 0.11, boreRadius * 1.4, 12);
  wristPinGeo.rotateX(Math.PI / 2);
  const wristPin = new THREE.Mesh(wristPinGeo, mats.machinedSteel);
  wristPin.position.y = -pistonHeight * 0.14;
  pistonGroup.add(crown, ring1, ring2, oilRing, wristPin);
  group.add(pistonGroup);

  // Cutaway Translucent Honed Cylinder Liner + Machined Rim Collars
  const sleeveGeo = new THREE.CylinderGeometry(
    boreRadius * 1.06,
    boreRadius * 1.06,
    sleeveHeight,
    24,
    1,
    true
  );
  const glassSleeve = new THREE.Mesh(sleeveGeo, mats.cutawayGlass);
  glassSleeve.position.y = sleeveBottomY + sleeveHeight * 0.5;
  glassSleeve.renderOrder = 2;
  const collarGeo = new THREE.TorusGeometry(boreRadius * 1.065, boreRadius * 0.035, 8, 24);
  collarGeo.rotateX(Math.PI / 2);
  const topCollar = new THREE.Mesh(collarGeo, mats.honedBore);
  topCollar.position.y = sleeveHeight * 0.5;
  const botCollar = new THREE.Mesh(collarGeo, mats.honedBore);
  botCollar.position.y = -sleeveHeight * 0.5;
  glassSleeve.add(topCollar, botCollar);
  group.add(glassSleeve);

  // Dynamic Combustion Chamber Volume Mesh (stretches cleanly between piston crown top and deck)
  const chamberMat = createChamberGlowMaterial();
  const chamberGeo = new THREE.CylinderGeometry(boreRadius * 0.9, boreRadius * 0.9, 1.0, 20);
  const chamberMesh = new THREE.Mesh(chamberGeo, chamberMat);
  chamberMesh.renderOrder = 1;
  group.add(chamberMesh);

  // Cylinder Head Assembly (Lifts smoothly along local +Y during Exploded View!)
  const headAssembly = new THREE.Group();
  headAssembly.position.y = deckY;

  const headBlockGeo = new THREE.BoxGeometry(boreRadius * 2.35, 0.36, boreRadius * 2.1);
  const headBlock = new THREE.Mesh(headBlockGeo, mats.castAluminum);
  headBlock.position.y = 0.22;
  headBlock.castShadow = true;
  headAssembly.add(headBlock);

  const boltGeo = new THREE.CylinderGeometry(boreRadius * 0.075, boreRadius * 0.075, 0.1, 6);
  const boltOffsets: [number, number][] = [
    [-boreRadius * 0.9, -boreRadius * 0.8],
    [boreRadius * 0.9, -boreRadius * 0.8],
    [-boreRadius * 0.9, boreRadius * 0.8],
    [boreRadius * 0.9, boreRadius * 0.8],
  ];
  for (const [bx, bz] of boltOffsets) {
    const bolt = new THREE.Mesh(boltGeo, mats.machinedSteel);
    bolt.position.set(bx, 0.44, bz);
    headAssembly.add(bolt);
  }

  let intakeValve: THREE.Group | null = null;
  let exhaustValve: THREE.Group | null = null;

  if (hasValves) {
    const makeValve = (xPos: number, mat: THREE.Material) => {
      const vg = new THREE.Group();
      vg.position.set(xPos, 0, 0);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(boreRadius * 0.055, boreRadius * 0.055, 0.58, 10),
        mats.machinedSteel
      );
      stem.position.y = 0.28;
      const tulip = new THREE.Mesh(
        new THREE.ConeGeometry(boreRadius * 0.28, 0.1, 14),
        mat
      );
      tulip.position.y = -0.02;
      vg.add(stem, tulip);
      return vg;
    };
    intakeValve = makeValve(-boreRadius * 0.42, mats.anodizedBlue);
    exhaustValve = makeValve(boreRadius * 0.42, mats.titaniumExhaust);
    headAssembly.add(intakeValve, exhaustValve);
  }

  // Spark plug or high-pressure diesel injector
  const plugBody = new THREE.Mesh(
    new THREE.CylinderGeometry(boreRadius * 0.09, boreRadius * 0.07, 0.42, 10),
    isDiesel ? mats.bronzeSynchro : mats.machinedSteel
  );
  plugBody.position.y = 0.24;
  headAssembly.add(plugBody);

  const sparkMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xff8a1f,
    emissiveIntensity: 0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const sparkMesh = new THREE.Mesh(new THREE.SphereGeometry(boreRadius * 0.22, 12, 10), sparkMat);
  sparkMesh.position.y = -0.06;
  headAssembly.add(sparkMesh);

  group.add(headAssembly);

  const update = (
    cycleDeg: number,
    phase: StrokePhase,
    sparkIntensity: number,
    explodeFactor: number,
    showCutaway: boolean
  ) => {
    const theta = (cycleDeg * Math.PI) / 180;
    const pinX = crankRadius * Math.sin(theta);
    const pinY = crankRadius * Math.cos(theta);
    const pistonPinY = pinY + Math.sqrt(Math.max(0, rodLength * rodLength - pinX * pinX));

    crankThrowGroup.rotation.z = -theta;

    pistonGroup.position.y = pistonPinY + pistonHeight * 0.08;
    rodGroup.position.set(pinX, pinY, 0);
    rodGroup.rotation.z = Math.asin(Math.max(-1, Math.min(1, pinX / rodLength)));

    // Valve lift & exploded cylinder head lift
    const explodeLift = explodeFactor * 1.15;
    headAssembly.position.y = deckY + explodeLift;
    glassSleeve.visible = showCutaway;
    glassSleeve.position.y = sleeveBottomY + sleeveHeight * 0.5 + explodeLift * 0.35;

    if (intakeValve && exhaustValve) {
      const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cycleDeg);
      intakeValve.position.y = -intakeLift * 0.18;
      exhaustValve.position.y = -exhaustLift * 0.18;
    }

    // Combustion volume stretches from piston crown top to cylinder deck
    const crownTopY = pistonGroup.position.y + pistonHeight * 0.48;
    const clearanceH = Math.max(0.05, deckY - crownTopY);
    chamberMesh.scale.y = clearanceH;
    chamberMesh.position.y = crownTopY + clearanceH * 0.5;
    updateChamberGlowMaterial(chamberMat, phase, sparkIntensity, isDiesel);

    if (sparkMat && sparkMesh) {
      sparkMat.opacity = sparkIntensity * 0.9;
      sparkMat.emissiveIntensity = sparkIntensity * 3.2;
      const sc = 0.6 + sparkIntensity * 0.85;
      sparkMesh.scale.set(sc, sc, sc);
    }
  };

  return {
    group,
    pistonGroup,
    rodGroup,
    crankThrowGroup,
    intakeValve,
    exhaustValve,
    headAssembly,
    glassSleeve,
    chamberMesh,
    chamberMat,
    sparkMesh,
    sparkMat,
    crankRadius,
    rodLength,
    tdcY,
    update,
  };
}
