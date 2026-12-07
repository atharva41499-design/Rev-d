import React, { useRef } from 'react';

interface RpmTachometerProps {
  rpm: number;
  idleRpm: number;
  redlineRpm: number;
  maxRpm: number;
  throttle: number;
  onThrottleChange: (val: number) => void;
}

export const RpmTachometer: React.FC<RpmTachometerProps> = ({
  rpm,
  redlineRpm,
  maxRpm,
  throttle,
  onThrottleChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<boolean>(false);

  const startAngle = -215;
  const sweepAngle = 250;
  const clampedRpm = Math.max(0, Math.min(maxRpm, rpm));
  const ratio = clampedRpm / maxRpm;
  const needleAngle = startAngle + ratio * sweepAngle;
  const redlineRatio = redlineRpm / maxRpm;
  const redlineStartAngle = startAngle + redlineRatio * sweepAngle;
  const isRedline = clampedRpm >= redlineRpm;
  const throttlePct = Math.round(throttle * 100);

  const polarToCartesian = (cx: number, cy: number, radius: number, angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (cx: number, cy: number, radius: number, startDeg: number, endDeg: number) => {
    const start = polarToCartesian(cx, cy, radius, startDeg);
    const end = polarToCartesian(cx, cy, radius, endDeg);
    const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  };

  const tickCount = 9;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const t = i / tickCount;
    const deg = startAngle + t * sweepAngle;
    const outer = polarToCartesian(72, 72, 57, deg);
    const inner = polarToCartesian(72, 72, i % 2 === 0 ? 48 : 52, deg);
    const labelPos = polarToCartesian(72, 72, 39, deg);
    const tickRpm = Math.round((t * maxRpm) / 1000);
    return {
      i,
      outer,
      inner,
      labelPos,
      tickRpm,
      isMajor: i % 2 === 0,
      isRed: t >= redlineRatio,
    };
  });

  const needleTip = polarToCartesian(72, 72, 50, needleAngle);
  const needleTail = polarToCartesian(72, 72, 12, needleAngle + 180);

  const updateThrottleFromPointer = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Top of track = 1.0 (full throttle), bottom of track = 0.0 (idle)
    const raw = 1 - (clientY - rect.top) / rect.height;
    const next = Math.max(0, Math.min(1, Math.round(raw * 100) / 100));
    onThrottleChange(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateThrottleFromPointer(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateThrottleFromPointer(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.05;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onThrottleChange(Math.min(1, Math.round((throttle + step) * 100) / 100));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onThrottleChange(Math.max(0, Math.round((throttle - step) * 100) / 100));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onThrottleChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onThrottleChange(1);
    }
  };

  return (
    <div
      className="flex items-stretch gap-3 rounded-2xl bg-[#0D131F]/95 border border-slate-700/80 p-3 shadow-xl backdrop-blur-sm select-none"
      data-testid="rpm-tachometer"
    >
      {/* Left: Circular Tachometer Dial */}
      <div className="flex flex-col items-center justify-center">
        <svg
          width="142"
          height="124"
          viewBox="0 0 144 128"
          role="img"
          aria-label={`Tachometer reading ${Math.round(clampedRpm)} RPM`}
        >
          {/* Outer dial track */}
          <path
            d={describeArc(72, 72, 57, startAngle, startAngle + sweepAngle)}
            fill="none"
            stroke="#1E293B"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Redline zone arc */}
          <path
            d={describeArc(72, 72, 57, redlineStartAngle, startAngle + sweepAngle)}
            fill="none"
            stroke="#EF4444"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* Active sweep arc */}
          <path
            d={describeArc(72, 72, 57, startAngle, Math.max(startAngle + 1, needleAngle))}
            fill="none"
            stroke={isRedline ? '#EF4444' : '#F59E0B'}
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Ticks */}
          {ticks.map((tick) => (
            <g key={tick.i}>
              <line
                x1={tick.inner.x}
                y1={tick.inner.y}
                x2={tick.outer.x}
                y2={tick.outer.y}
                stroke={tick.isRed ? '#F87171' : '#94A3B8'}
                strokeWidth={tick.isMajor ? 2 : 1}
              />
              {tick.isMajor && (
                <text
                  x={tick.labelPos.x}
                  y={tick.labelPos.y}
                  fill={tick.isRed ? '#FCA5A5' : '#CBD5E1'}
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {tick.tickRpm}
                </text>
              )}
            </g>
          ))}

          {/* Needle */}
          <line
            x1={needleTail.x}
            y1={needleTail.y}
            x2={needleTip.x}
            y2={needleTip.y}
            stroke={isRedline ? '#F87171' : '#FB923C'}
            strokeWidth="2.75"
            strokeLinecap="round"
          />
          <circle cx="72" cy="72" r="6" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2" />

          {/* Digital RPM Readout inside dial */}
          <text
            x="72"
            y="102"
            fill={isRedline ? '#FCA5A5' : '#F8FAFC'}
            fontSize="16"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="600"
            textAnchor="middle"
            className="tabular-nums"
          >
            {Math.round(clampedRpm)}
          </text>
          <text
            x="72"
            y="117"
            fill="#94A3B8"
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="500"
            textAnchor="middle"
            letterSpacing="1.2"
          >
            RPM ×1000
          </text>
        </svg>
      </div>

      {/* Divider */}
      <div className="w-px bg-slate-800 my-1" />

      {/* Right: Cockpit Airplane Throttle Quadrant Lever */}
      <div className="flex flex-col items-center justify-between gap-2 min-w-[68px]">
        <div className="text-center">
          <div className="text-[10px] font-mono text-slate-400 tracking-wide">THROTTLE</div>
          <div className="text-xs font-mono font-semibold text-amber-300 tabular-nums">
            {throttlePct}%
          </div>
        </div>

        {/* Vertical Slotted Track + T-Handle Lever */}
        <div className="flex items-center gap-2">
          {/* Quadrant Detent Scale */}
          <div className="flex flex-col justify-between h-[112px] text-[9px] font-mono text-slate-500 text-right leading-none py-0.5">
            <span className="text-rose-400">MAX</span>
            <span>75</span>
            <span>50</span>
            <span>25</span>
            <span>IDLE</span>
          </div>

          {/* Interactive Vertical Lever Track */}
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Throttle quadrant lever"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={throttlePct}
            aria-valuetext={`${throttlePct}% throttle`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleKeyDown}
            className="relative w-9 h-[112px] rounded-lg bg-[#080C14] border border-slate-700/90 cursor-ns-resize touch-none flex justify-center focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {/* Central mechanical slot */}
            <div className="absolute top-2 bottom-2 w-1.5 rounded-full bg-slate-800 overflow-hidden">
              {/* Active fill from bottom */}
              <div
                className={`absolute bottom-0 left-0 right-0 transition-colors ${
                  isRedline ? 'bg-rose-500' : 'bg-amber-500'
                }`}
                style={{ height: `${throttlePct}%` }}
              />
            </div>

            {/* Horizontal quadrant tick grooves */}
            {[25, 50, 75].map((pct) => (
              <div
                key={pct}
                className="pointer-events-none absolute left-1.5 right-1.5 h-px bg-slate-700/80"
                style={{ bottom: `${pct}%` }}
              />
            ))}

            {/* Machined T-Handle Lever Knob */}
            <div
              className="pointer-events-none absolute left-0.5 right-0.5 h-5 rounded-md bg-gradient-to-b from-slate-200 to-slate-400 border border-slate-900 shadow-md flex items-center justify-center"
              style={{ bottom: `calc(${throttle * 100}% * 0.82)` }}
            >
              <div
                className={`w-5 h-1 rounded-full ${
                  throttle > 0.02 ? 'bg-amber-600' : 'bg-slate-600'
                }`}
              />
            </div>
          </div>
        </div>

        {/* 1-Tap Idle Reset */}
        <button
          type="button"
          onClick={() => onThrottleChange(0)}
          disabled={throttle === 0}
          className={`w-full px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
            throttle === 0
              ? 'bg-slate-800/50 text-slate-500 cursor-default'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
          }`}
        >
          Cut Idle
        </button>
      </div>
    </div>
  );
};
