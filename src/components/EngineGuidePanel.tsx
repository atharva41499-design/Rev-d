import React from 'react';
import {
  ENGINE_TECHNOLOGIES,
  EngineSpec,
  EngineTechId,
  StrokePhase,
} from '../engines/catalog';
import {
  ENGINE_COMPONENT_INFO,
  getEngineComponentIds,
} from '../engines/componentsCatalog';
import { ComponentInspectorCard } from './ComponentInspectorCard';

interface EngineGuidePanelProps {
  spec: EngineSpec;
  techId: EngineTechId;
  angleDeg: number;
  rpm: number;
  liveSummary: {
    phase: StrokePhase;
    label: string;
    headline: string;
    explanation: string;
  };
  onJumpToAngle: (angleDeg: number) => void;
  selectedComponentId?: string | null;
  onSelectComponent?: (id: string | null) => void;
}

const PHASE_ACCENT: Record<StrokePhase, string> = {
  intake: 'text-sky-300',
  compression: 'text-amber-300',
  power: 'text-orange-300',
  exhaust: 'text-rose-300',
};

const PHASE_BORDER_ACTIVE: Record<StrokePhase, string> = {
  intake: 'border-sky-400/70 bg-sky-500/10',
  compression: 'border-amber-400/70 bg-amber-500/10',
  power: 'border-orange-400/70 bg-orange-500/10',
  exhaust: 'border-rose-400/70 bg-rose-500/10',
};

export const EngineGuidePanel: React.FC<EngineGuidePanelProps> = ({
  spec,
  techId,
  angleDeg,
  rpm,
  liveSummary,
  onJumpToAngle,
  selectedComponentId = null,
  onSelectComponent,
}) => {
  const normalizedAngle = Math.round(
    ((angleDeg % spec.cycleDegrees) + spec.cycleDegrees) % spec.cycleDegrees
  );
  const activeTech =
    techId !== 'na'
      ? ENGINE_TECHNOLOGIES.find((t) => t.id === techId)
      : undefined;
  const selectedComponent = selectedComponentId
    ? ENGINE_COMPONENT_INFO[selectedComponentId] ?? null
    : null;
  const componentIds = getEngineComponentIds(spec.id);

  return (
    <aside className="flex flex-col gap-4 bg-[#101624] border border-slate-800 rounded-2xl p-5">
      {/* Engine Title & Principle */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {spec.displacementLabel} · {spec.firingIntervalLabel}
          </span>
        </div>
        <h1 className="text-xl font-display font-semibold tracking-tight text-slate-50 text-balance">
          {spec.name}
        </h1>
        <p className="text-[13px] text-slate-300 leading-relaxed">
          {spec.keyTakeaway}
        </p>
      </div>

      {/* Active Induction / Technology Modification Card */}
      {activeTech && (
        <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2.5 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-200">
              {activeTech.name}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Active Tech
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-snug">{activeTech.summary}</p>
        </div>
      )}

      {/* Selected Component Explanation Card */}
      {selectedComponent && (
        <ComponentInspectorCard
          component={selectedComponent}
          onClear={() => onSelectComponent?.(null)}
        />
      )}

      {/* Hairline divider */}
      <div className="h-px bg-slate-800" />

      {/* Live Cycle State + Angle Scrubber */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className={`text-sm font-semibold ${PHASE_ACCENT[liveSummary.phase]}`}>
            Active Stage: {liveSummary.label}
          </span>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {normalizedAngle}° / {spec.cycleDegrees}° · {Math.round(rpm)} RPM
          </span>
        </div>

        <p className="text-[13px] text-slate-200 leading-relaxed min-h-[3.5rem]">
          {liveSummary.explanation}
        </p>

        {/* Manual Crank / Rotor Angle Scrubber */}
        <div className="flex flex-col gap-1 pt-0.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <label htmlFor="cycle-scrubber" className="font-medium text-slate-300">
              Cycle Angle Scrubber
            </label>
            <span className="font-mono tabular-nums">{normalizedAngle}°</span>
          </div>
          <input
            id="cycle-scrubber"
            type="range"
            min={0}
            max={spec.cycleDegrees - 1}
            step={1}
            value={normalizedAngle}
            onChange={(e) => onJumpToAngle(parseFloat(e.target.value))}
            aria-label="Manual cycle angle scrubber"
            className="engine-slider w-full"
          />
        </div>
      </div>

      {/* Hairline divider */}
      <div className="h-px bg-slate-800" />

      {/* Clickable Step-by-Step Phase Guide */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-display font-semibold text-slate-100">
            Inspect Cycle Phases
          </h2>
          <span className="text-xs text-slate-400">Click a phase to jump</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {spec.phases.map((item, idx) => {
            const hasExactLabelMatch = spec.phases.some((p) => p.label === liveSummary.label);
            const isActive = hasExactLabelMatch
              ? liveSummary.label === item.label
              : liveSummary.phase === item.phase;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onJumpToAngle(item.angleDeg)}
                className={`text-left w-full px-3 py-2 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  isActive
                    ? PHASE_BORDER_ACTIVE[item.phase]
                    : 'border-slate-800/90 bg-slate-900/40 hover:bg-slate-800/50 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-slate-100">
                    {idx + 1}. {item.label}
                  </span>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {item.angleDeg}°
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  {item.headline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hairline divider */}
      <div className="h-px bg-slate-800" />

      {/* Engineering Highlights */}
      <dl className="flex flex-col gap-2 text-sm">
        {spec.highlights.map((h) => (
          <div key={h.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-slate-400 text-xs">{h.label}</dt>
            <dd className="text-slate-100 font-mono text-xs text-right tabular-nums">{h.value}</dd>
          </div>
        ))}
      </dl>

      <div className="h-px bg-slate-800" />

      {/* Architecture Breakdown */}
      <div className="flex flex-col gap-2 text-xs">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h3 className="font-semibold text-slate-200">Main Components</h3>
            <span className="text-[11px] text-slate-400">Click canvas or part</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {componentIds.map((compId) => {
              const info = ENGINE_COMPONENT_INFO[compId];
              if (!info) return null;
              const isSelected = selectedComponentId === compId;
              return (
                <button
                  key={compId}
                  type="button"
                  onClick={() => onSelectComponent?.(isSelected ? null : compId)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    isSelected
                      ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{ backgroundColor: info.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{info.name}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-emerald-300 mb-0.5">Advantages</h3>
          <p className="text-slate-300 leading-relaxed">{spec.advantages}</p>
        </div>
        <div>
          <h3 className="font-semibold text-rose-300 mb-0.5">Limitations</h3>
          <p className="text-slate-300 leading-relaxed">{spec.limitations}</p>
        </div>
        <div>
          <h3 className="font-semibold text-sky-300 mb-0.5">Applications</h3>
          <p className="text-slate-300 leading-relaxed">{spec.applications}</p>
        </div>
      </div>
    </aside>
  );
};
