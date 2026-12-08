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

const LazyTransmission3DViewport = React.lazy(() => import('./Transmission3DViewport'));
import { TransmissionId, TransmissionSpec } from '../transmissions/catalog';
import {
  AmtGear,
  AutoRange,
  DctGear,
  getTransmissionHeadline,
  ManualGear,
  stepTransmissionWithDrivetrain,
  TransmissionSimState,
} from '../transmissions/kinematics';
import { renderTransmissionCanvas } from '../transmissions/renderers';
import { TransmissionAudioSynth } from '../transmissions/audio';
import { CanvasHitRegion, hitTestRegions } from '../types/components';

interface TransmissionStageProps {
  spec: TransmissionSpec;
  simState: TransmissionSimState;
  isPlaying: boolean;
  speedPreset: SpeedPreset;
  showLabels: boolean;
  audioSynth: TransmissionAudioSynth;
  onSyncState: (next: TransmissionSimState) => void;
  onTogglePlay: () => void;
  onStepForward: (dir: 1 | -1) => void;
  onReset: () => void;
  onSelectSpeed: (preset: SpeedPreset) => void;
  onToggleLabels: () => void;
  onUpdateControl: (patch: Partial<TransmissionSimState>) => void;
  selectedComponentId?: string | null;
  onSelectComponent?: (id: string | null) => void;
}

