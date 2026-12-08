import React, { useState } from 'react';
import { BookOpen, Gauge, Presentation } from 'lucide-react';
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
import {
  ENGINE_INFO_CATALOG,
  resolveEngineTechMeta,
} from '../engines/engineInfoCatalog';
import { ComponentInspectorCard } from './ComponentInspectorCard';

type GuideTab = 'live' | 'info';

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
  presentationActive?: boolean;
  onStartPresentation?: () => void;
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
  presentationActive = false,
  onStartPresentation,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTab>('live');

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
  const infoProfile = ENGINE_INFO_CATALOG[spec.id] ?? ENGINE_INFO_CATALOG.four_stroke;
  const techMeta = resolveEngineTechMeta(infoProfile, techId);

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

      {/* Non-Disruptive Panel Mode Switcher: Live Guide | Engine Info */}
      <div
        role="tablist"
        aria-label="Engine guide views"
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-800"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'live'}
          data-testid="tab-live-guide"
          onClick={() => setActiveTab('live')}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
            activeTab === 'live'
              ? 'bg-slate-800 text-amber-200 border border-amber-400/40'
              : 'text-slate-400 hover:text-slate-100 border border-transparent'
          }`}
        >
          <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Live Guide</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'info'}
          data-testid="tab-engine-info"
          onClick={() => setActiveTab('info')}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
            activeTab === 'info'
              ? 'bg-slate-800 text-amber-200 border border-amber-400/40'
              : 'text-slate-400 hover:text-slate-100 border border-transparent'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Engine Info</span>
        </button>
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

      {activeTab === 'info' ? (
        /* Structured Engine Information Panel */
        <div data-testid="engine-info-panel" className="flex flex-col gap-4">
          <div className="h-px bg-slate-800" />

          {/* 1. ENGINE OVERVIEW */}
          <section className="flex flex-col gap-2">
            <h2 className="text-[11px] font-mono uppercase tracking-wider font-semibold text-amber-300">
              Engine Overview
            </h2>
            <dl className="flex flex-col gap-2 text-xs">
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400 shrink-0">Engine Type</dt>
                <dd className="text-slate-100 text-right font-medium">
                  {infoProfile.engineType}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400 shrink-0">Cylinders / Rotors</dt>
                <dd className="text-slate-100 text-right font-medium">
                  {infoProfile.cylinderOrRotorCount}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400 shrink-0">Configuration</dt>
                <dd className="text-slate-100 text-right font-medium">
                  {infoProfile.configuration}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400 shrink-0">Operating Cycle</dt>
                <dd className="text-slate-100 text-right font-medium">
                  {infoProfile.operatingCycle}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400 shrink-0">Fuel System</dt>
                <dd className="text-sky-200 text-right font-medium">
                  {techMeta.fuelLabel}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-800/70 pb-1.5">
                <dt className="text-slate-400 shrink-0">Ignition Method</dt>
                <dd className="text-amber-200 text-right font-medium">
                  {techMeta.ignitionLabel}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 pt-0.5">
                <dt className="text-slate-400">Typical Applications</dt>
                <dd className="text-slate-200 leading-relaxed">
                  {infoProfile.typicalApplications}
                </dd>
              </div>
            </dl>
            <p className="text-[11px] text-slate-400 leading-relaxed bg-slate-900/60 border border-slate-800 rounded-lg px-2.5 py-2">
              {techMeta.inductionSummary}
            </p>
          </section>

          <div className="h-px bg-slate-800" />

          {/* 2. KEY FEATURES */}
          <section className="flex flex-col gap-1.5">
            <h2 className="text-[11px] font-mono uppercase tracking-wider font-semibold text-sky-300">
              Key Features
            </h2>
            <ul className="flex flex-col gap-1.5 text-xs text-slate-200 leading-relaxed list-disc pl-4">
              {infoProfile.keyFeatures.map((feat) => (
                <li key={feat}>{feat}</li>
              ))}
            </ul>
          </section>

          <div className="h-px bg-slate-800" />

          {/* 3. ADVANTAGES */}
          <section className="flex flex-col gap-2">
            <h2 className="text-[11px] font-mono uppercase tracking-wider font-semibold text-emerald-300">
              Advantages
            </h2>
            <ul className="flex flex-col gap-2 text-xs">
              {infoProfile.advantagesDetailed.map((adv) => (
                <li
                  key={adv.title}
                  className="rounded-lg border border-slate-800/90 bg-slate-900/40 px-3 py-2"
                >
                  <p className="font-semibold text-emerald-200">{adv.title}</p>
                  <p className="text-slate-300 leading-relaxed mt-0.5">{adv.detail}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="h-px bg-slate-800" />

          {/* 4. DISADVANTAGES */}
          <section className="flex flex-col gap-2">
            <h2 className="text-[11px] font-mono uppercase tracking-wider font-semibold text-rose-300">
              Disadvantages
            </h2>
            <ul className="flex flex-col gap-2 text-xs">
              {infoProfile.disadvantagesDetailed.map((dis) => (
                <li
                  key={dis.title}
                  className="rounded-lg border border-slate-800/90 bg-slate-900/40 px-3 py-2"
                >
                  <p className="font-semibold text-rose-200">{dis.title}</p>
                  <p className="text-slate-300 leading-relaxed mt-0.5">{dis.detail}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="h-px bg-slate-800" />

          {/* 5. WHERE IS IT USED? */}
          <section className="flex flex-col gap-1.5">
            <h2 className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-200">
              Where Is It Used?
            </h2>
            <ul className="flex flex-col gap-1 text-xs text-slate-300 leading-relaxed list-disc pl-4">
              {infoProfile.whereUsed.map((place) => (
                <li key={place}>{place}</li>
              ))}
            </ul>
          </section>

          <div className="h-px bg-slate-800" />

          {/* 6. WHAT MAKES IT DIFFERENT? */}
          <section className="flex flex-col gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
            <h2 className="text-[11px] font-mono uppercase tracking-wider font-semibold text-amber-300">
              What Makes It Different?
            </h2>
            <p className="text-xs text-slate-100 leading-relaxed">
              {infoProfile.whatMakesItDifferent}
            </p>
          </section>

          {onStartPresentation && !presentationActive && (
            <button
              type="button"
              onClick={onStartPresentation}
              className="inline-flex items-center justify-center gap-2 w-full px-3.5 py-2 rounded-xl bg-[#E5A93C] hover:bg-[#F0B84E] text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Run Guided Presentation</span>
            </button>
          )}
        </div>
      ) : (
        /* Live Cycle & Component Inspector Tab */
        <>
          <div className="h-px bg-slate-800" />

          {/* Live Cycle State + Angle Scrubber */}
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 min-h-[1.5rem]">
              <span
                title={`Active Stage: ${liveSummary.label}`}
                className={`text-sm font-semibold truncate min-w-0 flex-1 ${PHASE_ACCENT[liveSummary.phase]}`}
              >
                Active Stage: {liveSummary.label}
              </span>
              <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0 whitespace-nowrap">
                {normalizedAngle}° / {spec.cycleDegrees}° · {Math.round(rpm)} RPM
              </span>
            </div>

            <p className="text-[13px] text-slate-200 leading-relaxed h-[5.5rem] line-clamp-4 overflow-hidden">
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
                disabled={presentationActive}
                onChange={(e) => onJumpToAngle(parseFloat(e.target.value))}
                aria-label="Manual cycle angle scrubber"
                className="engine-slider w-full disabled:opacity-40"
              />
            </div>
          </div>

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

          <div className="h-px bg-slate-800" />

          {/* Engineering Highlights */}
          <dl className="flex flex-col gap-2 text-sm">
            {spec.highlights.map((h) => (
              <div key={h.label} className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400 text-xs">{h.label}</dt>
                <dd className="text-slate-100 font-mono text-xs text-right tabular-nums">
                  {h.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="h-px bg-slate-800" />

          {/* Main Interactive Components */}
          <div className="flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between gap-2">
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
        </>
      )}
    </aside>
  );
};
