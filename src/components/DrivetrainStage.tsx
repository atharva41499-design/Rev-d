import React, { Suspense, useEffect, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  Disc,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Tag,
  Zap,
} from 'lucide-react';
import { SPEED_PRESETS, SpeedPreset } from './EngineStage';
import {
  DIFF_CATALOG,
  DrivetrainSpec,
  SurfaceType,
  TransferCaseMode,
} from '../drivetrain/catalog';
import {
  DrivetrainSimState,
  getDrivetrainHeadline,
  stepDrivetrain,
} from '../drivetrain/kinematics';
import {
  renderDrivetrainCanvas,
  WheelCorner,
  WheelSurfaceHitRegion,
} from '../drivetrain/renderers';
import { DrivetrainAudioSynth } from '../drivetrain/audio';
import { CanvasHitRegion, hitTestRegions } from '../types/components';

const LazyDrivetrain3DViewport = React.lazy(() => import('./Drivetrain3DViewport'));

interface DrivetrainStageProps {
  spec: DrivetrainSpec;
  simState: DrivetrainSimState;
  isPlaying: boolean;
  speedPreset: SpeedPreset;
  showLabels: boolean;
  audioSynth: DrivetrainAudioSynth;
  onSyncState: (next: DrivetrainSimState) => void;
  onTogglePlay: () => void;
  onStepForward: (dir: 1 | -1) => void;
  onReset: () => void;
  onSelectSpeed: (preset: SpeedPreset) => void;
  onToggleLabels: () => void;
  onUpdateControl: (patch: Partial<DrivetrainSimState>) => void;
  selectedComponentId?: string | null;
  onSelectComponent?: (id: string | null) => void;
}

const SURFACE_CYCLE: Record<SurfaceType, SurfaceType> = {
  dry: 'wet',
  wet: 'ice',
  ice: 'dry',
};

function hitTestSurface(
  regions: WheelSurfaceHitRegion[],
  x: number,
  y: number
): WheelCorner | null {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return r.corner;
    }
  }
  return null;
}

