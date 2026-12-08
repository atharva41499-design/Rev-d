import * as THREE from 'three';
import { StrokePhase } from '../engines/catalog';

export interface MechanicalMaterials {
  castAluminum: THREE.MeshStandardMaterial;
  darkBlock: THREE.MeshStandardMaterial;
  machinedSteel: THREE.MeshPhysicalMaterial;
  honedBore: THREE.MeshStandardMaterial;
  forgedPiston: THREE.MeshPhysicalMaterial;
  pistonRing: THREE.MeshStandardMaterial;
  bronzeSynchro: THREE.MeshStandardMaterial;
  copperWinding: THREE.MeshStandardMaterial;
  anodizedAmber: THREE.MeshPhysicalMaterial;
  anodizedBlue: THREE.MeshPhysicalMaterial;
  titaniumExhaust: THREE.MeshPhysicalMaterial;
  beltRubber: THREE.MeshStandardMaterial;
  cutawayGlass: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

interface SkinTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

interface CachedTextureLibrary {
  castAluminum: SkinTextureSet;
  darkBlock: SkinTextureSet;
  machinedSteel: SkinTextureSet;
  forgedPiston: SkinTextureSet;
  honedBore: SkinTextureSet;
  bronzeSynchro: SkinTextureSet;
  copperWinding: SkinTextureSet;
  anodizedAmber: SkinTextureSet;
  anodizedBlue: SkinTextureSet;
  titaniumExhaust: SkinTextureSet;
  beltRubber: SkinTextureSet;
}

let _cachedLibrary: CachedTextureLibrary | null = null;

// Deterministic fast PRNG so procedural metal grain is consistent and artifact-free
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas unavailable for procedural texture synthesis');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Sand-cast alloy skin: porous micro-pitting, subtle foundry swirl & oil-darkened recesses.
 */
function buildSandCastTextures(
  baseRgb: [number, number, number],
  seed: number,
  roughBase: number,
  contrast: number
): SkinTextureSet {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);

