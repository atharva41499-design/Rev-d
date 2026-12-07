import React from 'react';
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

  return (
    <div data-testid="transmission-lab">
      {/* Transmission Architecture Selector Strip */}
      <div className="mb-4 rounded-2xl border border-slate-800/90 bg-[#0D131F]/90 px-4 py-2.5">
        <nav
          aria-label="Transmission architectures"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full py-0.5"
        >
          {TRANSMISSION_CATALOG.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTransmission(item.id)}
                aria-current={active ? 'page' : undefined}
                data-testid={`tx-tab-${item.id}`}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  active
                    ? 'text-amber-300 border-amber-400'
                    : 'text-slate-400 border-transparent hover:text-slate-100 hover:border-slate-700'
                }`}
              >
                {item.shortName}
              </button>
            );
          })}
        </nav>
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