export const DrivetrainStage: React.FC<DrivetrainStageProps> = ({
  spec,
  simState,
  isPlaying,
  speedPreset,
  showLabels,
  audioSynth,
  onSyncState,
  onTogglePlay,
  onStepForward,
  onReset,
  onSelectSpeed,
  onToggleLabels,
  onUpdateControl,
  selectedComponentId = null,
  onSelectComponent,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hitRegionsRef = useRef<CanvasHitRegion[]>([]);
  const surfaceRegionsRef = useRef<WheelSurfaceHitRegion[]>([]);

  const [hoveredComponentId, setHoveredComponentId] = useState<string | null>(null);
  const [hoveredCorner, setHoveredCorner] = useState<WheelCorner | null>(null);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const speedMenuRef = useRef<HTMLDivElement | null>(null);
  const needsRedrawRef = useRef(false);

  useEffect(() => {
    if (!speedMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (speedMenuRef.current && !speedMenuRef.current.contains(e.target as Node)) {
        setSpeedMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSpeedMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [speedMenuOpen]);

  const simRef = useRef<DrivetrainSimState>(simState);
  const lastEmittedRef = useRef<DrivetrainSimState | null>(null);
  const flagsRef = useRef({
    isPlaying,
    speedScale: speedPreset.scale,
    showLabels,
    selectedComponentId,
    hoveredComponentId,
    hoveredCorner,
    viewMode: '2d' as '2d' | '3d',
  });

  const onSyncRef = useRef(onSyncState);
  onSyncRef.current = onSyncState;

  const onUpdateControlRef = useRef(onUpdateControl);
  onUpdateControlRef.current = onUpdateControl;

  useEffect(() => {
    flagsRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    flagsRef.current.speedScale = speedPreset.scale;
  }, [speedPreset]);

  useEffect(() => {
    flagsRef.current.showLabels = showLabels;
  }, [showLabels]);

  useEffect(() => {
    flagsRef.current.selectedComponentId = selectedComponentId;
  }, [selectedComponentId]);

  useEffect(() => {
    flagsRef.current.hoveredComponentId = hoveredComponentId;
  }, [hoveredComponentId]);

  useEffect(() => {
    flagsRef.current.hoveredCorner = hoveredCorner;
  }, [hoveredCorner]);

  useEffect(() => {
    flagsRef.current.viewMode = viewMode;
    if (viewMode === '2d') {
      needsRedrawRef.current = true;
    }
  }, [viewMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      const nextOn = !simRef.current.throttleOn;
      onUpdateControlRef.current({ throttleOn: nextOn, ...(nextOn ? { brakeOn: false } : {}) });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (simState === lastEmittedRef.current) return;

    const isSame = simRef.current.id === simState.id;
    const isReset =
      isSame &&
      simState.angleFL === 0 &&
      simState.angleRL === 0 &&
      (simRef.current.angleFL !== 0 || simRef.current.angleRL !== 0);

    if (!isSame || isReset || !flagsRef.current.isPlaying) {
      simRef.current = { ...simState };
      return;
    }

    simRef.current = {
      ...simRef.current,
      throttleOn: simState.throttleOn,
      brakeOn: simState.brakeOn,
      steeringDeg: simState.steeringDeg,
      diffType: simState.diffType,
      transferMode: simState.transferMode,
      evRegen: simState.evRegen,
      surfaceFL: simState.surfaceFL,
      surfaceFR: simState.surfaceFR,
      surfaceRL: simState.surfaceRL,
      surfaceRR: simState.surfaceRR,
    };
  }, [simState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let needsRedraw = true;
    let resizeRafId = 0;

    const resize = () => {
      if (!container || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextWidth = container.clientWidth;
      const nextHeight = container.clientHeight;
      const targetW = Math.max(1, Math.floor(nextWidth * dpr));
      const targetH = Math.max(1, Math.floor(nextHeight * dpr));
      width = nextWidth;
      height = nextHeight;
      if (canvas.width !== targetW) canvas.width = targetW;
      if (canvas.height !== targetH) canvas.height = targetH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsRedraw = true;
    };
    resize();

    const scheduleResize = () => {
      cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(resize);
    };
    const ro = new ResizeObserver(scheduleResize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;
    let lastKey = '';

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const flags = flagsRef.current;
      if (flags.isPlaying) {
        simRef.current = stepDrivetrain(simRef.current, dt, flags.speedScale);
      }

      const s = simRef.current;
      if (flags.viewMode === '2d') {
        const key = `${s.id}|${s.angleFL.toFixed(2)}|${s.angleRR.toFixed(2)}|${s.roadTravelDist.toFixed(2)}|${s.steeringDeg}|${s.diffType}|${s.transferMode}|${s.evRegen}|${s.surfaceFL}|${s.surfaceFR}|${s.surfaceRL}|${s.surfaceRR}|${flags.showLabels}|${width}x${height}|${flags.selectedComponentId ?? ''}|${flags.hoveredComponentId ?? ''}|${flags.hoveredCorner ?? ''}`;
        if (flags.isPlaying || needsRedraw || needsRedrawRef.current || key !== lastKey) {
          renderDrivetrainCanvas(ctx, width, height, s, flags.showLabels, {
            hitRegions: hitRegionsRef.current,
            surfaceRegions: surfaceRegionsRef.current,
            selectedComponentId: flags.selectedComponentId,
            hoveredComponentId: flags.hoveredComponentId,
            hoveredCorner: flags.hoveredCorner,
          });
          lastKey = key;
          needsRedraw = false;
          needsRedrawRef.current = false;
        }
      }

      audioSynth.update(s, flags.isPlaying, s.id);

      if (now - lastHudSync > 90) {
        lastHudSync = now;
        const snapshot = { ...s };
        lastEmittedRef.current = snapshot;
        onSyncRef.current(snapshot);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRafId);
      ro.disconnect();
    };
  }, [audioSynth]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const partHit = hitTestRegions(hitRegionsRef.current, x, y);
    if (partHit !== hoveredComponentId) {
      setHoveredComponentId(partHit);
    }
    const cornerHit = partHit ? null : hitTestSurface(surfaceRegionsRef.current, x, y);
    if (cornerHit !== hoveredCorner) {
      setHoveredCorner(cornerHit);
    }
  };

  const handleCanvasPointerLeave = () => {
    if (hoveredComponentId !== null) setHoveredComponentId(null);
    if (hoveredCorner !== null) setHoveredCorner(null);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const partHit = hitTestRegions(hitRegionsRef.current, x, y);
    if (partHit && onSelectComponent) {
      onSelectComponent(partHit === selectedComponentId ? null : partHit);
      return;
    }

    const cornerHit = hitTestSurface(surfaceRegionsRef.current, x, y);
    if (cornerHit) {
      const currentMap: Record<WheelCorner, SurfaceType> = {
        FL: simState.surfaceFL,
        FR: simState.surfaceFR,
        RL: simState.surfaceRL,
        RR: simState.surfaceRR,
      };
      const nextSurf = SURFACE_CYCLE[currentMap[cornerHit]];
      if (cornerHit === 'FL') onUpdateControl({ surfaceFL: nextSurf });
      else if (cornerHit === 'FR') onUpdateControl({ surfaceFR: nextSurf });
      else if (cornerHit === 'RL') onUpdateControl({ surfaceRL: nextSurf });
      else onUpdateControl({ surfaceRR: nextSurf });
      return;
    }

    if (selectedComponentId && onSelectComponent) {
      onSelectComponent(null);
    }
  };

  const headline = getDrivetrainHeadline(simState);
  const transferModes: TransferCaseMode[] = ['2H', '4H', '4L'];

  const isSplitIce =
    simState.surfaceFL === 'ice' &&
    simState.surfaceRL === 'ice' &&
    simState.surfaceFR === 'dry' &&
    simState.surfaceRR === 'dry';
  const isAllDry =
    simState.surfaceFL === 'dry' &&
    simState.surfaceFR === 'dry' &&
    simState.surfaceRL === 'dry' &&
    simState.surfaceRR === 'dry';
  const isAllIce =
    simState.surfaceFL === 'ice' &&
    simState.surfaceFR === 'ice' &&
    simState.surfaceRL === 'ice' &&
    simState.surfaceRR === 'ice';

  return (
    <section
      className="relative flex flex-col rounded-2xl border border-slate-800 bg-[#0B101A] overflow-hidden min-h-[540px] lg:min-h-[668px]"
      data-testid="drivetrain-stage"
      data-drivetrain={simState.id}
      data-view={viewMode}
      data-diff={simState.diffType}
    >
      {/* Top Stage Control Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/80 bg-[#0D131F]/85 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause drivetrain simulation' : 'Play drivetrain simulation'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onStepForward(-1)}
              aria-label="Step backward"
              title="Step backward"
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onStepForward(1)}
              aria-label="Step forward"
              title="Step forward"
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div ref={speedMenuRef} className="relative">
            <button
              type="button"
              data-testid="dt-speed-dropdown"
              aria-haspopup="listbox"
              aria-expanded={speedMenuOpen}
              onClick={() => setSpeedMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-slate-200 text-xs font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <span className="text-slate-400">Speed:</span>
              <span className="text-sky-200 font-medium">{speedPreset.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  speedMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {speedMenuOpen && (
              <div
                role="listbox"
                aria-label="Simulation speed"
                className="absolute left-0 top-full mt-1.5 w-44 rounded-xl border border-slate-700 bg-[#0D131F] p-1.5 shadow-xl z-30 flex flex-col gap-0.5"
              >
                {SPEED_PRESETS.map((preset) => {
                  const active = preset.id === speedPreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onSelectSpeed(preset);
                        setSpeedMenuOpen(false);
                      }}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                        active
                          ? 'bg-sky-500/20 text-sky-200 font-semibold'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-slate-50'
                      }`}
                    >
                      <span>{preset.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            data-testid="dt-view-toggle"
            role="group"
            aria-label="Drivetrain view mode"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-700/80"
          >
            <button
              type="button"
              data-testid="dt-view-2d"
              aria-pressed={viewMode === '2d'}
              onClick={() => setViewMode('2d')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                viewMode === '2d'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2D
            </button>
            <button
              type="button"
              data-testid="dt-view-3d"
              aria-pressed={viewMode === '3d'}
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                viewMode === '3d'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Box className="w-3 h-3" aria-hidden="true" />
              <span>3D Preview</span>
            </button>
          </div>

          {viewMode === '2d' && (
            <button
              type="button"
              onClick={onToggleLabels}
              aria-pressed={showLabels}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                showLabels
                  ? 'bg-amber-500/15 text-amber-200 border-amber-500/40'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Part Labels</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            aria-label="Reset drivetrain simulation"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Fixed-height Headline Bar */}
      <div className="flex items-center h-11 px-4 border-b border-slate-800/60 bg-[#0B101A]/95 overflow-hidden">
        <p
          className={`text-xs font-mono font-semibold tracking-wide leading-snug line-clamp-2 min-w-0 ${
            simState.bindIntensity > 0.35
              ? 'text-rose-300'
              : simState.maxSlip > 0.35
                ? 'text-sky-300'
                : 'text-amber-200'
          }`}
        >
          {headline}
        </p>
      </div>

      {/* Cutaway 2D Canvas / Optional 3D Preview */}
      <div ref={containerRef} className="relative flex-1 w-full min-h-[360px] md:min-h-[450px]">
        <canvas
          ref={canvasRef}
          data-testid="drivetrain-canvas"
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          onClick={handleCanvasClick}
          className={`${
            viewMode === '3d' ? 'hidden' : 'block'
          } absolute inset-0 w-full h-full ${
            hoveredComponentId || hoveredCorner ? 'cursor-pointer' : 'cursor-default'
          }`}
        />

        {viewMode === '3d' && (
          <div className="absolute inset-0">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center bg-[#0B101A] text-xs font-mono text-slate-400">
                  Loading 3D Preview...
                </div>
              }
            >
              <LazyDrivetrain3DViewport drivetrainId={simState.id} simRef={simRef} />
            </Suspense>
          </div>
        )}
      </div>

      {/* Bottom Interactive Drivetrain Control Deck */}
      <div className="flex flex-col gap-3 px-4 py-3.5 border-t border-slate-800/90 bg-[#0D131F]/95">
        {/* Row 1: Differential Selector + 4WD / EV Controls + Live Speed & Ratio */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Diff
            </span>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              {spec.supportedDiffs.map((diffId) => {
                const active = simState.diffType === diffId;
                return (
                  <button
                    key={diffId}
                    type="button"
                    data-testid={`dt-diff-${diffId}`}
                    aria-pressed={active}
                    onClick={() => onUpdateControl({ diffType: diffId })}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? diffId === 'locked'
                          ? 'bg-rose-500/20 text-rose-200 border border-rose-400/60'
                          : 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {DIFF_CATALOG[diffId].shortLabel}
                  </button>
                );
              })}
            </div>

            {spec.hasTransferCase && (
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                {transferModes.map((mode) => {
                  const active = simState.transferMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      data-testid={`dt-tcase-${mode}`}
                      aria-pressed={active}
                      onClick={() => onUpdateControl({ transferMode: mode })}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            )}

            {spec.isElectric && (
              <button
                type="button"
                onClick={() => onUpdateControl({ evRegen: !simState.evRegen })}
                aria-pressed={simState.evRegen}
                data-testid="dt-ev-regen-btn"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  simState.evRegen
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{simState.evRegen ? 'Regen: ON' : 'Regen'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <div>
              <span className="text-slate-400 mr-1.5">SPEED</span>
              <span className="text-slate-100 font-semibold">
                {Math.round(simState.vehicleKmh)} km/h
              </span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">FINAL</span>
              <span className="text-amber-300 font-semibold">
                {simState.effectiveFinalRatio.toFixed(2)}:1
              </span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">SPIDER</span>
              <span className="text-sky-300 font-semibold">
                {Math.round(Math.max(Math.abs(simState.frontSpiderRpm), Math.abs(simState.rearSpiderRpm)))} RPM
              </span>
            </div>
          </div>
        </div>

        {/* Row 2: Steering Angle + Split-Surface Test Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5 border-t border-slate-800/70">
          <div className="flex items-center gap-2.5">
            <label htmlFor="dt-steer-slider" className="text-xs font-medium text-sky-300 whitespace-nowrap">
              Steering
            </label>
            <input
              id="dt-steer-slider"
              data-testid="dt-steer-slider"
              type="range"
              min={-35}
              max={35}
              step={1}
              value={simState.steeringDeg}
              onChange={(e) => onUpdateControl({ steeringDeg: Number(e.target.value) })}
              className="engine-slider w-32 sm:w-40"
            />
            <span className="text-xs font-mono text-slate-200 tabular-nums w-12">
              {simState.steeringDeg > 0
                ? `${simState.steeringDeg}° R`
                : simState.steeringDeg < 0
                  ? `${Math.abs(simState.steeringDeg)}° L`
                  : '0°'}
            </span>
            {simState.steeringDeg !== 0 && (
              <button
                type="button"
                onClick={() => onUpdateControl({ steeringDeg: 0 })}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-slate-300 cursor-pointer"
              >
                Center
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-400 mr-1">Surface Test:</span>
            <button
              type="button"
              data-testid="dt-surface-all-dry"
              onClick={() =>
                onUpdateControl({
                  surfaceFL: 'dry',
                  surfaceFR: 'dry',
                  surfaceRL: 'dry',
                  surfaceRR: 'dry',
                })
              }
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isAllDry
                  ? 'bg-slate-700 text-white border-slate-500'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100'
              }`}
            >
              All Dry
            </button>
            <button
              type="button"
              data-testid="dt-surface-split-ice"
              onClick={() =>
                onUpdateControl({
                  surfaceFL: 'ice',
                  surfaceRL: 'ice',
                  surfaceFR: 'dry',
                  surfaceRR: 'dry',
                })
              }
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isSplitIce
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100'
              }`}
            >
              Left Ice / Right Dry
            </button>
            <button
              type="button"
              data-testid="dt-surface-all-ice"
              onClick={() =>
                onUpdateControl({
                  surfaceFL: 'ice',
                  surfaceFR: 'ice',
                  surfaceRL: 'ice',
                  surfaceRR: 'ice',
                })
              }
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isAllIce
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100'
              }`}
            >
              All Ice
            </button>
          </div>
        </div>

        {/* Row 3: Throttle ON/OFF, Brake & Input RPM Bar */}
        <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-slate-800/70">
          <button
            type="button"
            data-testid="dt-throttle-btn"
            aria-pressed={simState.throttleOn}
            onClick={() =>
              onUpdateControl({
                throttleOn: !simState.throttleOn,
                ...(!simState.throttleOn ? { brakeOn: false } : {}),
              })
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
              simState.throttleOn
                ? 'bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400 shadow-sm shadow-amber-500/25'
                : 'bg-slate-800 text-slate-100 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{simState.throttleOn ? 'Throttle: ON' : 'Throttle: OFF'}</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-black/20 border border-current/20 opacity-75">
              Space
            </kbd>
          </button>

          <button
            type="button"
            data-testid="dt-brake-btn"
            aria-pressed={simState.brakeOn}
            onClick={() =>
              onUpdateControl({
                brakeOn: !simState.brakeOn,
                ...(!simState.brakeOn ? { throttleOn: false } : {}),
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
              simState.brakeOn
                ? 'bg-rose-500/25 text-rose-200 border-rose-400/70 hover:bg-rose-500/35'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Disc className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{simState.brakeOn ? 'Braking' : 'Brake'}</span>
          </button>

          <div className="flex-1 min-w-[180px] flex items-center gap-2.5">
            <div
              className="relative flex-1 h-3 rounded-md bg-slate-900 border border-slate-800 overflow-hidden"
              aria-label="Live input RPM gauge"
            >
              <div
                className={`h-full transition-[width] duration-75 ${
                  simState.maxSlip > 0.45
                    ? 'bg-sky-400'
                    : simState.throttleOn
                      ? 'bg-amber-400'
                      : 'bg-slate-500'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(3, (simState.inputRpm / spec.maxInputRpm) * 100)
                  )}%`,
                }}
              />
            </div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              {Math.round(simState.inputRpm)} RPM
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