  const imgC = ctxC.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);
  const rand = mulberry32(seed);

  // Tileable coarse mottling grid
  const gridN = 16;
  const grid = new Float32Array(gridN * gridN);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();

  const sampleCoarse = (u: number, v: number) => {
    const gx = u * gridN;
    const gy = v * gridN;
    const x0 = Math.floor(gx) % gridN;
    const y0 = Math.floor(gy) % gridN;
    const x1 = (x0 + 1) % gridN;
    const y1 = (y0 + 1) % gridN;
    const tx = gx - Math.floor(gx);
    const ty = gy - Math.floor(gy);
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = grid[y0 * gridN + x0];
    const b = grid[y0 * gridN + x1];
    const c = grid[y1 * gridN + x0];
    const d = grid[y1 * gridN + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;

      const macro = sampleCoarse(u, v) * 0.65 + sampleCoarse((u * 2) % 1, (v * 2) % 1) * 0.35;
      const micro = rand();
      const pit = micro < 0.06 ? -0.25 : 0;
      const height = Math.max(0, Math.min(1, 0.5 + (macro - 0.5) * 0.65 + (micro - 0.5) * 0.35 + pit));

      const shade = 1 + (height - 0.5) * contrast;
      imgC.data[idx] = Math.min(255, Math.max(0, Math.round(baseRgb[0] * shade)));
      imgC.data[idx + 1] = Math.min(255, Math.max(0, Math.round(baseRgb[1] * shade)));
      imgC.data[idx + 2] = Math.min(255, Math.max(0, Math.round(baseRgb[2] * shade)));
      imgC.data[idx + 3] = 255;

      // Recesses are rougher (oil/oxide), high grain peaks catch polish
      const rVal = Math.min(255, Math.max(25, Math.round((roughBase + (0.5 - height) * 0.34) * 255)));
      imgR.data[idx] = rVal;
      imgR.data[idx + 1] = rVal;
      imgR.data[idx + 2] = rVal;
      imgR.data[idx + 3] = 255;

      const bVal = Math.round(height * 255);
      imgB.data[idx] = bVal;
      imgB.data[idx + 1] = bVal;
      imgB.data[idx + 2] = bVal;
      imgB.data[idx + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  return {
    map: finalizeTexture(cColor, true, 2, 2),
    roughnessMap: finalizeTexture(cRough, false, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
  };
}

/**
 * Anisotropic CNC / lathe-turned brushed metal skin (steel, forged alloy, anodized billet, bronze).
 */
function buildBrushedMetalTextures(
  baseRgb: [number, number, number],
  seed: number,
  roughBase: number,
  streakContrast: number,
  repeat = 2
): SkinTextureSet {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);

  const rand = mulberry32(seed);
  const rowBand = new Float32Array(size);
  for (let y = 0; y < size; y++) {
    rowBand[y] = (rand() - 0.5) * 0.8 + Math.sin((y / size) * Math.PI * 16) * 0.22;
  }

  const imgC = ctxC.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    let walk = rowBand[y];
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Long horizontal lathe/brush streaks with subtle lengthwise drift
      walk = walk * 0.92 + (rand() - 0.5) * 0.25;
      const groove = Math.max(-0.5, Math.min(0.5, walk + rowBand[y] * 0.45));
      const h = Math.max(0, Math.min(1, 0.5 + groove * 0.9));
      const shade = 1 + groove * streakContrast;

      imgC.data[idx] = Math.min(255, Math.max(0, Math.round(baseRgb[0] * shade)));
      imgC.data[idx + 1] = Math.min(255, Math.max(0, Math.round(baseRgb[1] * shade)));
      imgC.data[idx + 2] = Math.min(255, Math.max(0, Math.round(baseRgb[2] * shade)));
      imgC.data[idx + 3] = 255;

      const rVal = Math.min(255, Math.max(18, Math.round((roughBase - groove * 0.26) * 255)));
      imgR.data[idx] = rVal;
      imgR.data[idx + 1] = rVal;
      imgR.data[idx + 2] = rVal;
      imgR.data[idx + 3] = 255;

      const bVal = Math.round(h * 255);
      imgB.data[idx] = bVal;
      imgB.data[idx + 1] = bVal;
      imgB.data[idx + 2] = bVal;
      imgB.data[idx + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  return {
    map: finalizeTexture(cColor, true, repeat, repeat),
    roughnessMap: finalizeTexture(cRough, false, repeat, repeat),
    bumpMap: finalizeTexture(cBump, false, repeat, repeat),
  };
}

/**
 * Heat-tempered titanium exhaust skin: subtle straw -> violet -> blue temper bands over brushed metal.
 */
function buildHeatTitaniumTextures(seed: number): SkinTextureSet {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const rand = mulberry32(seed);

  const imgC = ctxC.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Temper gradient across V: titanium silver -> warm bronze -> violet -> steel blue
    const wave = 0.5 + 0.5 * Math.sin(v * Math.PI * 2);
    const rTint = 152 + wave * 34 - Math.sin(v * Math.PI * 4) * 18;
    const gTint = 122 + (1 - wave) * 26;
    const bTint = 114 + wave * 56;
    const streakBase = (rand() - 0.5) * 0.55;

    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const jitter = streakBase + (rand() - 0.5) * 0.16;
      const shade = 1 + jitter * 0.28;

      imgC.data[idx] = Math.min(255, Math.max(0, Math.round(rTint * shade)));
      imgC.data[idx + 1] = Math.min(255, Math.max(0, Math.round(gTint * shade)));
      imgC.data[idx + 2] = Math.min(255, Math.max(0, Math.round(bTint * shade)));
      imgC.data[idx + 3] = 255;

      const rVal = Math.min(255, Math.max(20, Math.round((0.28 - jitter * 0.18) * 255)));
      imgR.data[idx] = rVal;
      imgR.data[idx + 1] = rVal;
      imgR.data[idx + 2] = rVal;
      imgR.data[idx + 3] = 255;

      const bVal = Math.min(255, Math.max(0, Math.round((0.5 + jitter * 0.7) * 255)));
      imgB.data[idx] = bVal;
      imgB.data[idx + 1] = bVal;
      imgB.data[idx + 2] = bVal;
      imgB.data[idx + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  return {
    map: finalizeTexture(cColor, true, 1, 1),
    roughnessMap: finalizeTexture(cRough, false, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
  };
}

/**
 * Diamond 45-degree plateau-honed cylinder bore cross-hatch skin.
 */
function buildHonedCrossHatchTextures(): SkinTextureSet {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);

  ctxC.fillStyle = '#9aa7ba';
  ctxC.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#404040';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#a8a8a8';
  ctxB.fillRect(0, 0, size, size);

  const step = 16;
  ctxC.lineWidth = 1.4;
  ctxR.lineWidth = 1.6;
  ctxB.lineWidth = 1.6;

  for (let offset = -size; offset <= size * 2; offset += step) {
    // +45 deg honing score
    ctxC.strokeStyle = 'rgba(215, 226, 242, 0.32)';
    ctxC.beginPath();
    ctxC.moveTo(offset, 0);
    ctxC.lineTo(offset + size, size);
    ctxC.stroke();

    ctxR.strokeStyle = 'rgba(130, 130, 130, 0.55)';
    ctxR.beginPath();
    ctxR.moveTo(offset, 0);
    ctxR.lineTo(offset + size, size);
    ctxR.stroke();

    ctxB.strokeStyle = 'rgba(60, 60, 60, 0.65)';
    ctxB.beginPath();
    ctxB.moveTo(offset, 0);
    ctxB.lineTo(offset + size, size);
    ctxB.stroke();

    // -45 deg honing score
    ctxC.strokeStyle = 'rgba(65, 78, 96, 0.34)';
    ctxC.beginPath();
    ctxC.moveTo(offset, size);
    ctxC.lineTo(offset + size, 0);
    ctxC.stroke();

    ctxR.strokeStyle = 'rgba(130, 130, 130, 0.55)';
    ctxR.beginPath();
    ctxR.moveTo(offset, size);
    ctxR.lineTo(offset + size, 0);
    ctxR.stroke();

    ctxB.strokeStyle = 'rgba(60, 60, 60, 0.65)';
    ctxB.beginPath();
    ctxB.moveTo(offset, size);
    ctxB.lineTo(offset + size, 0);
    ctxB.stroke();
  }

  return {
    map: finalizeTexture(cColor, true, 3, 2),
    roughnessMap: finalizeTexture(cRough, false, 3, 2),
    bumpMap: finalizeTexture(cBump, false, 3, 2),
  };
}

/**
 * Tightly wound enameled copper stator coil texture for EV motors & hybrid MGUs.
 */
function buildCopperCoilTextures(): SkinTextureSet {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);

  const wireCount = 32;
  const wireW = size / wireCount;

  for (let i = 0; i < wireCount; i++) {
    const x = i * wireW;
    const gradC = ctxC.createLinearGradient(x, 0, x + wireW, 0);
    gradC.addColorStop(0.0, '#4f220e');
    gradC.addColorStop(0.22, '#c86a2f');
    gradC.addColorStop(0.5, '#f09859');
    gradC.addColorStop(0.78, '#c86a2f');
    gradC.addColorStop(1.0, '#4f220e');
    ctxC.fillStyle = gradC;
    ctxC.fillRect(x, 0, wireW + 0.5, size);

    const gradR = ctxR.createLinearGradient(x, 0, x + wireW, 0);
    gradR.addColorStop(0.0, '#b5b5b5');
    gradR.addColorStop(0.5, '#303030');
    gradR.addColorStop(1.0, '#b5b5b5');
    ctxR.fillStyle = gradR;
    ctxR.fillRect(x, 0, wireW + 0.5, size);

    const gradB = ctxB.createLinearGradient(x, 0, x + wireW, 0);
    gradB.addColorStop(0.0, '#222222');
    gradB.addColorStop(0.5, '#ffffff');
    gradB.addColorStop(1.0, '#222222');
    ctxB.fillStyle = gradB;
    ctxB.fillRect(x, 0, wireW + 0.5, size);
  }

  // Subtle horizontal stator lamination bands
  ctxC.fillStyle = 'rgba(20, 10, 5, 0.16)';
  for (let y = 0; y < size; y += 32) {
    ctxC.fillRect(0, y, size, 3);
  }

  return {
    map: finalizeTexture(cColor, true, 3, 2),
    roughnessMap: finalizeTexture(cRough, false, 3, 2),
    bumpMap: finalizeTexture(cBump, false, 3, 2),
  };
}

/**
 * Ribbed cogged push-belt / elastomer belt texture.
 */
function buildRibbedBeltTextures(): SkinTextureSet {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const rand = mulberry32(8821);

  ctxC.fillStyle = '#252c3b';
  ctxC.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#c8c8c8';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#606060';
  ctxB.fillRect(0, 0, size, size);

  const ribs = 16;
  const step = size / ribs;
  for (let i = 0; i < ribs; i++) {
    const y = i * step;
    ctxC.fillStyle = '#384357';
    ctxC.fillRect(0, y + 2, size, step * 0.56);
    ctxB.fillStyle = '#e0e0e0';
    ctxB.fillRect(0, y + 2, size, step * 0.56);
    ctxR.fillStyle = '#858585';
    ctxR.fillRect(0, y + 2, size, step * 0.56);
  }

  // Subtle elastomer micro-speckle
  for (let i = 0; i < 1600; i++) {
    const px = Math.floor(rand() * size);
    const py = Math.floor(rand() * size);
    ctxC.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    ctxC.fillRect(px, py, 2, 2);
  }

  return {
    map: finalizeTexture(cColor, true, 1, 1),
    roughnessMap: finalizeTexture(cRough, false, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
  };
}

function getSharedTextureLibrary(): CachedTextureLibrary {
  if (_cachedLibrary) return _cachedLibrary;

  _cachedLibrary = {
    castAluminum: buildSandCastTextures([124, 138, 160], 1011, 0.54, 0.34),
    darkBlock: buildSandCastTextures([44, 53, 70], 2029, 0.62, 0.38),
    machinedSteel: buildBrushedMetalTextures([216, 224, 236], 3041, 0.2, 0.24, 2),
    forgedPiston: buildBrushedMetalTextures([196, 206, 220], 4073, 0.28, 0.22, 2),
    honedBore: buildHonedCrossHatchTextures(),
    bronzeSynchro: buildBrushedMetalTextures([222, 162, 66], 5099, 0.25, 0.26, 2),
    copperWinding: buildCopperCoilTextures(),
    anodizedAmber: buildBrushedMetalTextures([236, 174, 62], 6131, 0.28, 0.2, 2),
    anodizedBlue: buildBrushedMetalTextures([64, 190, 248], 7159, 0.28, 0.2, 2),
    titaniumExhaust: buildHeatTitaniumTextures(8191),
    beltRubber: buildRibbedBeltTextures(),
  };

  return _cachedLibrary;
}

export function createMechanicalMaterials(): MechanicalMaterials {
  const lib = getSharedTextureLibrary();

  const castAluminum = new THREE.MeshStandardMaterial({
    map: lib.castAluminum.map,
    roughnessMap: lib.castAluminum.roughnessMap,
    bumpMap: lib.castAluminum.bumpMap,
    bumpScale: 0.018,
    metalness: 0.72,
    roughness: 0.88,
    envMapIntensity: 1.05,
  });

  const darkBlock = new THREE.MeshStandardMaterial({
    map: lib.darkBlock.map,
    roughnessMap: lib.darkBlock.roughnessMap,
    bumpMap: lib.darkBlock.bumpMap,
    bumpScale: 0.022,
    metalness: 0.58,
    roughness: 0.92,
    envMapIntensity: 0.9,
  });

  const machinedSteel = new THREE.MeshPhysicalMaterial({
    map: lib.machinedSteel.map,
    roughnessMap: lib.machinedSteel.roughnessMap,
    bumpMap: lib.machinedSteel.bumpMap,
    bumpScale: 0.008,
    metalness: 0.94,
    roughness: 0.65,
    clearcoat: 0.22,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.35,
  });

  const honedBore = new THREE.MeshStandardMaterial({
    map: lib.honedBore.map,
    roughnessMap: lib.honedBore.roughnessMap,
    bumpMap: lib.honedBore.bumpMap,
    bumpScale: 0.01,
    metalness: 0.88,
    roughness: 0.75,
    side: THREE.DoubleSide,
    envMapIntensity: 1.2,
  });

  const forgedPiston = new THREE.MeshPhysicalMaterial({
    map: lib.forgedPiston.map,
    roughnessMap: lib.forgedPiston.roughnessMap,
    bumpMap: lib.forgedPiston.bumpMap,
    bumpScale: 0.01,
    metalness: 0.88,
    roughness: 0.78,
    clearcoat: 0.16,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.2,
  });

  const pistonRing = new THREE.MeshStandardMaterial({
    map: lib.bronzeSynchro.map,
    roughnessMap: lib.bronzeSynchro.roughnessMap,
    color: 0xfbbf24,
    metalness: 0.92,
    roughness: 0.55,
    envMapIntensity: 1.25,
  });

  const bronzeSynchro = new THREE.MeshStandardMaterial({
    map: lib.bronzeSynchro.map,
    roughnessMap: lib.bronzeSynchro.roughnessMap,
    bumpMap: lib.bronzeSynchro.bumpMap,
    bumpScale: 0.009,
    metalness: 0.92,
    roughness: 0.72,
    envMapIntensity: 1.25,
  });

  const copperWinding = new THREE.MeshStandardMaterial({
    map: lib.copperWinding.map,
    roughnessMap: lib.copperWinding.roughnessMap,
    bumpMap: lib.copperWinding.bumpMap,
    bumpScale: 0.025,
    metalness: 0.9,
    roughness: 0.72,
    envMapIntensity: 1.2,
  });

  const anodizedAmber = new THREE.MeshPhysicalMaterial({
    map: lib.anodizedAmber.map,
    roughnessMap: lib.anodizedAmber.roughnessMap,
    bumpMap: lib.anodizedAmber.bumpMap,
    bumpScale: 0.008,
    metalness: 0.82,
    roughness: 0.72,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.25,
  });

  const anodizedBlue = new THREE.MeshPhysicalMaterial({
    map: lib.anodizedBlue.map,
    roughnessMap: lib.anodizedBlue.roughnessMap,
    bumpMap: lib.anodizedBlue.bumpMap,
    bumpScale: 0.008,
    metalness: 0.82,
    roughness: 0.72,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.25,
  });

  const titaniumExhaust = new THREE.MeshPhysicalMaterial({
    map: lib.titaniumExhaust.map,
    roughnessMap: lib.titaniumExhaust.roughnessMap,
    bumpMap: lib.titaniumExhaust.bumpMap,
    bumpScale: 0.01,
    metalness: 0.86,
    roughness: 0.78,
    clearcoat: 0.24,
    clearcoatRoughness: 0.26,
    envMapIntensity: 1.25,
  });

  const beltRubber = new THREE.MeshStandardMaterial({
    map: lib.beltRubber.map,
    roughnessMap: lib.beltRubber.roughnessMap,
    bumpMap: lib.beltRubber.bumpMap,
    bumpScale: 0.022,
    metalness: 0.14,
    roughness: 0.95,
  });

  // Single-pass clearcoat cutaway shell with subtle honed crosshatch surface sheen
  const cutawayGlass = new THREE.MeshPhysicalMaterial({
    color: 0xa5d4ff,
    bumpMap: lib.honedBore.bumpMap,
    bumpScale: 0.003,
    metalness: 0.12,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.2,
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
    // Dispose only per-rig Material instances; shared cached procedural skins persist cleanly across swaps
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
