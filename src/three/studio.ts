import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type CameraPresetId = 'iso' | 'front' | 'top';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const DEFAULT_CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  iso: {
    id: 'iso',
    label: '3/4 Isometric',
    position: [5.4, 3.2, 6.2],
    target: [0, 0.2, 0],
  },
  front: {
    id: 'front',
    label: 'Front Cutaway',
    position: [0, 0.45, 7.6],
    target: [0, 0.15, 0],
  },
  top: {
    id: 'top',
    label: 'Overhead',
    position: [0.01, 7.6, 2.2],
    target: [0, 0, 0],
  },
};

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlinthGridTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0D131F';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.5;
    const step = size / 8;
    for (let i = 0; i <= 8; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(229, 169, 60, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, maxAniso));
  return tex;
}

export interface ThreeStudioContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isSoftwareGl: boolean;
  rootGroup: THREE.Group;
  setFloorY: (y: number) => void;
  scheduleSoftwareFrame: (cb: () => void) => number;
  dispose: () => void;
}

export function createThreeStudio(mountEl: HTMLElement): ThreeStudioContext {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(1, mountEl.clientWidth);
  const height = Math.max(1, mountEl.clientHeight);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  mountEl.innerHTML = '';
  mountEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const bgColor = new THREE.Color('#0B101A');
  scene.background = bgColor;
  scene.fog = new THREE.FogExp2(0x0b101a, 0.032);

  // Studio environment reflections (PMREM + RoomEnvironment)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(...DEFAULT_CAMERA_PRESETS.iso.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.07;
  controls.enablePan = true;
  controls.minDistance = 2.6;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI * 0.88;
  controls.target.set(...DEFAULT_CAMERA_PRESETS.iso.target);
  controls.update();

  // Balanced 3-point warm/cool studio lighting rig
  const hemi = new THREE.HemisphereLight(0xbcd6f7, 0x161b26, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
  keyLight.position.set(5.5, 7.5, 5.0);
  keyLight.castShadow = !isSoftwareGl;
  if (keyLight.castShadow) {
    keyLight.shadow.mapSize.set(1024, 1024);
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7cc4ff, 1.15);
  rimLight.position.set(-6.0, 3.5, -5.5);
  scene.add(rimLight);

  // Grounding studio workshop turntable & soft contact shadow
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const plinthTex = createPlinthGridTexture(maxAniso);
  const shadowTex = createContactShadowTexture();

  const floorGroup = new THREE.Group();
  const plinthGeo = new THREE.CylinderGeometry(4.4, 4.6, 0.14, 48);
  const plinthMat = new THREE.MeshStandardMaterial({
    map: plinthTex,
    roughness: 0.78,
    metalness: 0.18,
  });
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.y = -0.09;
  plinthMesh.receiveShadow = !isSoftwareGl;
  floorGroup.add(plinthMesh);

  const shadowPlaneGeo = new THREE.PlaneGeometry(7.2, 7.2);
  const shadowPlaneMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.005;
  floorGroup.add(shadowPlane);

  floorGroup.position.y = -2.0;
  scene.add(floorGroup);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const setFloorY = (y: number) => {
    floorGroup.position.y = y;
  };

  const scheduleSoftwareFrame = (cb: () => void): number => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          window.setTimeout(cb, 80);
        }
      };
      return window.setTimeout(poll, 6);
    }
    return window.setTimeout(cb, 80);
  };

  const dispose = () => {
    controls.dispose();
    disposeObjectTree(rootGroup);
    plinthGeo.dispose();
    plinthMat.dispose();
    plinthTex.dispose();
    shadowPlaneGeo.dispose();
    shadowPlaneMat.dispose();
    shadowTex.dispose();
    envTex.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === mountEl) {
      mountEl.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    controls,
    isSoftwareGl,
    rootGroup,
    setFloorY,
    scheduleSoftwareFrame,
    dispose,
  };
}

export function disposeObjectTree(root: THREE.Object3D): void {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
      mesh.geometry.dispose();
      disposedGeos.add(mesh.geometry);
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!disposedMats.has(m)) {
          m.dispose();
          disposedMats.add(m);
        }
      }
    }
  });
}
