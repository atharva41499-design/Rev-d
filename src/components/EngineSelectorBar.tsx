import React from 'react';
import {
  ENGINE_CATALOG,
  ENGINE_CATEGORIES,
  ENGINE_TECHNOLOGIES,
  EngineCategoryId,
  EngineId,
  EngineSpec,
  EngineTechId,
} from '../engines/catalog';

interface EngineSelectorBarProps {
  engineId: EngineId;
  spec: EngineSpec;
  techId: EngineTechId;
  onSelectEngine: (id: EngineId) => void;
  onSelectTech: (id: EngineTechId) => void;
}

export function isTechCompatible(spec: EngineSpec, techId: EngineTechId): boolean {
  if (techId === 'na') return true;
  if (techId === 'diesel') return spec.supportsDiesel;
  if (techId === 'hybrid') return spec.supportsHybrid;
  return spec.supportsForcedInduction;
}

export const EngineSelectorBar: React.FC<EngineSelectorBarProps> = ({
  engineId,
  spec,
  techId,
  onSelectEngine,
  onSelectTech,
}) => {
  const activeCategory: EngineCategoryId = spec.category;
  const enginesInCategory = ENGINE_CATALOG.filter((e) => e.category === activeCategory);

  const handleSelectCategory = (catId: EngineCategoryId) => {
    if (catId === activeCategory) return;
    const first = ENGINE_CATALOG.find((e) => e.category === catId);
    if (first) {
      onSelectEngine(first.id);
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-slate-800/90 bg-[#0D131F]/90 px-4 py-3">
      {/* Row 1: Engine Layout Families */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Engine layout families"
          className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5"
        >
          {ENGINE_CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory;
            const count = ENGINE_CATALOG.filter((e) => e.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  active
                    ? 'bg-amber-500/15 text-amber-200 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                {cat.label} · {count}
              </button>
            );
          })}
        </div>

        {/* Engine Technologies Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1 whitespace-nowrap">
            Induction / Tech
          </span>
          {ENGINE_TECHNOLOGIES.map((t) => {
            const compatible = isTechCompatible(spec, t.id);
            const active = techId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={!compatible}
                onClick={() => compatible && onSelectTech(t.id)}
                title={
                  compatible
                    ? t.summary
                    : `${t.name} does not apply to ${spec.shortName}`
                }
                aria-pressed={active}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  !compatible
                    ? 'text-slate-600 bg-slate-900/40 border border-slate-800/60 cursor-not-allowed'
                    : active
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60 cursor-pointer'
                      : 'text-slate-300 bg-slate-900/70 border border-slate-800 hover:border-slate-700 hover:text-white cursor-pointer'
                }`}
              >
                {t.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hairline divider */}
      <div className="h-px bg-slate-800/80" />

      {/* Row 2: Engine Architectures inside Selected Family */}
      <nav
        aria-label="Engine architectures"
        className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5"
      >
        {enginesInCategory.map((item) => {
          const active = item.id === engineId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectEngine(item.id)}
              aria-current={active ? 'page' : undefined}
              data-testid={`engine-tab-${item.id}`}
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
  );
};
