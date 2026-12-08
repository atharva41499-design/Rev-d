import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { SPEED_PRESETS, SpeedPreset } from './EngineStage';
import { TRANSMISSION_CATALOG, TransmissionId, getTransmissionSpec } from '../transmissions/catalog';
import {
  createInitialTransmissionState,
  TransmissionSimState,
} from '../transmissions/kinematics';
import { TransmissionAudioSynth } from '../transmissions/audio';
import { TransmissionStage } from './TransmissionStage';
import { TransmissionGuidePanel } from './TransmissionGuidePanel';

interface TransmissionLabProps {
  selectedId: TransmissionId;
  simState: TransmissionSimState;
  isPlaying: boolean;
  speedPreset: SpeedPreset;
  showLabels: boolean;
  audioSynth: TransmissionAudioSynth;
  onSelectTransmission: (id: TransmissionId) => void;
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

export const TransmissionLab: React.FC<TransmissionLabProps> = ({
  selectedId,
  simState,
  isPlaying,
  speedPreset,
  showLabels,
  audioSynth,
  onSelectTransmission,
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
  const spec = getTransmissionSpec(selectedId);
  const [menuOpen, setMenuOpen] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <div data-testid="transmission-lab">
      {/* Compact Transmission Dropdown Bar */}
      <div
        ref={barRef}
        className="relative z-30 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#0D131F]/90 px-4 py-2.5"
      >
        <div className="relative">
          <button
            type="button"
            data-testid="tx-selector-dropdown"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
              menuOpen
                ? 'border-amber-400/70 bg-slate-800/95 text-slate-50'
                : 'border-slate-700/80 bg-slate-900/90 hover:border-slate-600 text-slate-100'
            }`}
          >
            <div className="flex items-baseline gap-2 whitespace-nowrap">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Transmission
              </span>
              <span className="text-xs sm:text-sm font-semibold text-amber-200">
                {spec.name}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                menuOpen ? 'rotate-180 text-amber-300' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {menuOpen && (
            <div
              role="listbox"
              aria-label="Select transmission architecture"
              className="absolute left-0 top-full mt-2 w-[min(90vw,340px)] rounded-2xl border border-slate-700 bg-[#0D131F] p-2 shadow-2xl flex flex-col gap-1"
            >
              {TRANSMISSION_CATALOG.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    data-testid={`tx-tab-${item.id}`}
                    onClick={() => {
                      onSelectTransmission(item.id);
                      setMenuOpen(false);
                    }}
                    className={`flex items-start justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-amber-500/15 text-amber-100'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-xs font-semibold">{item.name}</span>
                      <span className="text-[11px] text-slate-400 leading-snug">
                        {item.shortName}
                      </span>
                    </div>
                    {active && (
                      <Check className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs font-mono text-slate-400 whitespace-nowrap">
          <span>{spec.shortName}</span>
          <span aria-hidden="true">·</span>
          <span>Click any gear or shaft to inspect</span>
        </div>
      </div>

      {/* Matching Two-Zone Stage + Educational Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <TransmissionStage
            spec={spec}
            simState={simState}
            isPlaying={isPlaying}
            speedPreset={speedPreset}
            showLabels={showLabels}
            audioSynth={audioSynth}
            onSyncState={onSyncState}
            onTogglePlay={onTogglePlay}
            onStepForward={onStepForward}
            onReset={onReset}
            onSelectSpeed={onSelectSpeed}
            onToggleLabels={onToggleLabels}
            onUpdateControl={onUpdateControl}
            selectedComponentId={selectedComponentId}
            onSelectComponent={onSelectComponent}
          />
        </div>
        <div className="lg:col-span-4">
          <TransmissionGuidePanel
            spec={spec}
            simState={simState}
            selectedComponentId={selectedComponentId}
            onSelectComponent={onSelectComponent}
          />
        </div>
      </div>
    </div>
  );
};

export { createInitialTransmissionState, SPEED_PRESETS };
