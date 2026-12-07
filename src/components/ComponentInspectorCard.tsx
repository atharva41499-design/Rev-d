import React from 'react';
import { X } from 'lucide-react';
import { ComponentInfo } from '../types/components';

interface ComponentInspectorCardProps {
  component: ComponentInfo | null;
  onClear: () => void;
}

export const ComponentInspectorCard: React.FC<ComponentInspectorCardProps> = ({
  component,
  onClear,
}) => {
  if (!component) {
    return null;
  }

  return (
    <div
      data-testid="component-inspector-card"
      className="rounded-xl border border-amber-400/50 bg-[#0D1422] p-3.5 shadow-lg"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: component.accentColor }}
            aria-hidden="true"
          />
          <h3 className="text-sm font-display font-semibold text-slate-50">
            {component.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClear}
          aria-label="Close component explanation"
          className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <dl className="mt-2.5 flex flex-col gap-2 text-xs leading-relaxed">
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
            What it is
          </dt>
          <dd className="text-slate-200 mt-0.5">{component.whatItIs}</dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
            What it does
          </dt>
          <dd className="text-slate-300 mt-0.5">{component.whatItDoes}</dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
            How it interacts
          </dt>
          <dd className="text-slate-300 mt-0.5">{component.interactsWith}</dd>
        </div>
      </dl>
    </div>
  );
};
