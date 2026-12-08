import React from 'react';
import { DIFF_CATALOG, DrivetrainSpec } from '../drivetrain/catalog';
import {
  DrivetrainSimState,
  getDifferentialActionSummary,
  getDrivetrainActiveStep,
} from '../drivetrain/kinematics';
import {
  DRIVETRAIN_COMPONENT_INFO,
  getDrivetrainComponentIds,
} from '../drivetrain/componentsCatalog';
import { ComponentInspectorCard } from './ComponentInspectorCard';

interface DrivetrainGuidePanelProps {
  spec: DrivetrainSpec;
  simState: DrivetrainSimState;
  selectedComponentId?: string | null;
  onSelectComponent?: (id: string | null) => void;
}

export const DrivetrainGuidePanel: React.FC<DrivetrainGuidePanelProps> = ({
  spec,
  simState,
  selectedComponentId = null,
  onSelectComponent,
}) => {
  const activeStep = getDrivetrainActiveStep(simState);
  const diffInfo = DIFF_CATALOG[simState.diffType];
  const diffAction = getDifferentialActionSummary(simState);
  const selectedComponent = selectedComponentId
    ? DRIVETRAIN_COMPONENT_INFO[selectedComponentId] ?? null
    : null;
  const componentIds = getDrivetrainComponentIds(spec.id);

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

      {/* Architecture Comparison Profile */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-display font-semibold text-slate-100">
            How This Layout Differs
          </h2>
          <span className="text-[11px] font-mono text-sky-300 tabular-nums">
            {spec.weightBias}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-2 text-xs bg-slate-900/50 border border-slate-800/80 rounded-xl p-3">
          <div>
            <dt className="text-[11px] font-mono text-slate-400">Torque Path</dt>
            <dd className="text-slate-100 font-medium mt-0.5 leading-snug">
              {spec.torqueRoutingSummary}
            </dd>
          </div>
          <div className="h-px bg-slate-800/70" />
          <div>
            <dt className="text-[11px] font-mono text-slate-400">Handling Character</dt>
            <dd className="text-slate-200 mt-0.5 leading-snug">
              {spec.handlingCharacter}
            </dd>
          </div>
          <div className="h-px bg-slate-800/70" />
          <div>
            <dt className="text-[11px] font-mono text-slate-400">Traction &amp; Slip Behavior</dt>
            <dd className="text-slate-200 mt-0.5 leading-snug">
              {spec.tractionProfile}
            </dd>
          </div>
        </dl>
      </div>

      <div className="h-px bg-slate-800" />

      {/* Live Differential Behavior & Mode Contrast */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-amber-300">
            {diffInfo.label}
          </span>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {Math.round(simState.frontAxleShare)}F / {Math.round(simState.rearAxleShare)}R
          </span>
        </div>

        <div
          className={`rounded-xl border px-3 py-2.5 ${
            simState.bindIntensity > 0.35
              ? 'border-rose-500/50 bg-rose-500/10'
              : simState.maxSlip > 0.35
                ? 'border-sky-500/50 bg-sky-500/10'
                : 'border-slate-800 bg-slate-900/60'
          }`}
        >
          <p
            className={`text-xs font-semibold ${
              simState.bindIntensity > 0.35
                ? 'text-rose-200'
                : simState.maxSlip > 0.35
                  ? 'text-sky-200'
                  : 'text-slate-100'
            }`}
          >
            {diffAction.title}
          </p>
          <p className="text-xs text-slate-300 mt-1 leading-snug">
            {diffAction.detail}
          </p>
        </div>

        <p className="text-[12px] text-slate-300 leading-relaxed">
          {diffInfo.summary}
        </p>

        <div className="flex flex-col gap-1 pt-1 text-[11px] text-slate-400 leading-snug">
          {spec.supportedDiffs.map((dId) => {
            const d = DIFF_CATALOG[dId];
            const isCurrent = dId === simState.diffType;
            return (
              <div
                key={dId}
                className={`flex items-baseline gap-1.5 ${
                  isCurrent ? 'text-slate-200' : 'text-slate-400'
                }`}
              >
                <span className="font-mono font-semibold shrink-0 text-slate-300">
                  {d.shortLabel}:
                </span>
                <span>
                  {dId === 'open'
                    ? 'Equal 50/50 split; spins fastest on ice.'
                    : dId === 'lsd'
                      ? 'Clutches clamp spin; routes up to ~78% to grip tire.'
                      : dId === 'locked'
                        ? '1:1 spool pull on ice; scrubs tires in dry turns.'
                        : 'Overdrives outer wheel in turns & arrests ice spin.'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800" />

      {/* Operating Sequence */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-display font-semibold text-slate-100">
            Torque Flow Sequence
          </h2>
          <span className="text-xs text-slate-400">Live traction state</span>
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

      {/* Main Components & Trade-offs */}
      <div className="flex flex-col gap-2.5 text-xs">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h3 className="font-semibold text-slate-200">Main Components</h3>
            <span className="text-[11px] text-slate-400">Click canvas or part</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {componentIds.map((compId) => {
              const info = DRIVETRAIN_COMPONENT_INFO[compId];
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
