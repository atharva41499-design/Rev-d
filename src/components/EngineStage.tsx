import React, { Suspense, useEffect, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  SkipBack,
  SkipForward,
  Tag,
  X,
} from 'lucide-react';

const LazyEngine3DViewport = React.lazy(() => import('./Engine3DViewport'));
import {
  ENGINE_TECHNOLOGIES,
  EngineId,
  EngineSpec,
  EngineTechId,
  StrokePhase,
} from '../engines/catalog';
import { normalizeAngle, stepRpm } from '../engines/kinematics';
import { ParticlePool } from '../engines/particles';
import { renderEngineCanvas } from '../engines/renderers';
import { getTechBadgeLine } from '../engines/renderersTech';
import { EngineAudioSynth } from '../engines/audio';
import {
  EnginePresentationBundle,
  getPresentationDegPerSec,
  getStepAtAngle,
  getStepProgress,
} from '../engines/presentationCatalog';
import { CanvasHitRegion, hitTestRegions } from '../types/components';
import { RpmTachometer } from './RpmTachometer';

export interface SpeedPreset {
  id: string;
  label: string;
  scale: number;
}

export const SPEED_PRESETS: SpeedPreset[] = [
  { id: '1/60', label: '1/60×', scale: 1 / 60 },
  { id: '1/30', label: 'Slow-Mo 1/30', scale: 1 / 30 },
  { id: '1/10', label: '1/10×', scale: 1 / 10 },
  { id: '1/3', label: '1/3× Fast', scale: 1 / 3 },
];

export type PresentationSpeed = 0.5 | 1 | 2;
const PRESENTATION_SPEEDS: PresentationSpeed[] = [0.5, 1, 2];

interface EngineStageProps {
  spec: EngineSpec;
  engineId: EngineId;
  techId: EngineTechId;
  angleDeg: number;
  rpm: number;
  throttle: number;
  isPlaying: boolean;
  speedPreset: SpeedPreset;
  showLabels: boolean;
  liveSummary: {
    phase: StrokePhase;
    label: string;
    headline: string;
    explanation: string;
  };
  audioSynth: EngineAudioSynth;
  onSyncHud: (angleDeg: number, rpm: number) => void;
  onTogglePlay: () => void;
  onStepAngle: (deltaDeg: number) => void;
  onReset: () => void;
  onSelectSpeed: (preset: SpeedPreset) => void;
  onToggleLabels: () => void;
  onThrottleChange: (val: number) => void;
  selectedComponentId?: string | null;
  onSelectComponent?: (id: string | null) => void;
  // Interactive Engine Presentation Mode
  presentationBundle: EnginePresentationBundle;
  presentationActive: boolean;
  presentationStepIdx: number;
  presentationSpeed: PresentationSpeed;
  presentationJumpNonce: number;
  onStartPresentation: () => void;
  onExitPresentation: () => void;
  onSelectPresentationStep: (idx: number) => void;
  onRestartPresentation: () => void;
  onChangePresentationSpeed: (speed: PresentationSpeed) => void;
  onAutoAdvancePresentationStep: (idx: number) => void;
}

const PHASE_LEGEND: { phase: StrokePhase; label: string; dotClass: string }[] = [
  { phase: 'intake', label: 'Intake', dotClass: 'bg-sky-400' },
  { phase: 'compression', label: 'Compression', dotClass: 'bg-amber-400' },
  { phase: 'power', label: 'Ignition & Power', dotClass: 'bg-orange-500' },
  { phase: 'exhaust', label: 'Exhaust', dotClass: 'bg-rose-400' },
];

const PHASE_TEXT_ACCENT: Record<StrokePhase, string> = {
  intake: 'text-sky-300',
  compression: 'text-amber-300',
  power: 'text-orange-300',
  exhaust: 'text-rose-300',
};

const PHASE_DOT: Record<StrokePhase, string> = {
  intake: 'bg-sky-400',
  compression: 'bg-amber-400',
  power: 'bg-orange-500',
  exhaust: 'bg-rose-400',
};