export const TransmissionStage: React.FC<TransmissionStageProps> = ({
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

  const simRef = useRef<TransmissionSimState>(simState);
  const lastEmittedRef = useRef<TransmissionSimState | null>(null);
  const flagsRef = useRef({
    isPlaying,
    speedScale: speedPreset.scale,
    showLabels,
    selectedComponentId,
    hoveredComponentId,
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
    flagsRef.current.viewMode = viewMode;
    if (viewMode === '2d') {
      needsRedrawRef.current = true;
    }
  }, [viewMode]);

  // Spacebar shortcut toggles Throttle ON/OFF cleanly while shifting gears with the mouse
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

  // Apply external state changes (transmission switch, gear/clutch/throttle/brake changes, reset, paused step)
  useEffect(() => {
    if (simState === lastEmittedRef.current) {
      return;
    }

    const isSameTx = simRef.current.id === simState.id;
    const isReset =
      isSameTx &&
      simState.inputAngleRad === 0 &&
      simState.outputAngleRad === 0 &&
      simRef.current.inputAngleRad !== 0;

    if (!isSameTx || isReset || !flagsRef.current.isPlaying) {
      simRef.current = { ...simState };
      return;
    }

    // Live control tweak while running: preserve real-time wheel momentum, RPM, and shaft angles
    simRef.current = {
      ...simRef.current,
      throttleOn: simState.throttleOn,
      brakeOn: simState.brakeOn,
      manualGear: simState.manualGear,
      manualClutchEngaged: simState.manualClutchEngaged,
      autoRange: simState.autoRange,
      dctTargetGear: simState.dctTargetGear,
      amtTargetGear: simState.amtTargetGear,
      evRegen: simState.evRegen,
      cvtAutoRatio: simState.cvtAutoRatio,
      cvtRatio: simState.cvtAutoRatio ? simRef.current.cvtRatio : simState.cvtRatio,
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
        simRef.current = stepTransmissionWithDrivetrain(simRef.current, dt, flags.speedScale);
      }

      const s = simRef.current;
      if (flags.viewMode === '2d') {
        const key = `${s.id}|${s.inputAngleRad.toFixed(2)}|${s.outputAngleRad.toFixed(2)}|${s.cvtRatio.toFixed(2)}|${s.manualGear}|${s.manualClutchEngaged}|${s.autoRange}|${s.autoGear}|${s.dctGear}|${s.dctTargetGear}|${s.amtGear}|${s.amtPhase}|${s.evRegen}|${s.throttleOn}|${flags.showLabels}|${width}x${height}|${flags.selectedComponentId ?? ''}|${flags.hoveredComponentId ?? ''}`;
        if (flags.isPlaying || needsRedraw || needsRedrawRef.current || key !== lastKey) {
          renderTransmissionCanvas(ctx, width, height, s, flags.showLabels, {
            hitRegions: hitRegionsRef.current,
            selectedComponentId: flags.selectedComponentId,
            hoveredComponentId: flags.hoveredComponentId,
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

  const headline = getTransmissionHeadline(simState);
  const ratioDisplay =
    simState.effectiveRatio === 0
      ? 'DISENGAGED'
      : `${simState.effectiveRatio < 0 ? '-' : ''}${Math.abs(simState.effectiveRatio).toFixed(2)}:1`;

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
      className="relative flex flex-col rounded-2xl border border-slate-800 bg-[#0B101A] overflow-hidden min-h-[540px] lg:min-h-[668px]"
      data-testid="transmission-stage"
      data-transmission={simState.id}
      data-view={viewMode}
      data-playing={isPlaying ? 'true' : 'false'}
      data-ratio={ratioDisplay}
      data-output-rpm={Math.round(simState.outputRpm)}
    >
      {/* Top Stage Control Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/80 bg-[#0D131F]/85 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause transmission simulation' : 'Play transmission simulation'}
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
              data-testid="tx-speed-dropdown"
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
            data-testid="tx-view-toggle"
            role="group"
            aria-label="Transmission view mode"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-700/80"
          >
            <button
              type="button"
              data-testid="tx-view-2d"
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
              data-testid="tx-view-3d"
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
            aria-label="Reset transmission simulation"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Slim Caption Strip above the cutaway canvas (fixed height prevents layout shift) */}
      <div className="flex items-center h-11 px-4 border-b border-slate-800/60 bg-[#0B101A]/95 overflow-hidden">
        <p className="text-xs font-mono font-semibold tracking-wide text-amber-200 leading-snug line-clamp-2 min-w-0">
          {headline}
        </p>
      </div>

      {/* Cutaway Canvas / Optional 3D Preview Area */}
      <div ref={containerRef} className="relative flex-1 w-full min-h-[360px] md:min-h-[440px]">
        <canvas
          ref={canvasRef}
          data-testid="transmission-canvas"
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
              <LazyTransmission3DViewport transmissionId={simState.id} simRef={simRef} />
            </Suspense>
          </div>
        )}
      </div>

      {/* Bottom Interactive Transmission Control Deck */}
      <div className="flex flex-col gap-3 px-4 py-3.5 border-t border-slate-800/90 bg-[#0D131F]/95">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Specific Mechanism Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {renderGearControls(simState.id, simState, onUpdateControl)}
          </div>

          {/* Live Telemetry Readout */}
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <div>
              <span className="text-slate-400 mr-1.5">{simState.id === 'ev_drive' ? 'MOTOR' : 'ENGINE'}</span>
              <span
                className={`font-semibold ${
                  simState.revLimiterCut > 0 ? 'text-rose-400' : 'text-sky-300'
                }`}
              >
                {Math.round(simState.inputRpm)} RPM
              </span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">RATIO</span>
              <span className="text-amber-300 font-semibold">{ratioDisplay}</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">WHEEL</span>
              <span className="text-slate-100 font-semibold">{Math.round(simState.outputRpm)} RPM</span>
            </div>
          </div>
        </div>

        {/* Interactive Throttle ON/OFF, Brake & Live Tachometer Gauge */}
        <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-800/70">
          <button
            type="button"
            data-testid="tx-throttle-btn"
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
            data-testid="tx-brake-btn"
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

          {/* Compact Live Tachometer / Motor RPM Bar */}
          <div className="flex-1 min-w-[180px] flex items-center gap-2.5">
            <div
              className="relative flex-1 h-3 rounded-md bg-slate-900 border border-slate-800 overflow-hidden"
              aria-label="Live input RPM gauge"
            >
              <div
                className="absolute right-0 top-0 bottom-0 w-[10%] bg-rose-500/20 border-l border-rose-500/40"
                aria-hidden="true"
              />
              <div
                className={`h-full transition-[width] duration-75 ${
                  simState.inputRpm >= spec.maxInputRpm * 0.88
                    ? 'bg-rose-500'
                    : simState.throttleOn
                      ? 'bg-amber-400'
                      : 'bg-sky-400'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(2, (simState.inputRpm / spec.maxInputRpm) * 100)
                  )}%`,
                }}
              />
            </div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0">
              {Math.round(simState.inputRpm)} / {spec.maxInputRpm}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

function renderGearControls(
  id: TransmissionId,
  s: TransmissionSimState,
  onUpdateControl: (patch: Partial<TransmissionSimState>) => void
) {
  if (id === 'manual') {
    const gears: ManualGear[] = ['R', 'N', '1', '2', '3', '4'];
    return (
      <>
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          {gears.map((g) => {
            const active = s.manualGear === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onUpdateControl({ manualGear: g })}
                data-testid={`mt-gear-${g}`}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  active
                    ? g === 'R'
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-400/60'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onUpdateControl({ manualClutchEngaged: !s.manualClutchEngaged })}
          aria-pressed={!s.manualClutchEngaged}
          data-testid="mt-clutch-btn"
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
            s.manualClutchEngaged
              ? 'bg-sky-500/15 text-sky-200 border-sky-400/50 hover:bg-sky-500/25'
              : 'bg-rose-500/20 text-rose-200 border-rose-400/60 hover:bg-rose-500/30'
          }`}
        >
          {s.manualClutchEngaged ? 'Clutch: Engaged (Press to Disengage)' : 'Clutch: Pressed (Disengaged)'}
        </button>
      </>
    );
  }

  if (id === 'automatic') {
    const ranges: AutoRange[] = ['P', 'R', 'N', 'D'];
    return (
      <>
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          {ranges.map((r) => {
            const active = s.autoRange === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => onUpdateControl({ autoRange: r })}
                data-testid={`at-range-${r}`}
                className={`px-3 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  active
                    ? r === 'R'
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-400/60'
                      : r === 'P'
                        ? 'bg-slate-700 text-slate-100 border border-slate-500'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
        {s.autoRange === 'D' && (
          <span className="text-xs font-mono text-slate-300">
            Auto Shift: Gear {s.autoGear} {s.autoConverterLockup ? '· TCC Lockup' : '· Converter Slip'}
          </span>
        )}
      </>
    );
  }

  if (id === 'dct') {
    const gears: DctGear[] = [1, 2, 3, 4, 5, 6];
    return (
      <>
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          {gears.map((g) => {
            const active = s.dctTargetGear === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onUpdateControl({ dctTargetGear: g })}
                data-testid={`dct-gear-${g}`}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-slate-300 tabular-nums">
          Clutch A {Math.round(s.dctClutchA * 100)}% · Clutch B {Math.round(s.dctClutchB * 100)}%
        </span>
      </>
    );
  }

  if (id === 'cvt') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onUpdateControl({ cvtAutoRatio: !s.cvtAutoRatio })}
          aria-pressed={s.cvtAutoRatio}
          data-testid="cvt-auto-ratio-btn"
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
            s.cvtAutoRatio
              ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          {s.cvtAutoRatio ? 'Auto Variator: ON' : 'Manual Ratio'}
        </button>
        <div className="flex items-center gap-2.5">
          <label htmlFor="cvt-ratio-slider" className="text-xs font-medium text-sky-300 whitespace-nowrap">
            Pulley Ratio
          </label>
          <input
            id="cvt-ratio-slider"
            type="range"
            min={0.48}
            max={2.6}
            step={0.02}
            value={s.cvtRatio}
            onChange={(e) =>
              onUpdateControl({ cvtRatio: Number(e.target.value), cvtAutoRatio: false })
            }
            data-testid="cvt-ratio-slider"
            className="engine-slider w-36 sm:w-44"
          />
          <span className="text-xs font-mono text-amber-300 tabular-nums w-12">
            {s.cvtRatio.toFixed(2)}:1
          </span>
        </div>
      </div>
    );
  }

  if (id === 'amt') {
    const gears: AmtGear[] = ['R', 'N', '1', '2', '3', '4', '5'];
    return (
      <>
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          {gears.map((g) => {
            const active = s.amtTargetGear === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onUpdateControl({ amtTargetGear: g })}
                data-testid={`amt-gear-${g}`}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  active
                    ? g === 'R'
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-400/60'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-sky-300 capitalize">
          Actuator: {s.amtPhase}
        </span>
      </>
    );
  }

  // EV Single-Speed
  return (
    <button
      type="button"
      onClick={() => onUpdateControl({ evRegen: !s.evRegen })}
      aria-pressed={s.evRegen}
      data-testid="ev-regen-btn"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
        s.evRegen
          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60 hover:bg-emerald-500/30'
          : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
      }`}
    >
      <Zap className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{s.evRegen ? 'Regen Braking: ON (Charging)' : 'Drive Torque (Toggle Regen)'}</span>
    </button>
  );
}
