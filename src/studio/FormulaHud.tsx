import { Tex } from '@/components/Math';
import type { FormulaMetric } from '@/core/mathematics/solids3d';

interface FormulaHudProps {
  readonly title: string;
  readonly metrics: readonly FormulaMetric[];
  readonly badge?: string | undefined;
}

const fmt = (n: number): string => (Math.abs(n) >= 1000 ? n.toFixed(1) : n.toFixed(2));

export function FormulaHud({ title, metrics, badge }: FormulaHudProps) {
  return (
    <div
      aria-label="Live Formula Readout"
      className="pointer-events-auto flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-950/85 px-3 py-2 shadow-2xl backdrop-blur-md"
    >
      <div className="mr-1 hidden border-r border-slate-800 pr-3 sm:block">
        <p className="text-[10px] font-semibold tracking-wider text-cyan-400 uppercase">{title}</p>
        {badge && <p className="text-[11px] font-medium text-slate-300">{badge}</p>}
      </div>
      {metrics.map((m) => (
        <div
          key={m.label}
          className="rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">{m.label}</span>
            <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
              {fmt(m.value)}{m.unit ? ` ${m.unit}` : ''}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-200">
            <Tex latex={m.latex} />
          </div>
        </div>
      ))}
    </div>
  );
}
