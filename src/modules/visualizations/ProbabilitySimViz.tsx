import { useMemo, useState } from 'react';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { createRng, simulateCoins, simulateDice, twoDiceSumProbability, randomInt } from '@/core/mathematics/probability';

type Mode = 'die' | 'coin' | 'two-dice';
const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;

export default function ProbabilitySimViz() {
  const [mode, setMode] = useState<Mode>('die');
  const [trials, setTrials] = useState(60);
  const [seed, setSeed] = useState(1);

  // Pure derivation from (mode, trials, seed): deterministic, no timers or animation loops.
  const data = useMemo(() => {
    const rng = createRng(seed);
    if (mode === 'die') {
      const counts = simulateDice(rng, trials);
      return { labels: ['1', '2', '3', '4', '5', '6'], counts, theory: counts.map(() => 1 / 6) };
    }
    if (mode === 'coin') {
      const { heads, tails } = simulateCoins(rng, trials);
      return { labels: ['Heads', 'Tails'], counts: [heads, tails], theory: [0.5, 0.5] };
    }
    const counts = new Array<number>(11).fill(0);
    for (let i = 0; i < trials; i += 1) (counts[randomInt(rng, 1, 6) + randomInt(rng, 1, 6) - 2] as number) += 1;
    return { labels: Array.from({ length: 11 }, (_, i) => String(i + 2)), counts, theory: Array.from({ length: 11 }, (_, i) => twoDiceSumProbability(i + 2)) };
  }, [mode, trials, seed]);

  const maxRel = Math.max(...data.counts.map((c) => c / trials), ...data.theory) * 1.1;
  const maxDev = Math.max(...data.counts.map((c, i) => Math.abs(c / trials - (data.theory[i] as number))));

  return (
    <VizLayout
      controls={
        <>
          <div role="radiogroup" aria-label="Experiment" className="flex flex-wrap gap-3 text-sm">
            {([['die', 'One die'], ['coin', 'Coin'], ['two-dice', 'Sum of two dice']] as const).map(([m, l]) => (
              <label key={m} className="flex items-center gap-1"><input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} />{l}</label>
            ))}
          </div>
          <Slider label="Trials" value={trials} min={10} max={5000} step={10} onChange={setTrials} />
          <button type="button" className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700" onClick={() => setSeed((s) => s + 1)}>Run again (new random seed {seed + 1})</button>
          <Readout rows={[
            { label: 'Trials', value: trials },
            { label: 'Seed', value: seed },
            { label: 'Largest gap from theory', value: pct(maxDev) },
          ]} />
          <Notice>Increase the number of trials: the bars (observed frequency) move toward the markers (theoretical probability). Short runs can differ a lot â€” that is normal. The seed makes every run reproducible.</Notice>
        </>
      }
    >
      <svg viewBox="0 0 640 380" role="img" aria-label="Observed versus theoretical frequencies" className="w-full rounded-lg border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900">
        {data.counts.map((c, i) => {
          const bw = 600 / data.counts.length;
          const x = 20 + i * bw;
          const rel = c / trials;
          const hgt = (rel / maxRel) * 300;
          const th = ((data.theory[i] as number) / maxRel) * 300;
          return (
            <g key={i}>
              <rect x={x + 4} y={330 - hgt} width={bw - 8} height={hgt} className="fill-indigo-500" />
              <line x1={x} x2={x + bw} y1={330 - th} y2={330 - th} className="stroke-rose-600" strokeWidth={3} />
              <text x={x + bw / 2} y={350} textAnchor="middle" fontSize={13} className="fill-slate-700 dark:fill-slate-200">{data.labels[i]}</text>
              <text x={x + bw / 2} y={Math.max(326 - hgt, 14)} textAnchor="middle" fontSize={11} className="fill-slate-700 dark:fill-slate-200">{pct(rel)}</text>
            </g>
          );
        })}
        <text x={20} y={372} fontSize={12} className="fill-rose-700 dark:fill-rose-300">red line = theoretical probability</text>
      </svg>
    </VizLayout>
  );
}

