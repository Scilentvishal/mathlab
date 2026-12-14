import { useMemo, useState } from 'react';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { apNthTerm, apSum, gpNthTerm, gpSum, partialSums } from '@/core/mathematics/sequences';
import { MathError } from '@/core/errors';
import { gpSumToInfinity } from '@/core/mathematics/sequences';
import { formatNumber } from '@/core/solver/format';

export default function SequencesViz() {
  const [kind, setKind] = useState<'ap' | 'gp'>('ap');
  const [a, setA] = useState(2);
  const [step, setStep] = useState(3); // d or r
  const [n, setN] = useState(10);

  const terms = useMemo(
    () => Array.from({ length: n }, (_, i) => (kind === 'ap' ? apNthTerm(a, step, i + 1) : gpNthTerm(a, step, i + 1))),
    [kind, a, step, n],
  );
  const sums = useMemo(() => partialSums(terms), [terms]);
  const formulaSum = kind === 'ap' ? apSum(a, step, n) : gpSum(a, step, n);
  let infinite: string;
  try { infinite = formatNumber(gpSumToInfinity(a, step)); } catch (e) { infinite = e instanceof MathError ? 'does not converge (|r| ≥ 1)' : '—'; }

  const maxAbs = Math.max(1e-9, ...sums.map(Math.abs), ...terms.map(Math.abs));
  const bw = 600 / n;
  const yOf = (v: number): number => 180 - (v / maxAbs) * 160;

  return (
    <VizLayout
      controls={
        <>
          <div role="radiogroup" aria-label="Sequence type" className="flex gap-4 text-sm">
            <label className="flex items-center gap-1"><input type="radio" name="seq" checked={kind === 'ap'} onChange={() => { setKind('ap'); setStep(3); }} />Arithmetic (AP)</label>
            <label className="flex items-center gap-1"><input type="radio" name="seq" checked={kind === 'gp'} onChange={() => { setKind('gp'); setStep(0.5); }} />Geometric (GP)</label>
          </div>
          <Slider label="First term a" value={a} min={-10} max={10} step={1} onChange={setA} />
          {kind === 'ap'
            ? <Slider label="Difference d" value={step} min={-5} max={5} step={0.5} onChange={setStep} />
            : <Slider label="Ratio r" value={step} min={-1.5} max={2} step={0.1} onChange={setStep} />}
          <Slider label="Terms n" value={n} min={2} max={25} step={1} onChange={setN} />
          <Readout rows={[
            { label: `Term a_${n}`, value: formatNumber(terms[n - 1] as number) },
            { label: `Sum S_${n} (formula)`, value: formatNumber(formulaSum) },
            { label: `Sum S_${n} (adding terms)`, value: formatNumber(sums[n - 1] as number) },
            ...(kind === 'gp' ? [{ label: 'Sum to infinity', value: infinite }] : []),
          ]} />
          <Notice>Blue bars: terms. Orange line: partial sums. {kind === 'gp' ? 'When |r| < 1 the partial sums level off — the series converges.' : 'An AP with d ≠ 0 grows without bound.'}</Notice>
        </>
      }
    >
      <svg viewBox="0 0 640 360" role="img" aria-label="Terms and partial sums" className="w-full rounded-lg border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900">
        <g transform="translate(20,20)">
          <line x1={0} x2={600} y1={yOf(0)} y2={yOf(0)} className="stroke-slate-500" />
          {terms.map((t, i) => (
            <rect key={i} x={i * bw + 2} y={Math.min(yOf(t), yOf(0))} width={Math.max(bw - 4, 1)} height={Math.abs(yOf(t) - yOf(0))} className="fill-sky-500" />
          ))}
          <polyline fill="none" className="stroke-orange-500" strokeWidth={3} points={sums.map((s, i) => `${i * bw + bw / 2},${yOf(s)}`).join(' ')} />
          {sums.map((s, i) => <circle key={i} cx={i * bw + bw / 2} cy={yOf(s)} r={3.5} className="fill-orange-500" />)}
          {kind === 'gp' && Math.abs(step) < 1 && <line x1={0} x2={600} y1={yOf(a / (1 - step))} y2={yOf(a / (1 - step))} className="stroke-emerald-600" strokeDasharray="6 4" strokeWidth={2} />}
        </g>
      </svg>
    </VizLayout>
  );
}
