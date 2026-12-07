import React from 'react';
import { TransmissionSpec } from '../transmissions/catalog';
import { getActiveSequenceStep, TransmissionSimState } from '../transmissions/kinematics';
import {
  getTransmissionComponentIds,
  TRANSMISSION_COMPONENT_INFO,
} from '../transmissions/componentsCatalog';
import { ComponentInspectorCard } from './ComponentInspectorCard';

interface TransmissionGuidePanelProps {
  spec: TransmissionSpec;
  simState: TransmissionSimState;
  selectedComponentId?: string | null;
  onSelectComponent?: (id: string | null) => void;
}

export const TransmissionGuidePanel: React.FC<TransmissionGuidePanelProps> = ({
  spec,
  simState,
  selectedComponentId = null,
  onSelectComponent,
}) => {
  const activeStep = getActiveSequenceStep(simState);
  const ratioStr =
    simState.effectiveRatio === 0
      ? 'Neutral / Locked'
      : `${simState.effectiveRatio < 0 ? '-' : ''}${Math.abs(simState.effectiveRatio).toFixed(2)}:1`;
  const selectedComponent = selectedComponentId
    ? TRANSMISSION_COMPONENT_INFO[selectedComponentId] ?? null
    : null;
  const componentIds = getTransmissionComponentIds(spec.id);

  return (
    <aside className="flex flex-col gap-4 bg-[#101624] border border-slate-800 rounded-2xl p-5">
      {/* Title & Definition */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-mono text-slate-400 tabular-nums">
          {spec.subtitle}
        </span>
        <h1 className="text-xl font-display font-semibold tracking-tight text-slate-50 text-balance">
          {spec.name}
        </h1>
        <p className="text-[13px] text-slate-200 leading-relaxed">
          {spec.whatItIs}
        </p>
      </div>

      {/* Selected Component Explanation Card */}
      {selectedComponent && (
        <ComponentInspectorCard
          component={selectedComponent}
          onClear={() => onSelectComponent?.(null)}
        />
      )}

      <div className="h-px bg-slate-800" />

      {/* Live Ratio & Mechanism Principle */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-amber-300">
            Operating Principle
          </span>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {ratioStr} · {Math.round(simState.outputRpm)} RPM out
          </span>
        </div>
        <p className="text-[13px] text-slate-300 leading-relaxed">
          {spec.operatingPrinciple}
        </p>
      </div>

      <div className="h-px bg-slate-800" />

      {/* Step-by-Step Operating Sequence */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-display font-semibold text-slate-100">
            Operating Sequence
          </h2>
          <span className="text-xs text-slate-400">Live mechanism state</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {spec.operatingSequence.map((item) => {
            const active = item.step === activeStep;
            return (
              <div
                key={item.step}
                className={`px-3 py-2 rounded-xl border transition-colors ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/10'
                    : 'border-slate-800/90 bg-slate-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[13px] font-semibold ${
                      active ? 'text-amber-200' : 'text-slate-100'
                    }`}
                  >
                    {item.step}. {item.title}
                  </span>
                  {active && (
                    <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800" />

      {/* Main Components & Engineering Trade-offs */}
      <div className="flex flex-col gap-2.5 text-xs">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h3 className="font-semibold text-slate-200">Main Components</h3>
            <span className="text-[11px] text-slate-400">Click canvas or part</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {componentIds.map((compId) => {
              const info = TRANSMISSION_COMPONENT_INFO[compId];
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
          <h3 className="font-semibold text-sky-300 mb-0.5">Common Applications</h3>
          <p className="text-slate-300 leading-relaxed">{spec.applications}</p>
        </div>
      </div>
    </aside>
  );
};
