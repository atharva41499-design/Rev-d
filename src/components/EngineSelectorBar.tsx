import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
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
  const [openMenu, setOpenMenu] = useState<'engine' | 'tech' | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  const activeTech =
    ENGINE_TECHNOLOGIES.find((t) => t.id === techId) ?? ENGINE_TECHNOLOGIES[0];
  const activeCategory = ENGINE_CATEGORIES.find((c) => c.id === spec.category);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  return (
    <div
      ref={barRef}
      className="relative z-30 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#0D131F]/90 px-4 py-2.5"
    >
      {/* Left: Two Compact Clickable Dropdowns */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* 1. Engine Architecture Grouped Dropdown */}
        <div className="relative">
          <button
            type="button"
            data-testid="engine-selector-dropdown"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'engine'}
            onClick={() => setOpenMenu((m) => (m === 'engine' ? null : 'engine'))}
            className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
              openMenu === 'engine'
                ? 'border-amber-400/70 bg-slate-800/95 text-slate-50'
                : 'border-slate-700/80 bg-slate-900/90 hover:border-slate-600 text-slate-100'
            }`}
          >
            <div className="flex items-baseline gap-2 whitespace-nowrap">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Engine
              </span>
              <span className="text-xs sm:text-sm font-semibold text-amber-200">
                {spec.name}
              </span>
              {activeCategory && (
                <span className="hidden sm:inline text-xs text-slate-400">
                  · {activeCategory.label}
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                openMenu === 'engine' ? 'rotate-180 text-amber-300' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {openMenu === 'engine' && (
            <div
              role="listbox"
              aria-label="Select engine architecture"
              className="absolute left-0 top-full mt-2 w-[min(92vw,680px)] max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#0D131F] p-3 shadow-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {ENGINE_CATEGORIES.map((cat: { id: EngineCategoryId; label: string }) => {
                const items = ENGINE_CATALOG.filter((e) => e.category === cat.id);
                return (
                  <div key={cat.id} className="flex flex-col gap-1">
                    <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800/80">
                      {cat.label}
                    </div>
                    {items.map((item) => {
                      const active = item.id === engineId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          data-testid={`engine-tab-${item.id}`}
                          onClick={() => {
                            onSelectEngine(item.id);
                            setOpenMenu(null);
                          }}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                            active
                              ? 'bg-amber-500/15 text-amber-200 font-semibold'
                              : 'text-slate-300 hover:bg-slate-800/80 hover:text-slate-50'
                          }`}
                        >
                          <span className="truncate">{item.shortName}</span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Induction / Technology Dropdown */}
        <div className="relative">
          <button
            type="button"
            data-testid="tech-selector-dropdown"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'tech'}
            onClick={() => setOpenMenu((m) => (m === 'tech' ? null : 'tech'))}
            className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
              openMenu === 'tech'
                ? 'border-sky-400/70 bg-slate-800/95 text-slate-50'
                : 'border-slate-700/80 bg-slate-900/90 hover:border-slate-600 text-slate-100'
            }`}
          >
            <div className="flex items-baseline gap-2 whitespace-nowrap">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Tech
              </span>
              <span className="text-xs sm:text-sm font-medium text-sky-200">
                {activeTech.shortName}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                openMenu === 'tech' ? 'rotate-180 text-sky-300' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {openMenu === 'tech' && (
            <div
              role="listbox"
              aria-label="Select induction or fuel technology"
              className="absolute left-0 top-full mt-2 w-[min(90vw,320px)] rounded-2xl border border-slate-700 bg-[#0D131F] p-2 shadow-2xl flex flex-col gap-1"
            >
              {ENGINE_TECHNOLOGIES.map((t) => {
                const compatible = isTechCompatible(spec, t.id);
                const active = techId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    disabled={!compatible}
                    onClick={() => {
                      if (!compatible) return;
                      onSelectTech(t.id);
                      setOpenMenu(null);
                    }}
                    className={`flex items-start justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      !compatible
                        ? 'text-slate-600 cursor-not-allowed opacity-60'
                        : active
                          ? 'bg-sky-500/15 text-sky-100 cursor-pointer'
                          : 'text-slate-200 hover:bg-slate-800/80 cursor-pointer'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-xs font-semibold">{t.name}</span>
                      <span className="text-[11px] text-slate-400 leading-snug">
                        {compatible ? t.summary : `Not compatible with ${spec.shortName}`}
                      </span>
                    </div>
                    {active && (
                      <Check className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Quiet Unboxed Spec Readout */}
      <div className="hidden md:flex items-center gap-2 text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap">
        <span>{spec.displacementLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{spec.firingIntervalLabel}</span>
      </div>
    </div>
  );
};
