import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Pause, Play, RotateCcw, SkipBack, SkipForward, Tag, Zap } from 'lucide-react';
import { SPEED_PRESETS, SpeedPreset } from './EngineStage';
import { TransmissionId, TransmissionSpec } from '../transmissions/catalog';
import {
  AmtGear,
  AutoRange,
  DctGear,
  getTransmissionHeadline,
  ManualGear,
  stepTransmissionKinematics,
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
  const speedMenuRef = useRef<HTMLDivElement | null>(null);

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
  const flagsRef = useRef({
    isPlaying,
    speedScale: speedPreset.scale,
    showLabels,
    selectedComponentId,
    hoveredComponentId,
  });

  const onSyncRef = useRef(onSyncState);
  onSyncRef.current = onSyncState;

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

  // Apply external state changes (transmission switch, gear/clutch/ratio changes, manual step, reset)
  useEffect(() => {
    simRef.current = {
      ...simState,
      // Preserve live animated shaft angles when user tweaks controls on the same transmission
      inputAngleRad:
        simRef.current.id === simState.id ? simRef.current.inputAngleRad : simState.inputAngleRad,
      counterAngleRad:
        simRef.current.id === simState.id ? simRef.current.counterAngleRad : simState.counterAngleRad,
      outputAngleRad:
        simRef.current.id === simState.id ? simRef.current.outputAngleRad : simState.outputAngleRad,
      autoSunAngleRad:
        simRef.current.id === simState.id ? simRef.current.autoSunAngleRad : simState.autoSunAngleRad,
      autoCarrierAngleRad:
        simRef.current.id === simState.id ? simRef.current.autoCarrierAngleRad : simState.autoCarrierAngleRad,
      autoRingAngleRad:
        simRef.current.id === simState.id ? simRef.current.autoRingAngleRad : simState.autoRingAngleRad,
      autoPlanetSpinRad:
        simRef.current.id === simState.id ? simRef.current.autoPlanetSpinRad : simState.autoPlanetSpinRad,
      cvtBeltOffset:
        simRef.current.id === simState.id ? simRef.current.cvtBeltOffset : simState.cvtBeltOffset,
      evInterAngleRad:
        simRef.current.id === simState.id ? simRef.current.evInterAngleRad : simState.evInterAngleRad,
      manualSync12:
        simRef.current.id === simState.id ? simRef.current.manualSync12 : simState.manualSync12,
      manualSync34:
        simRef.current.id === simState.id ? simRef.current.manualSync34 : simState.manualSync34,
      manualSyncRev:
        simRef.current.id === simState.id ? simRef.current.manualSyncRev : simState.manualSyncRev,
      dctClutchA:
        simRef.current.id === simState.id ? simRef.current.dctClutchA : simState.dctClutchA,
      dctClutchB:
        simRef.current.id === simState.id ? simRef.current.dctClutchB : simState.dctClutchB,
      dctShiftTimer:
        simRef.current.id === simState.id ? simRef.current.dctShiftTimer : simState.dctShiftTimer,
      amtPhase:
        simRef.current.id === simState.id ? simRef.current.amtPhase : simState.amtPhase,
      amtPhaseTimer:
        simRef.current.id === simState.id ? simRef.current.amtPhaseTimer : simState.amtPhaseTimer,
      amtClutchClamp:
        simRef.current.id === simState.id ? simRef.current.amtClutchClamp : simState.amtClutchClamp,
      amtSyncPos:
        simRef.current.id === simState.id ? simRef.current.amtSyncPos : simState.amtSyncPos,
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
    let lastKey = '';

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const flags = flagsRef.current;
      if (flags.isPlaying) {
        simRef.current = stepTransmissionKinematics(simRef.current, dt, flags.speedScale);
      }

      const s = simRef.current;
      const key = `${s.id}|${s.inputAngleRad.toFixed(2)}|${s.outputAngleRad.toFixed(2)}|${s.cvtRatio.toFixed(2)}|${s.manualGear}|${s.manualClutchEngaged}|${s.autoRange}|${s.autoGear}|${s.dctGear}|${s.dctTargetGear}|${s.amtGear}|${s.amtPhase}|${s.evRegen}|${flags.showLabels}|${width}x${height}|${flags.selectedComponentId ?? ''}|${flags.hoveredComponentId ?? ''}`;
      if (flags.isPlaying || needsRedraw || key !== lastKey) {
        renderTransmissionCanvas(ctx, width, height, s, flags.showLabels, {
          hitRegions: hitRegionsRef.current,
          selectedComponentId: flags.selectedComponentId,
          hoveredComponentId: flags.hoveredComponentId,
        });
        lastKey = key;
        needsRedraw = false;
      }

      audioSynth.update(s, flags.isPlaying, s.id);

      if (now - lastHudSync > 90) {
        lastHudSync = now;
        onSyncRef.current({ ...s });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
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

      {/* Cutaway Canvas Area */}
      <div ref={containerRef} className="relative flex-1 w-full min-h-[360px] md:min-h-[440px]">
        <canvas
          ref={canvasRef}
          data-testid="transmission-canvas"
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={handleCanvasPointerLeave}
          onClick={handleCanvasClick}
          className={`block w-full h-full ${hoveredComponentId ? 'cursor-pointer' : 'cursor-default'}`}
        />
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
              <span className="text-slate-400 mr-1.5">INPUT</span>
              <span className="text-sky-300 font-semibold">{Math.round(simState.inputRpm)} RPM</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">RATIO</span>
              <span className="text-amber-300 font-semibold">{ratioDisplay}</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">OUTPUT</span>
              <span className="text-slate-100 font-semibold">{Math.round(simState.outputRpm)} RPM</span>
            </div>
          </div>
        </div>

        {/* Input / Motor RPM Slider */}
        <div className="flex items-center gap-3">
          <label
            htmlFor="tx-input-rpm"
            className="text-xs font-medium text-slate-300 whitespace-nowrap shrink-0"
          >
            {simState.id === 'ev_drive' ? 'Motor Speed' : 'Input Shaft Speed'}
          </label>
          <input
            id="tx-input-rpm"
            type="range"
            min={spec.minInputRpm}
            max={spec.maxInputRpm}
            step={50}
            value={Math.round(simState.inputRpm)}
            onChange={(e) => onUpdateControl({ inputRpm: Number(e.target.value) })}
            className="engine-slider flex-1"
          />
          <span className="text-xs font-mono text-slate-300 tabular-nums w-20 text-right">
            {Math.round(simState.inputRpm)} RPM
          </span>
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
      <div className="flex items-center gap-3 min-w-[260px]">
        <label htmlFor="cvt-ratio-slider" className="text-xs font-medium text-sky-300 whitespace-nowrap">
          Target Pulley Ratio
        </label>
        <input
          id="cvt-ratio-slider"
          type="range"
          min={0.48}
          max={2.6}
          step={0.02}
          value={s.cvtRatio}
          onChange={(e) => onUpdateControl({ cvtRatio: Number(e.target.value) })}
          data-testid="cvt-ratio-slider"
          className="engine-slider w-40 sm:w-52"
        />
        <span className="text-xs font-mono text-amber-300 tabular-nums">
          {s.cvtRatio.toFixed(2)}:1
        </span>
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
