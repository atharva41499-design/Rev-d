import React from 'react';
import { ChevronDown, ChevronUp, Eye, Layers, RotateCw } from 'lucide-react';
import { CameraPresetId } from '../three/studio';

interface Viewport3DControlsDockProps {
  dockOpen: boolean;
  onToggleDock: () => void;
  activePreset: CameraPresetId | null;
  onSelectPreset: (preset: CameraPresetId) => void;
  explodeTarget: number;
  onExplodeChange: (val: number) => void;
  showCutaway: boolean;
  onToggleCutaway: () => void;
  autoOrbit: boolean;
  onToggleAutoOrbit: () => void;
}

const PRESETS: { id: CameraPresetId; label: string }[] = [
  { id: 'iso', label: '3/4' },
  { id: 'front', label: 'Front' },
  { id: 'top', label: 'Top' },
];

export const Viewport3DControlsDock: React.FC<Viewport3DControlsDockProps> = ({
  dockOpen,
  onToggleDock,
  activePreset,
  onSelectPreset,
  explodeTarget,
  onExplodeChange,
  showCutaway,
  onToggleCutaway,
  autoOrbit,
  onToggleAutoOrbit,
}) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex flex-col items-center px-3">
      <button
        type="button"
        data-testid="three-dock-toggle"
        onClick={onToggleDock}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg border border-b-0 border-slate-700/80 bg-[#0D131F]/95 text-[11px] font-mono text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        {dockOpen ? (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide 3D Controls</span>
          </>
        ) : (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show 3D Controls</span>
          </>
        )}
      </button>

      {dockOpen && (
        <div
          data-testid="three-controls-dock"
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 px-3.5 py-2 rounded-xl border border-slate-700/85 bg-[#0D131F]/95 shadow-2xl max-w-[min(860px,94vw)]"
        >
          {/* Camera View Presets */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            {PRESETS.map((p) => {
              const active = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPreset(p.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Exploded View Slider */}
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
            <label htmlFor="three-explode-slider" className="text-xs text-slate-300 whitespace-nowrap">
              Explode
            </label>
            <input
              id="three-explode-slider"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={explodeTarget}
              onChange={(e) => onExplodeChange(Number(e.target.value))}
              className="engine-slider w-24 sm:w-28"
            />
          </div>

          {/* Cutaway Glass Shell Toggle */}
          <button
            type="button"
            onClick={onToggleCutaway}
            aria-pressed={showCutaway}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
              showCutaway
                ? 'bg-sky-500/15 text-sky-200 border-sky-400/50'
                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-100'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cutaway</span>
          </button>

          {/* Auto-Orbit Toggle */}
          <button
            type="button"
            onClick={onToggleAutoOrbit}
            aria-pressed={autoOrbit}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
              autoOrbit
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-100'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Orbit</span>
          </button>
        </div>
      )}
    </div>
  );
};
