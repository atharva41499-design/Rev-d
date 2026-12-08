import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EngineId, EngineTechId } from '../engines/catalog';
import { buildEngine3DRig, Engine3DRig } from '../three/Engine3DScene';
import {
  CameraPresetId,
  createThreeStudio,
  DEFAULT_CAMERA_PRESETS,
  ThreeStudioContext,
} from '../three/studio';
import { Viewport3DControlsDock } from './Viewport3DControlsDock';

export interface Engine3DLiveSource {
  angleDeg: number;
  rpm: number;
  throttle: number;
}

interface Engine3DViewportProps {
  engineId: EngineId;
  techId: EngineTechId;
  liveRef: React.RefObject<Engine3DLiveSource>;
}

// Pre-allocated vectors for zero-GC animation ticks
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

export const Engine3DViewport: React.FC<Engine3DViewportProps> = ({
  engineId,
  techId,
  liveRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<ThreeStudioContext | null>(null);
  const rigRef = useRef<Engine3DRig | null>(null);

  const [webglLost, setWebglLost] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId | null>('iso');
  const [explodeTarget, setExplodeTarget] = useState(0);
  const [showCutaway, setShowCutaway] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);

  const uiStateRef = useRef({
    explodeTarget: 0,
    explodeCurrent: 0,
    showCutaway: true,
    autoOrbit: false,
    cameraTweenActive: false,
    cameraPreset: DEFAULT_CAMERA_PRESETS.iso,
  });

  useEffect(() => {
    uiStateRef.current.explodeTarget = explodeTarget;
  }, [explodeTarget]);

  useEffect(() => {
    uiStateRef.current.showCutaway = showCutaway;
  }, [showCutaway]);

  useEffect(() => {
    uiStateRef.current.autoOrbit = autoOrbit;
    if (studioRef.current) {
      studioRef.current.controls.autoRotate = autoOrbit && !studioRef.current.isSoftwareGl;
      studioRef.current.controls.autoRotateSpeed = 1.4;
    }
  }, [autoOrbit]);

  const handleSelectPreset = (presetId: CameraPresetId) => {
    setActivePreset(presetId);
    uiStateRef.current.cameraPreset = DEFAULT_CAMERA_PRESETS[presetId];
    uiStateRef.current.cameraTweenActive = true;
  };

  // Mount Three.js WebGL Studio once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let studio: ThreeStudioContext;
    try {
      studio = createThreeStudio(mount);
    } catch {
      setWebglLost(true);
      return;
    }
    studioRef.current = studio;

    const canvas = studio.renderer.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onRestored = () => setWebglLost(false);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const onControlStart = () => {
      uiStateRef.current.cameraTweenActive = false;
      setActivePreset(null);
    };
    studio.controls.addEventListener('start', onControlStart);

    let resizeRafId = 0;
    const resize = () => {
      if (!mount) return;
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      studio.camera.aspect = w / h;
      studio.camera.updateProjectionMatrix();
      studio.renderer.setSize(w, h, false);
    };
    const scheduleResize = () => {
      cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(resize);
    };
    const ro = new ResizeObserver(scheduleResize);
    ro.observe(mount);

    let frameId = 0;
    let alive = true;
    let lastTime = performance.now();

    const tick = () => {
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const ui = uiStateRef.current;
      ui.explodeCurrent = THREE.MathUtils.damp(ui.explodeCurrent, ui.explodeTarget, 8, dt);

      if (ui.cameraTweenActive) {
        _camGoalPos.set(...ui.cameraPreset.position);
        _camGoalTarget.set(...ui.cameraPreset.target);
        studio.camera.position.x = THREE.MathUtils.damp(studio.camera.position.x, _camGoalPos.x, 7, dt);
        studio.camera.position.y = THREE.MathUtils.damp(studio.camera.position.y, _camGoalPos.y, 7, dt);
        studio.camera.position.z = THREE.MathUtils.damp(studio.camera.position.z, _camGoalPos.z, 7, dt);
        studio.controls.target.x = THREE.MathUtils.damp(studio.controls.target.x, _camGoalTarget.x, 7, dt);
        studio.controls.target.y = THREE.MathUtils.damp(studio.controls.target.y, _camGoalTarget.y, 7, dt);
        studio.controls.target.z = THREE.MathUtils.damp(studio.controls.target.z, _camGoalTarget.z, 7, dt);

        if (studio.camera.position.distanceTo(_camGoalPos) < 0.03) {
          ui.cameraTweenActive = false;
        }
      }

      const live = liveRef.current;
      if (rigRef.current && live) {
        rigRef.current.update({
          angleDeg: live.angleDeg,
          rpm: live.rpm,
          throttle: live.throttle,
          explodeFactor: ui.explodeCurrent,
          showCutaway: ui.showCutaway,
        });
      }

      studio.controls.update();
      studio.renderer.render(studio.scene, studio.camera);

      if (studio.isSoftwareGl) {
        frameId = studio.scheduleSoftwareFrame(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (studio.isSoftwareGl) {
      frameId = studio.scheduleSoftwareFrame(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRafId);
      clearTimeout(frameId);
      ro.disconnect();
      studio.controls.removeEventListener('start', onControlStart);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (rigRef.current) {
        studio.rootGroup.remove(rigRef.current.group);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      studio.dispose();
      studioRef.current = null;
    };
  }, [liveRef]);

  // Swap 3D engine model when engineId or techId changes (without tearing down WebGLRenderer!)
  useEffect(() => {
    const studio = studioRef.current;
    if (!studio) return;

    if (rigRef.current) {
      studio.rootGroup.remove(rigRef.current.group);
      rigRef.current.dispose();
      rigRef.current = null;
    }

    const nextRig = buildEngine3DRig(engineId, techId);
    studio.rootGroup.add(nextRig.group);
    studio.setFloorY(nextRig.recommendedFloorY);
    rigRef.current = nextRig;

    if (!studio.isSoftwareGl) {
      studio.renderer.compile(studio.scene, studio.camera);
    }
  }, [engineId, techId]);

  return (
    <div
      data-testid="engine-3d-viewport"
      className="relative w-full h-full min-h-[380px] lg:min-h-[480px] bg-[#0B101A] select-none"
    >
      <div ref={mountRef} className="absolute inset-0" />

      {/* Quiet top-left orbit hint (no pill, no backdrop-blur) */}
      <div className="pointer-events-none absolute top-3 left-3.5 z-10 text-[11px] font-mono text-slate-400">
        <span>3D Preview</span>
        <span className="mx-1.5" aria-hidden="true">·</span>
        <span>Drag to orbit · Scroll to zoom</span>
      </div>

      {webglLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B101A]/95 px-6 text-center">
          <p className="text-sm text-slate-300 max-w-sm">
            WebGL 3D context is unavailable on this device. Switch back to 2D Cutaway for full mechanical inspection.
          </p>
        </div>
      )}

      <Viewport3DControlsDock
        dockOpen={dockOpen}
        onToggleDock={() => setDockOpen((o) => !o)}
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        explodeTarget={explodeTarget}
        onExplodeChange={setExplodeTarget}
        showCutaway={showCutaway}
        onToggleCutaway={() => setShowCutaway((v) => !v)}
        autoOrbit={autoOrbit}
        onToggleAutoOrbit={() => setAutoOrbit((v) => !v)}
      />
    </div>
  );
};
export default Engine3DViewport;