export const EngineStage: React.FC<EngineStageProps> = ({
  spec,
  engineId,
  techId,
  angleDeg,
  rpm,
  throttle,
  isPlaying,
  speedPreset,
  showLabels,
  liveSummary,
  audioSynth,
  onSyncHud,
  onTogglePlay,
  onStepAngle,
  onReset,
  onSelectSpeed,
  onToggleLabels,
  onThrottleChange,
  selectedComponentId = null,
  onSelectComponent,
  presentationBundle,
  presentationActive,
  presentationStepIdx,
  presentationSpeed,
  presentationJumpNonce,
  onStartPresentation,
  onExitPresentation,
  onSelectPresentationStep,
  onRestartPresentation,
  onChangePresentationSpeed,
  onAutoAdvancePresentationStep,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticlePool>(new ParticlePool());
  const hitRegionsRef = useRef<CanvasHitRegion[]>([]);
  const [hoveredComponentId, setHoveredComponentId] = useState<string | null>(null);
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

  const techSpec = ENGINE_TECHNOLOGIES.find((t) => t.id === techId) ?? ENGINE_TECHNOLOGIES[0];
  const effectiveMaxRpm = Math.max(
    spec.idleRpm + 1500,
    Math.round(spec.maxRpm * techSpec.maxRpmMultiplier)
  );
  const effectiveRedlineRpm = Math.max(
    spec.idleRpm + 1000,
    Math.round(spec.redlineRpm * techSpec.maxRpmMultiplier)
  );

  // Mutable simulation state inside refs so RAF never tears down on HUD updates
  const simRef = useRef({
    engineId,
    techId,
    angleDeg,
    rpm,
    throttle,
    isPlaying,
    speedScale: speedPreset.scale,
    showLabels,
    idleRpm: spec.idleRpm,
    maxRpm: effectiveMaxRpm,
    cycleDegrees: spec.cycleDegrees,
    selectedComponentId,
    hoveredComponentId,
    presentationActive,
    presentationSteps: presentationBundle.steps,
    presentationStepIdx,
    presentationSpeed,
    isDiesel: presentationBundle.isDiesel,
    viewMode: '2d' as '2d' | '3d',
  });

  const onSyncHudRef = useRef(onSyncHud);
  onSyncHudRef.current = onSyncHud;

  const onAutoAdvanceStepRef = useRef(onAutoAdvancePresentationStep);
  onAutoAdvanceStepRef.current = onAutoAdvancePresentationStep;

  // Keep ref synced with prop changes
  useEffect(() => {
    if (simRef.current.engineId !== engineId) {
      particlesRef.current.clear();
    }
    simRef.current.engineId = engineId;
    simRef.current.techId = techId;
    simRef.current.idleRpm = spec.idleRpm;
    simRef.current.maxRpm = effectiveMaxRpm;
    simRef.current.cycleDegrees = spec.cycleDegrees;
  }, [engineId, techId, spec.idleRpm, effectiveMaxRpm, spec.cycleDegrees]);

  useEffect(() => {
    simRef.current.throttle = throttle;
  }, [throttle]);

  useEffect(() => {
    simRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    simRef.current.speedScale = speedPreset.scale;
  }, [speedPreset]);

  useEffect(() => {
    simRef.current.showLabels = showLabels;
  }, [showLabels]);

  useEffect(() => {
    simRef.current.selectedComponentId = selectedComponentId;
  }, [selectedComponentId]);

  useEffect(() => {
    simRef.current.hoveredComponentId = hoveredComponentId;
  }, [hoveredComponentId]);

  useEffect(() => {
    simRef.current.viewMode = viewMode;
    if (viewMode === '2d') {
      needsRedrawRef.current = true;
    }
  }, [viewMode]);

  useEffect(() => {
    simRef.current.presentationActive = presentationActive;
    simRef.current.presentationSteps = presentationBundle.steps;
    simRef.current.presentationStepIdx = presentationStepIdx;
    simRef.current.presentationSpeed = presentationSpeed;
    simRef.current.isDiesel = presentationBundle.isDiesel;
  }, [
    presentationActive,
    presentationBundle,
    presentationStepIdx,
    presentationSpeed,
  ]);

  // Explicit presentation step jumps (Start / Next / Prev / Restart / Timeline click)
  useEffect(() => {
    if (!presentationActive) return;
    const step = presentationBundle.steps[presentationStepIdx];
    if (!step) return;
    simRef.current.angleDeg = step.startAngleDeg;
    simRef.current.presentationStepIdx = presentationStepIdx;
    particlesRef.current.clear();
  }, [presentationJumpNonce, presentationActive, presentationStepIdx, presentationBundle.steps]);

  // When parent explicitly scrubs or jumps angle (e.g. while paused or clicking a phase)
  useEffect(() => {
    if (presentationActive) return;
    if (Math.abs(simRef.current.angleDeg - angleDeg) > 0.5 && !simRef.current.isPlaying) {
      simRef.current.angleDeg = angleDeg;
    } else if (Math.abs(simRef.current.angleDeg - angleDeg) > 25) {
      simRef.current.angleDeg = angleDeg;
      particlesRef.current.clear();
    }
  }, [angleDeg, presentationActive]);

  useEffect(() => {
    if (Math.abs(simRef.current.rpm - rpm) > 500 && simRef.current.throttle === 0) {
      simRef.current.rpm = rpm;
    }
  }, [rpm]);

  // Main animation & resize loop (mounted once)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;

    let needsRedraw = true;
    let lastRenderKey = '';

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

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = simRef.current;

      // Update RPM inertia
      const nextRpm = stepRpm(s.rpm, {
        idleRpm: s.idleRpm,
        maxRpm: s.maxRpm,
        throttle: s.presentationActive ? 0.12 : s.throttle,
        dtSec: dt,
      });
      const rpmChanged = Math.abs(nextRpm - s.rpm) >= 0.25;
      s.rpm = nextRpm;

      // Advance crank/rotor angle when playing
      if (s.isPlaying) {
        if (s.presentationActive) {
          const degPerSec = getPresentationDegPerSec(
            s.cycleDegrees,
            s.presentationSpeed
          );
          s.angleDeg = normalizeAngle(s.angleDeg + degPerSec * dt, s.cycleDegrees);
          if (s.viewMode === '2d') {
            particlesRef.current.step(dt * 0.9 * s.presentationSpeed);
          }

          const detectedIdx = getStepAtAngle(
            s.presentationSteps,
            s.angleDeg,
            s.cycleDegrees
          );
          if (detectedIdx !== s.presentationStepIdx) {
            s.presentationStepIdx = detectedIdx;
            onAutoAdvanceStepRef.current(detectedIdx);
          }
        } else {
          const degPerSec = (s.rpm / 60) * 360 * s.speedScale;
          s.angleDeg = normalizeAngle(s.angleDeg + degPerSec * dt, s.cycleDegrees);
          if (s.viewMode === '2d') {
            particlesRef.current.step(dt * Math.max(0.35, s.speedScale * 18));
          }
        }
      }

      if (s.viewMode === '2d') {
        const activePresStep = s.presentationActive
          ? s.presentationSteps[s.presentationStepIdx] ?? s.presentationSteps[0]
          : null;

        const renderKey = `${s.engineId}|${s.techId}|${s.angleDeg.toFixed(2)}|${Math.round(s.rpm)}|${s.throttle.toFixed(2)}|${s.showLabels}|${width}x${height}|${s.isPlaying}|${s.selectedComponentId ?? ''}|${s.hoveredComponentId ?? ''}|${s.presentationActive ? `p${s.presentationStepIdx}` : 'n'}`;
        if (s.isPlaying || needsRedraw || needsRedrawRef.current || rpmChanged || renderKey !== lastRenderKey) {
          renderEngineCanvas(ctx, width, height, {
            engineId: s.engineId,
            techId: s.techId,
            angleDeg: s.angleDeg,
            rpm: s.rpm,
            throttle: s.throttle,
            showLabels: s.presentationActive ? false : s.showLabels,
            particles: particlesRef.current,
            emitParticles: s.isPlaying,
            hitRegions: hitRegionsRef.current,
            selectedComponentId: s.selectedComponentId,
            hoveredComponentId: s.hoveredComponentId,
            presentation: activePresStep
              ? {
                  step: activePresStep,
                  progress: getStepProgress(activePresStep, s.angleDeg, s.cycleDegrees),
                  techId: s.techId,
                  isDiesel: s.isDiesel,
                }
              : null,
          });
          lastRenderKey = renderKey;
          needsRedraw = false;
          needsRedrawRef.current = false;
        }
      }

      audioSynth.update(s.engineId, s.rpm, s.throttle, s.isPlaying, dt, s.techId);

      // Sync React HUD at ~12Hz for smooth readout without 60Hz React churn
      if (now - lastHudSync > 80) {
        lastHudSync = now;
        onSyncHudRef.current(s.angleDeg, s.rpm);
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

  const techBadge = getTechBadgeLine(engineId, techId, throttle, rpm);
  const currentPresStep =
    presentationBundle.steps[presentationStepIdx] ?? presentationBundle.steps[0];

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const hit = hitTestRegions(hitRegionsRef.current, e.clientX - rect.left, e.clientY - rect.top);
    if (hit !== hoveredComponentId) {
      setHoveredComponentId(hit);
    }
  };

  const handleCanvasPointerLeave = () => {
    if (hoveredComponentId !== null) {
      setHoveredComponentId(null);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !onSelectComponent) return;
    const rect = canvas.getBoundingClientRect();
    const hit = hitTestRegions(hitRegionsRef.current, e.clientX - rect.left, e.clientY - rect.top);
    if (hit) {
      onSelectComponent(hit === selectedComponentId ? null : hit);
    } else if (selectedComponentId) {
      onSelectComponent(null);
    }
  };

  return (
    <section
      className="relative flex flex-col rounded-2xl border border-slate-800 bg-[#0B101A] overflow-hidden min-h-[480px] lg:min-h-[668px]"
      data-testid="engine-stage"
      data-engine={engineId}
      data-tech={techId}
      data-phase={liveSummary.phase}
      data-speed={speedPreset.id}
      data-view={viewMode}
      data-playing={isPlaying ? 'true' : 'false'}
      data-presentation={presentationActive ? 'true' : 'false'}
      data-rpm={Math.round(rpm)}
      data-throttle={Math.round(throttle * 100)}
    >
      {/* Top Stage Control Bar */}
      {presentationActive && currentPresStep ? (
        <div
          data-testid="presentation-controls-bar"
          className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-amber-500/30 bg-[#111827]/95 backdrop-blur-sm"
        >
          {/* Left: Step progress indicator + Step navigation */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="presentation-step-indicator"
              className="text-xs font-mono font-semibold tracking-wider text-amber-300 uppercase whitespace-nowrap shrink-0"
            >
              STEP {currentPresStep.stepNumber} OF {presentationBundle.steps.length} —{' '}
              {currentPresStep.title}
            </span>
          </div>

          {/* Right: Play/Pause, Prev, Next, Restart, Speed, Exit */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="pres-play-pause"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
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

            <button
              type="button"
              data-testid="pres-prev"
              onClick={() => onSelectPresentationStep(presentationStepIdx - 1)}
              aria-label="Previous step"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              data-testid="pres-next"
              onClick={() => onSelectPresentationStep(presentationStepIdx + 1)}
              aria-label="Next step"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="pres-restart"
              onClick={onRestartPresentation}
              aria-label="Restart presentation"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restart</span>
            </button>

            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
              {PRESENTATION_SPEEDS.map((spd) => {
                const active = presentationSpeed === spd;
                return (
                  <button
                    key={spd}
                    type="button"
                    data-testid={`pres-speed-${spd}`}
                    onClick={() => onChangePresentationSpeed(spd)}
                    className={`px-2 py-1 rounded-md text-xs font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      active
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {spd}×
                  </button>
                );
              })}
            </div>

            <div
              data-testid="engine-view-toggle"
              role="group"
              aria-label="Stage view mode"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-700/80"
            >
              <button
                type="button"
                data-testid="engine-view-2d"
                aria-pressed={viewMode === '2d'}
                onClick={() => setViewMode('2d')}
                className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  viewMode === '2d'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                2D
              </button>
              <button
                type="button"
                data-testid="engine-view-3d"
                aria-pressed={viewMode === '3d'}
                onClick={() => setViewMode('3d')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  viewMode === '3d'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Box className="w-3 h-3" aria-hidden="true" />
                <span>3D Preview</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="pres-exit"
              onClick={onExitPresentation}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-400"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/80 bg-[#0D131F]/85 backdrop-blur-sm">
          {/* Left: Playback & Slow-Mo Speed Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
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
                onClick={() => onStepAngle(-15)}
                aria-label="Step backward 15 degrees"
                title="Step backward 15°"
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onStepAngle(15)}
                aria-label="Step forward 15 degrees"
                title="Step forward 15°"
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div ref={speedMenuRef} className="relative">
              <button
                type="button"
                data-testid="engine-speed-dropdown"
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

          {/* Right: 2D / 3D Preview Toggle, Run Presentation, Part Labels & Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              data-testid="engine-view-toggle"
              role="group"
              aria-label="Stage view mode"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-700/80"
            >
              <button
                type="button"
                data-testid="engine-view-2d"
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
                data-testid="engine-view-3d"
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

            <button
              type="button"
              data-testid="run-presentation-btn"
              onClick={onStartPresentation}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E5A93C] hover:bg-[#F0B84E] text-slate-950 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Run Presentation</span>
            </button>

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
              aria-label="Reset simulation"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}

      {/* Slim Stage Caption Strip (fixed height so fast phase transitions never cause layout bounce) */}
      <div className="flex items-center justify-between gap-3 h-12 px-4 border-b border-slate-800/60 bg-[#0B101A]/95 overflow-hidden">
        {presentationActive && currentPresStep ? (
          <>
            <p className="text-xs font-mono font-semibold tracking-wide text-amber-200 leading-snug line-clamp-2 min-w-0 flex-1">
              STEP {currentPresStep.stepNumber} OF {presentationBundle.steps.length} ·{' '}
              {currentPresStep.title.toUpperCase()}
            </p>
            <p className="text-[11px] font-mono text-sky-300 shrink-0 whitespace-nowrap">
              {presentationBundle.fuelLabel}
            </p>
          </>
        ) : (
          <>
            <p className="text-xs font-mono font-semibold tracking-wide text-amber-200 leading-snug line-clamp-2 min-w-0 flex-1">
              {liveSummary.headline}
            </p>
            {techBadge && (
              <p className="text-[11px] font-mono text-sky-300 shrink-0 whitespace-nowrap truncate max-w-[46%] sm:max-w-none">
                {techBadge}
              </p>
            )}
          </>
        )}
      </div>

      {/* Interactive Cutaway Canvas / Optional 3D Preview Area — Clear Open Stage */}
      <div ref={containerRef} className="relative flex-1 w-full min-h-[380px] lg:min-h-[480px]">
        <canvas
          ref={canvasRef}
          data-testid="engine-canvas"
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          onClick={handleCanvasClick}
          className={`${
            viewMode === '3d' ? 'hidden' : 'block'
          } absolute inset-0 w-full h-full ${hoveredComponentId ? 'cursor-pointer' : 'cursor-default'}`}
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
              <LazyEngine3DViewport engineId={engineId} techId={techId} liveRef={simRef} />
            </Suspense>
          </div>
        )}
      </div>

      {/* Presentation Documentary Narrative Deck */}
      {presentationActive && currentPresStep ? (
        <div
          data-testid="presentation-narrative-deck"
          className="border-t border-slate-800 bg-[#0D131F]/95 px-4 py-4 flex flex-col gap-3"
        >
          {/* Interactive Step Progress Rail */}
          <div className="flex flex-wrap items-center gap-1.5">
            {presentationBundle.steps.map((step, idx) => {
              const isCurrent = idx === presentationStepIdx;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onSelectPresentationStep(idx)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    isCurrent
                      ? 'border-amber-400/70 bg-amber-500/15 text-slate-50'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-sm ${PHASE_DOT[step.phase]}`} aria-hidden="true" />
                  <span>
                    {step.stepNumber}. {step.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Layered Infotainment Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#0B101A]/90 p-3 flex flex-col gap-1">
              <span
                className={`text-[11px] font-mono uppercase tracking-wider font-semibold ${PHASE_TEXT_ACCENT[currentPresStep.phase]}`}
              >
                What&apos;s Happening?
              </span>
              <p className="text-xs sm:text-[13px] text-slate-100 leading-relaxed">
                {currentPresStep.whatsHappening}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B101A]/90 p-3 flex flex-col gap-1">
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-sky-300">
                The Mechanics
              </span>
              <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                {currentPresStep.theMechanics}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B101A]/90 p-3 flex flex-col gap-1">
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-amber-300">
                Did You Know?
              </span>
              <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                {currentPresStep.didYouKnow}
              </p>
            </div>
          </div>

          {/* Architecture Fuel & Ignition Reference Line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 pt-0.5">
            <span>
              Fuel: <strong className="text-slate-200 font-medium">{presentationBundle.fuelLabel}</strong>
            </span>
            <span>
              Ignition:{' '}
              <strong className="text-slate-200 font-medium">{presentationBundle.ignitionLabel}</strong>
            </span>
          </div>
        </div>
      ) : (
        /* Clean Docked Legend + RPM Tachometer Bar (below the canvas so cutaway has clear space) */
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 border-t border-slate-800/80 bg-[#0D131F]/95">
          <div className="grid grid-cols-2 sm:flex sm:flex-col gap-x-5 gap-y-1.5">
            {PHASE_LEGEND.map((item) => {
              const isActive = liveSummary.phase === item.phase;
              const legendLabel = spec.customPhaseLabels?.[item.phase] ?? item.label;
              return (
                <div
                  key={item.phase}
                  className={`flex items-center gap-2 text-xs ${
                    isActive ? 'text-slate-100 font-semibold' : 'text-slate-400'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-sm ${item.dotClass}`} aria-hidden="true" />
                  <span>{legendLabel}</span>
                </div>
              );
            })}
          </div>
          <RpmTachometer
            rpm={rpm}
            idleRpm={spec.idleRpm}
            redlineRpm={effectiveRedlineRpm}
            maxRpm={effectiveMaxRpm}
            throttle={throttle}
            onThrottleChange={onThrottleChange}
          />
        </div>
      )}
    </section>
  );
};
