import { useState } from 'react';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { bayesPosterior } from '@/core/mathematics/probability';
import { MathError } from '@/core/errors';
import { formatNumber } from '@/core/solver/format';

const POP = 10000;

export default function BayesViz() {
  const [prev, setPrev] = useState(1);
  const [sens, setSens] = useState(99);
  const [fpr, setFpr] = useState(5);

  let posterior: number | null = null;
  let error: string | null = null;
  try {
    posterior = (bayesPosterior([prev / 100, 1 - prev / 100], [sens / 100, fpr / 100]) as [number, number])[0];
  } catch (e) {
    error = e instanceof MathError ? e.message : 'Invalid inputs';
  }
  const sick = Math.round((POP * prev) / 100);
  const healthy = POP - sick;
  const tp = Math.round((sick * sens) / 100);
  const fn = sick - tp;
  const fp = Math.round((healthy * fpr) / 100);
  const tn = healthy - fp;
  const positives = tp + fp;
  const boxes = [
    { label: 'Sick, test positive (true +)', n: tp, cls: 'bg-rose-500' },
    { label: 'Healthy, test positive (false +)', n: fp, cls: 'bg-amber-500' },
    { label: 'Sick, test negative (false −)', n: fn, cls: 'bg-rose-200 dark:bg-rose-900' },
    { label: 'Healthy, test negative (true −)', n: tn, cls: 'bg-emerald-200 dark:bg-emerald-900' },
  ];

  return (
    <VizLayout
      controls={
        <>
          <Slider label="Prevalence" value={prev} min={0.1} max={50} step={0.1} unit="%" onChange={setPrev} />
          <Slider label="Sensitivity" value={sens} min={50} max={100} step={1} unit="%" onChange={setSens} />
          <Slider label="False positive" value={fpr} min={0} max={30} step={0.5} unit="%" onChange={setFpr} />
          {error ? <Notice tone="warn">{error}</Notice> : (
            <Readout rows={[
              { label: 'Positive tests (of 10,000)', value: positives },
              { label: 'Truly sick among positives', value: positives === 0 ? '—' : `${tp} of ${positives}` },
              { label: 'P(sick | positive) — Bayes', value: posterior === null ? '—' : formatNumber(posterior), tone: 'ok' },
              { label: 'Frequency-table check', value: positives === 0 ? '—' : formatNumber(tp / positives) },
            ]} />
          )}
          <Notice>Even a very accurate test can give mostly false alarms when the condition is rare. The two last rows agree (up to rounding of whole people) — one by formula, one by counting.</Notice>
        </>
      }
    >
      <p className="mb-2 text-sm">Imagine {POP.toLocaleString()} people:</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {boxes.map((b) => (
          <div key={b.label} className="rounded-lg border border-slate-300 p-3 dark:border-slate-600">
            <div className={`mb-2 h-3 rounded ${b.cls}`} style={{ width: `${Math.max(2, (b.n / POP) * 100)}%` }} />
            <p className="text-sm">{b.label}</p>
            <p className="text-xl font-semibold tabular-nums">{b.n.toLocaleString()}</p>
          </div>
        ))}
      </div>
    </VizLayout>
  );
}
