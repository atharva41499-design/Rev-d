import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Tag } from 'lucide-react';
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
}

const PHASE_LEGEND: { phase: StrokePhase; label: string; dotClass: string }[] = [
  { phase: 'intake', label: 'Intake', dotClass: 'bg-sky-400' },
  { phase: 'compression', label: 'Compression', dotClass: 'bg-amber-400' },
  { phase: 'power', label: 'Ignition & Power', dotClass: 'bg-orange-500' },
  { phase: 'exhaust', label: 'Exhaust', dotClass: 'bg-rose-400' },
];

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
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<ParticlePool>(new ParticlePool());
  const hitRegionsRef = useRef<CanvasHitRegion[]>([]);
  const [hoveredComponentId, setHoveredComponentId] = useState<string | null>(null);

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
  });

  const onSyncHudRef = useRef(onSyncHud);
  onSyncHudRef.current = onSyncHud;

  // Keep ref synced with prop changes (engine switch, tech switch, pause, manual scrub/jump)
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

  // When parent explicitly scrubs or jumps angle (e.g. while paused or clicking a phase)
  useEffect(() => {
    if (Math.abs(simRef.current.angleDeg - angleDeg) > 0.5 && !simRef.current.isPlaying) {
      simRef.current.angleDeg = angleDeg;
    } else if (Math.abs(simRef.current.angleDeg - angleDeg) > 25) {
      // Explicit phase jump while playing
      simRef.current.angleDeg = angleDeg;
      particlesRef.current.clear();
    }
  }, [angleDeg]);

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

    const resize = () => {
      if (!container || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsRedraw = true;
    };
    resize();

    const ro = new ResizeObserver(resize);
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
        throttle: s.throttle,
        dtSec: dt,
      });
      const rpmChanged = Math.abs(nextRpm - s.rpm) >= 0.25;
      s.rpm = nextRpm;

      // Advance crank/rotor angle when playing
      if (s.isPlaying) {
        const degPerSec = (s.rpm / 60) * 360 * s.speedScale;
        s.angleDeg = normalizeAngle(s.angleDeg + degPerSec * dt, s.cycleDegrees);
        particlesRef.current.step(dt * Math.max(0.35, s.speedScale * 18));
      }

      const renderKey = `${s.engineId}|${s.techId}|${s.angleDeg.toFixed(2)}|${Math.round(s.rpm)}|${s.throttle.toFixed(2)}|${s.showLabels}|${width}x${height}|${s.isPlaying}|${s.selectedComponentId ?? ''}|${s.hoveredComponentId ?? ''}`;
      if (s.isPlaying || needsRedraw || rpmChanged || renderKey !== lastRenderKey) {
        renderEngineCanvas(ctx, width, height, {
          engineId: s.engineId,
          techId: s.techId,
          angleDeg: s.angleDeg,
          rpm: s.rpm,
          throttle: s.throttle,
          showLabels: s.showLabels,
          particles: particlesRef.current,
          emitParticles: s.isPlaying,
          hitRegions: hitRegionsRef.current,
          selectedComponentId: s.selectedComponentId,
          hoveredComponentId: s.hoveredComponentId,
        });
        lastRenderKey = renderKey;
        needsRedraw = false;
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
      ro.disconnect();
    };
  }, [audioSynth]);

  const techBadge = getTechBadgeLine(engineId, techId, throttle, rpm);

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
      data-playing={isPlaying ? 'true' : 'false'}
      data-rpm={Math.round(rpm)}
      data-throttle={Math.round(throttle * 100)}
    >
      {/* Top Stage Control Bar */}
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

          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            {SPEED_PRESETS.map((preset) => {
              const active = preset.id === speedPreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectSpeed(preset)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Part Labels & Reset */}
        <div className="flex items-center gap-2">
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

      {/* Interactive Cutaway Canvas Area */}
      <div ref={containerRef} className="relative flex-1 w-full min-h-[360px] md:min-h-[450px]">
        <canvas
          ref={canvasRef}
          data-testid="engine-canvas"
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          onClick={handleCanvasClick}
          className={`block w-full h-full ${hoveredComponentId ? 'cursor-pointer' : 'cursor-default'}`}
        />

        {/* Floating Stage Banner Callout (Honoring the reel's framed caption) */}
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-10 w-[min(92%,480px)] flex flex-col items-center gap-1">
          <div className="px-4 py-1.5 rounded-lg bg-[#0D131F]/90 border border-amber-400/50 text-center shadow-lg">
            <p className="text-xs sm:text-sm font-mono font-semibold tracking-wide text-amber-200">
              {liveSummary.headline}
            </p>
            {techBadge && (
              <p className="text-[11px] font-mono text-sky-300 mt-0.5">{techBadge}</p>
            )}
          </div>
        </div>

        {/* Bottom-Left Thermodynamic Color Legend */}
        <div className="hidden sm:flex flex-col gap-1.5 absolute bottom-4 left-4 z-10 px-3 py-2.5 rounded-xl bg-[#0D131F]/90 border border-slate-800/90 backdrop-blur-sm">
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

        {/* Bottom-Right Interactive RPM Tachometer (desktop overlay; mobile docked below) */}
        <div className="hidden md:block absolute bottom-4 right-4 z-10">
          <RpmTachometer
            rpm={rpm}
            idleRpm={spec.idleRpm}
            redlineRpm={effectiveRedlineRpm}
            maxRpm={effectiveMaxRpm}
            throttle={throttle}
            onThrottleChange={onThrottleChange}
          />
        </div>
      </div>

      {/* Mobile Docked Legend + RPM Tachometer */}
      <div className="md:hidden flex flex-col items-center gap-3 px-4 py-3 border-t border-slate-800/80 bg-[#0D131F]/90">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {PHASE_LEGEND.map((item) => {
            const isActive = liveSummary.phase === item.phase;
            const legendLabel = spec.customPhaseLabels?.[item.phase] ?? item.label;
            return (
              <div
                key={item.phase}
                className={`flex items-center gap-1.5 text-xs ${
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
    </section>
  );
};
