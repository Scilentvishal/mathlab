import { useMemo, useState } from 'react';
import { Tex } from '@/components/Math';
import { Notice } from '@/components/Layout';
import { PlotFrame } from '@/components/PlotFrame';
import { parseNumericInput } from '@/features/practice/validation';
import { MathError } from '@/core/errors';
import { checkEquivalentStep, checkProposedRoot, solveEquation, SUPPORTED_EQUATIONS, type Solution } from '@/core/solver/equationSolver';
import { formatNumber } from '@/core/solver/format';
import { samplePath, toPx, type Viewport } from '@/core/visualization/viewport';

const EXAMPLES = ['3x + 5 = 2x - 7', 'x^2 - 5x + 6 = 0', '2(x-1)^2 = 8', 'x^2 + 2x + 5 = 0'];

function SolutionGraph({ s }: { s: Solution }) {
  const [a, b, c] = s.coefficients;
  const view = useMemo<Viewport>(() => {
    const xs = s.roots.length ? s.roots : [0];
    const vx = a !== 0 ? -b / (2 * a) : (s.roots[0] ?? 0);
    const span = Math.max(6, ...xs.map((r) => Math.abs(r - vx) * 1.6));
    const f = (x: number): number => a * x * x + b * x + c;
    const ys = [f(vx - span), f(vx + span), f(vx), 0];
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    const pad = Math.max(2, (hi - lo) * 0.15);
    return { xMin: vx - span, xMax: vx + span, yMin: lo - pad, yMax: hi + pad, width: 560, height: 340 };
  }, [a, b, c, s.roots]);
  return (
    <PlotFrame viewport={view} label={`Graph of y = ${a}xÂ² + ${b}x + ${c}; roots are where it crosses the x-axis`}>
      <path d={samplePath((x) => a * x * x + b * x + c, view, 240)} fill="none" className="stroke-indigo-600" strokeWidth={3} />
      {s.roots.map((r) => <circle key={r} cx={toPx(view, r, 0).px} cy={toPx(view, r, 0).py} r={7} className="fill-rose-600 stroke-white" strokeWidth={2} />)}
    </PlotFrame>
  );
}

export default function SolverView() {
  const [input, setInput] = useState('x^2 - 5x + 6 = 0');
  const [solution, setSolution] = useState<Solution | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hints, setHints] = useState(0);
  const [proposed, setProposed] = useState('');
  const [stepEq, setStepEq] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const run = (text: string): void => {
    setHints(0); setFeedback(null);
    try { setSolution(solveEquation(text)); setError(null); }
    catch (e) { setSolution(null); setError(e instanceof MathError ? e.message : 'Unexpected error while solving.'); }
  };
  const safe = (fn: () => { isCorrect: boolean; message: string }): void => {
    try { const r = fn(); setFeedback({ ok: r.isCorrect, msg: r.message }); }
    catch (e) { setFeedback({ ok: false, msg: e instanceof MathError ? e.message : 'Could not check that input.' }); }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <h2 className="mb-1 text-3xl font-bold">Step-by-step equation solver</h2>
      <div className="mb-3 rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800">
        <p className="font-semibold">Supported equation types</p>
        <ul className="list-disc pl-5">{SUPPORTED_EQUATIONS.map((e) => <li key={e}>{e}</li>)}</ul>
        <p className="mt-1">Anything else is rejected with an explanation â€” the solver never guesses.</p>
      </div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(input); }}>
        <label htmlFor="eq" className="sr-only">Equation</label>
        <input id="eq" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-3 py-2 font-mono text-lg dark:border-slate-600 dark:bg-slate-900" aria-describedby="eq-help" />
        <button type="submit" className="rounded bg-indigo-600 px-5 py-2 font-medium text-white hover:bg-indigo-700">Solve</button>
      </form>
      <p id="eq-help" className="mt-1 text-xs text-slate-600 dark:text-slate-300">Write powers as x^2 and multiplication as 3x or 3*x. Examples:{' '}
        {EXAMPLES.map((ex) => <button key={ex} type="button" className="mr-2 underline" onClick={() => { setInput(ex); run(ex); }}>{ex}</button>)}</p>

      {error && <div className="mt-3"><Notice tone="warn">{error}</Notice></div>}

      {solution && (
        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-emerald-400 bg-emerald-50 p-3 dark:bg-emerald-950">
            <p className="font-semibold">Result ({solution.type} equation in {solution.variable})</p>
            <p className="text-lg">
              {solution.status === 'solutions' && solution.roots.map((r, i) => <span key={i} className="mr-4"><Tex latex={`${solution.variable} = ${formatNumber(r)}`} /></span>)}
              {solution.status === 'no-real-solution' && 'No real solutions.'}
              {solution.status === 'no-solution' && 'No solution (the equation is a contradiction).'}
              {solution.status === 'all-reals' && 'Every real number is a solution (identity).'}
            </p>
          </div>
          <ol className="space-y-3">
            {solution.steps.map((s, i) => (
              <li key={i} className="rounded-lg border border-slate-300 p-3 dark:border-slate-600">
                <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">Step {i + 1}: {s.rule}</p>
                <div className="overflow-x-auto py-1 text-lg"><Tex latex={s.latex} display /></div>
                <p className="text-sm"><strong>Why: </strong>{s.reason}</p>
              </li>
            ))}
          </ol>
          {solution.type === 'quadratic' || solution.roots.length > 0 ? <SolutionGraph s={solution} /> : null}

          <section className="rounded-lg bg-slate-100 p-3 dark:bg-slate-800" aria-label="Hints and answer checking">
            <h3 className="font-semibold">Stuck? Try it yourself first</h3>
            <button type="button" className="my-2 rounded border px-3 py-1 text-sm" disabled={hints >= solution.hints.length} onClick={() => setHints((h) => h + 1)}>
              {hints === 0 ? 'Show hint' : 'Show next hint'} ({hints}/{solution.hints.length})
            </button>
            <ol className="list-decimal pl-6 text-sm">{solution.hints.slice(0, hints).map((h, i) => <li key={i}>{h}</li>)}</ol>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="prop">Your answer</label>
              <input id="prop" value={proposed} onChange={(e) => setProposed(e.target.value)} placeholder={`Your value of ${solution.variable}`} className="rounded border px-2 py-1 dark:bg-slate-900" />
              <button type="button" className="rounded bg-slate-700 px-3 py-1 text-sm text-white" onClick={() => safe(() => checkProposedRoot(input, parseNumericInput(proposed)))}>Check my answer</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="stepeq">Your intermediate equation</label>
              <input id="stepeq" value={stepEq} onChange={(e) => setStepEq(e.target.value)} placeholder="Your intermediate equation, e.g. x = 3" className="min-w-0 flex-1 rounded border px-2 py-1 font-mono dark:bg-slate-900" />
              <button type="button" className="rounded bg-slate-700 px-3 py-1 text-sm text-white" onClick={() => safe(() => checkEquivalentStep(input, stepEq))}>Check my step</button>
            </div>
            {feedback && <p role="status" className={`mt-2 text-sm font-medium ${feedback.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>{feedback.msg}</p>}
          </section>
        </div>
      )}
    </div>
  );
}

