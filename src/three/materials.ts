import * as THREE from 'three';
import { StrokePhase } from '../engines/catalog';

export interface MechanicalMaterials {
  castAluminum: THREE.MeshStandardMaterial;
  darkBlock: THREE.MeshStandardMaterial;
  machinedSteel: THREE.MeshStandardMaterial;
  honedBore: THREE.MeshStandardMaterial;
  forgedPiston: THREE.MeshStandardMaterial;
  pistonRing: THREE.MeshStandardMaterial;
  bronzeSynchro: THREE.MeshStandardMaterial;
  copperWinding: THREE.MeshStandardMaterial;
  anodizedAmber: THREE.MeshStandardMaterial;
  anodizedBlue: THREE.MeshStandardMaterial;
  titaniumExhaust: THREE.MeshStandardMaterial;
  beltRubber: THREE.MeshStandardMaterial;
  cutawayGlass: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createMechanicalMaterials(): MechanicalMaterials {
  // Varied roughness (>= 0.25 contrast between adjacent components) and metalness for crisp metallic read
  const castAluminum = new THREE.MeshStandardMaterial({
    color: 0x6b778a,
    metalness: 0.68,
    roughness: 0.56,
  });

  const darkBlock = new THREE.MeshStandardMaterial({
    color: 0x262e3d,
    metalness: 0.55,
    roughness: 0.62,
  });

  const machinedSteel = new THREE.MeshStandardMaterial({
    color: 0xd0d9e6,
    metalness: 0.94,
    roughness: 0.18,
  });

  const honedBore = new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    metalness: 0.88,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });

  const forgedPiston = new THREE.MeshStandardMaterial({
    color: 0xc2cbd9,
    metalness: 0.86,
    roughness: 0.26,
  });

  const pistonRing = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.22,
  });

  const bronzeSynchro = new THREE.MeshStandardMaterial({
    color: 0xd99b38,
    metalness: 0.92,
    roughness: 0.24,
  });

  const copperWinding = new THREE.MeshStandardMaterial({
    color: 0xc96a32,
    metalness: 0.9,
    roughness: 0.28,
  });

  const anodizedAmber = new THREE.MeshStandardMaterial({
    color: 0xe5a93c,
    metalness: 0.78,
    roughness: 0.28,
  });

  const anodizedBlue = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.76,
    roughness: 0.3,
  });

  const titaniumExhaust = new THREE.MeshStandardMaterial({
    color: 0x8b6e65,
    metalness: 0.82,
    roughness: 0.34,
  });

  const beltRubber = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    metalness: 0.12,
    roughness: 0.82,
  });

  // Single-pass clearcoat cutaway shell (depthWrite: false keeps internal parts crystal clear at high FPS)
  const cutawayGlass = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    metalness: 0.1,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const all: THREE.Material[] = [
    castAluminum,
    darkBlock,
    machinedSteel,
    honedBore,
    forgedPiston,
    pistonRing,
    bronzeSynchro,
    copperWinding,
    anodizedAmber,
    anodizedBlue,
    titaniumExhaust,
    beltRubber,
    cutawayGlass,
  ];

  return {
    castAluminum,
    darkBlock,
    machinedSteel,
    honedBore,
    forgedPiston,
    pistonRing,
    bronzeSynchro,
    copperWinding,
    anodizedAmber,
    anodizedBlue,
    titaniumExhaust,
    beltRubber,
    cutawayGlass,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}

export function createChamberGlowMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    roughness: 0.4,
    metalness: 0.0,
  });
}

const _cColor = new THREE.Color();
const _cFlash = new THREE.Color(0xfff1c2);

export function updateChamberGlowMaterial(
  mat: THREE.MeshStandardMaterial,
  phase: StrokePhase,
  sparkIntensity: number,
  isDiesel = false
): void {
  if (phase === 'intake') {
    _cColor.setHex(isDiesel ? 0x7dd3fc : 0x38bdf8);
    mat.color.copy(_cColor);
    mat.emissive.copy(_cColor);
    mat.emissiveIntensity = 0.55;
    mat.opacity = 0.34;
  } else if (phase === 'compression') {
    _cColor.setHex(0xfbbf24);
    mat.color.copy(_cColor);
    mat.emissive.copy(_cColor);
    mat.emissiveIntensity = 0.72;
    mat.opacity = 0.42;
  } else if (phase === 'power') {
    _cColor.setHex(0xf97316);
    if (sparkIntensity > 0.05) {
      _cColor.lerp(_cFlash, sparkIntensity * 0.75);
    }
    mat.color.copy(_cColor);
    mat.emissive.copy(_cColor);
    mat.emissiveIntensity = 1.2 + sparkIntensity * 1.9;
    mat.opacity = 0.52 + sparkIntensity * 0.34;
  } else {
    _cColor.setHex(0xf43f5e);
    mat.color.copy(_cColor);
    mat.emissive.copy(_cColor);
    mat.emissiveIntensity = 0.48;
    mat.opacity = 0.28;
  }
}
