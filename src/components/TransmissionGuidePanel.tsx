import React from 'react';
import { TransmissionSpec } from '../transmissions/catalog';
import { getActiveSequenceStep, TransmissionSimState } from '../transmissions/kinematics';

interface TransmissionGuidePanelProps {
  spec: TransmissionSpec;
  simState: TransmissionSimState;
}

export const TransmissionGuidePanel: React.FC<TransmissionGuidePanelProps> = ({
  spec,
  simState,
}) => {
  const activeStep = getActiveSequenceStep(simState);
  const ratioStr =
    simState.effectiveRatio === 0
      ? 'Neutral / Locked'
      : `${simState.effectiveRatio < 0 ? '-' : ''}${Math.abs(simState.effectiveRatio).toFixed(2)}:1`;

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
          <h3 className="font-semibold text-slate-200 mb-1">Main Components</h3>
          <p className="text-slate-400 leading-relaxed">
            {spec.mainComponents.join(' · ')}
          </p>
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
