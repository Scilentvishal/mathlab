import { useMemo, useState } from 'react';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { histogram, mean, median, modes, standardDeviation, variance } from '@/core/mathematics/statistics';
import { formatNumber } from '@/core/solver/format';

const MAX_VALUES = 500;

function parseData(text: string): { values: number[]; error: string | null } {
  const tokens = text.split(/[\s,;]+/).filter(Boolean);
  if (tokens.length > MAX_VALUES) return { values: [], error: `Please enter at most ${MAX_VALUES} values.` };
  const values = tokens.map(Number);
  const bad = tokens.find((_, i) => !Number.isFinite(values[i]));
  if (bad !== undefined) return { values: [], error: `"${bad}" is not a number.` };
  return { values, error: null };
}

export default function StatisticsViz() {
  const [text, setText] = useState('2, 4, 4, 4, 5, 5, 7, 9');
  const [bins, setBins] = useState(5);
  const { values, error } = useMemo(() => parseData(text), [text]);
  const ok = !error && values.length > 0;
  const stats = useMemo(() => (ok ? {
    mean: mean(values), median: median(values), modes: modes(values),
    sd: standardDeviation(values), sdSample: values.length > 1 ? standardDeviation(values, true) : null, variance: variance(values),
    hist: histogram(values, bins),
  } : null), [ok, values, bins]);
  const max = stats ? Math.max(...stats.hist.map((b) => b.count)) : 1;

  return (
    <VizLayout
      controls={
        <>
          <label className="block text-sm font-medium" htmlFor="stats-data">Data values (separated by commas or spaces)</label>
          <textarea id="stats-data" value={text} onChange={(e) => setText(e.target.value)} rows={3}
            className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-sm dark:border-slate-600 dark:bg-slate-800" aria-invalid={Boolean(error)} />
          <Slider label="Histogram bins" value={bins} min={1} max={12} step={1} onChange={setBins} />
          {error && <Notice tone="warn">{error}</Notice>}
          {!error && values.length === 0 && <Notice tone="warn">Enter at least one number.</Notice>}
          {stats && (
            <Readout rows={[
              { label: 'Count', value: values.length },
              { label: 'Mean', value: formatNumber(stats.mean) },
              { label: 'Median', value: formatNumber(stats.median) },
              { label: 'Mode', value: stats.modes.length ? stats.modes.map(formatNumber).join(', ') : 'no mode' },
              { label: 'Variance (population)', value: formatNumber(stats.variance) },
              { label: 'Std. deviation (population)', value: formatNumber(stats.sd) },
              { label: 'Std. deviation (sample)', value: stats.sdSample === null ? 'needs ≥ 2 values' : formatNumber(stats.sdSample) },
            ]} />
          )}
          <Notice>Edit the data: every number above and the histogram recompute from the engine. School textbooks use the population formula unless a sample is specified.</Notice>
        </>
      }
    >
      {stats && (
        <svg viewBox="0 0 640 360" role="img" aria-label="Histogram of the data" className="w-full rounded-lg border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900">
          {stats.hist.map((b, i) => {
            const bw = 580 / stats.hist.length;
            const h = (b.count / max) * 250;
            return (
              <g key={i}>
                <rect x={30 + i * bw + 2} y={290 - h} width={bw - 4} height={h} className="fill-indigo-500" />
                <text x={30 + i * bw + bw / 2} y={284 - h} textAnchor="middle" fontSize={13} className="fill-slate-800 dark:fill-slate-100">{b.count}</text>
                <text x={30 + i * bw + bw / 2} y={310} textAnchor="middle" fontSize={11} className="fill-slate-600 dark:fill-slate-300">{formatNumber(b.start)}–{formatNumber(b.end)}</text>
              </g>
            );
          })}
          <line x1={30} x2={610} y1={290} y2={290} className="stroke-slate-500" />
          {[['Mean', stats.mean, 'stroke-rose-600'], ['Median', stats.median, 'stroke-emerald-600']].map(([name, val, cls]) => {
            const lo = Math.min(...values);
            const hiV = Math.max(...values);
            const span = hiV === lo ? 1 : hiV - lo;
            const x = 30 + ((Number(val) - lo) / span) * 580;
            return <g key={String(name)}><line x1={x} x2={x} y1={30} y2={290} className={String(cls)} strokeWidth={2.5} strokeDasharray="6 4" /><text x={x + 4} y={name === 'Mean' ? 26 : 44} fontSize={12} className="fill-slate-800 dark:fill-slate-100">{String(name)}</text></g>;
          })}
        </svg>
      )}
    </VizLayout>
  );
}
