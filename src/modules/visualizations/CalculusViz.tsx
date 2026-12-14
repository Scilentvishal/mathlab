import { useMemo, useState } from 'react';
import { PlotFrame } from '@/components/PlotFrame';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { derivativeAt, integrate, riemannSum, secantSlope, type Fn } from '@/core/mathematics/calculus';
import { samplePath, toPx, type Viewport } from '@/core/visualization/viewport';
import { formatNumber } from '@/core/solver/format';

interface FnDef { id: string; label: string; f: Fn; exactIntegral?: (a: number, b: number) => number; view: Viewport }
const mk = (xMin: number, xMax: number, yMin: number, yMax: number): Viewport => ({ xMin, xMax, yMin, yMax, width: 640, height: 420 });

const FUNCTIONS: readonly FnDef[] = [
  { id: 'sq', label: 'f(x) = x²', f: (x) => x * x, exactIntegral: (a, b) => (b ** 3 - a ** 3) / 3, view: mk(-4, 4, -2, 10) },
  { id: 'cubic', label: 'f(x) = x³ − 3x', f: (x) => x ** 3 - 3 * x, exactIntegral: (a, b) => (b ** 4 - a ** 4) / 4 - (3 * (b * b - a * a)) / 2, view: mk(-3, 3, -5, 5) },
  { id: 'sin', label: 'f(x) = sin x', f: Math.sin, exactIntegral: (a, b) => Math.cos(a) - Math.cos(b), view: mk(-1, 7, -1.8, 1.8) },
  { id: 'exp', label: 'f(x) = eˣ', f: Math.exp, exactIntegral: (a, b) => Math.exp(b) - Math.exp(a), view: mk(-3, 3, -2, 12) },
];

export default function CalculusViz() {
  const [id, setId] = useState('sq');
  const def = FUNCTIONS.find((f) => f.id === id) ?? (FUNCTIONS[0] as FnDef);
  const v = def.view;
  const [x0, setX0] = useState(1);
  const [h, setH] = useState(1);
  const [lo, setLo] = useState(0);
  const [hi, setHi] = useState(2);
  const [n, setN] = useState(8);
  const [rule, setRule] = useState<'left' | 'right' | 'mid'>('left');

  const x0c = Math.min(Math.max(x0, v.xMin + 0.5), v.xMax - 0.5);
  const slopeSecant = h === 0 ? NaN : secantSlope(def.f, x0c, x0c + h);
  const slopeTan = derivativeAt(def.f, x0c);
  const y0 = def.f(x0c);
  const [a, b] = lo < hi ? [lo, hi] : [hi, lo];
  const area = useMemo(() => (b > a ? integrate(def.f, a, b) : 0), [def, a, b]);
  const sum = useMemo(() => (b > a ? riemannSum(def.f, a, b, n, rule) : 0), [def, a, b, n, rule]);
  const exact = def.exactIntegral && b > a ? def.exactIntegral(a, b) : null;
  const lineY = (slope: number) => (x: number) => y0 + slope * (x - x0c);
  const rects = useMemo(() => {
    if (!(b > a)) return [];
    const w = (b - a) / n;
    return Array.from({ length: n }, (_, i) => {
      const xl = a + i * w;
      const xs = rule === 'left' ? xl : rule === 'right' ? xl + w : xl + w / 2;
      return { xl, w, y: def.f(xs) };
    });
  }, [def, a, b, n, rule]);

  return (
    <VizLayout
      controls={
        <>
          <label className="flex items-center gap-2 text-sm font-medium">Function
            <select value={id} onChange={(e) => setId(e.target.value)} className="rounded border bg-white px-2 py-1 dark:bg-slate-800">
              {FUNCTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
          <h4 className="font-semibold">Secant → tangent</h4>
          <Slider label="Point x" value={x0} min={v.xMin + 0.5} max={v.xMax - 0.5} step={0.1} onChange={setX0} />
          <Slider label="Gap h" value={h} min={-2} max={2} step={0.05} onChange={setH} />
          <Readout rows={[
            { label: 'Secant slope', value: h === 0 ? 'undefined (h = 0)' : formatNumber(slopeSecant), tone: h === 0 ? 'warn' : undefined },
            { label: "Tangent slope f'(x)", value: formatNumber(slopeTan) },
            { label: 'Difference', value: h === 0 ? '—' : formatNumber(Math.abs(slopeSecant - slopeTan)) },
          ]} />
          <h4 className="font-semibold">Area under the curve</h4>
          <Slider label="From a" value={lo} min={v.xMin} max={v.xMax} step={0.1} onChange={setLo} />
          <Slider label="To b" value={hi} min={v.xMin} max={v.xMax} step={0.1} onChange={setHi} />
          <Slider label="Rectangles n" value={n} min={1} max={100} step={1} onChange={setN} />
          <div role="radiogroup" aria-label="Riemann rule" className="flex gap-3 text-sm">
            {(['left', 'mid', 'right'] as const).map((r) => (
              <label key={r} className="flex items-center gap-1"><input type="radio" name="rule" checked={rule === r} onChange={() => setRule(r)} />{r}</label>
            ))}
          </div>
          {b > a ? (
            <Readout rows={[
              { label: `Riemann sum (${rule})`, value: formatNumber(sum) },
              { label: 'Simpson integral', value: formatNumber(area) },
              ...(exact !== null ? [{ label: 'Exact value', value: formatNumber(exact) }] : []),
              { label: 'Error of rectangles', value: formatNumber(Math.abs(sum - area)) },
            ]} />
          ) : <Notice tone="warn">Choose b greater than a.</Notice>}
          <Notice>Slope shown is the numerical derivative (central difference); area is Simpson's rule. Signed area: parts below the x-axis count as negative.</Notice>
        </>
      }
    >
      <PlotFrame viewport={v} label={`Graph of ${def.label} with tangent, secant and shaded rectangles`}>
        {rects.map((r, i) => {
          const p = toPx(v, r.xl, r.y);
          const o = toPx(v, r.xl, 0);
          const wpx = toPx(v, r.xl + r.w, 0).px - o.px;
          return <rect key={i} x={o.px} y={Math.min(p.py, o.py)} width={wpx} height={Math.abs(p.py - o.py)} className={r.y >= 0 ? 'fill-indigo-400/40 stroke-indigo-600' : 'fill-rose-400/40 stroke-rose-600'} strokeWidth={0.8} />;
        })}
        <path d={samplePath(def.f, v, 300)} fill="none" className="stroke-slate-900 dark:stroke-white" strokeWidth={3} />
        <path d={samplePath(lineY(slopeTan), v, 2)} fill="none" className="stroke-emerald-600" strokeWidth={2.5} />
        {h !== 0 && <path d={samplePath(lineY(slopeSecant), v, 2)} fill="none" className="stroke-orange-500" strokeWidth={2.5} strokeDasharray="7 5" />}
        <circle cx={toPx(v, x0c, y0).px} cy={toPx(v, x0c, y0).py} r={6} className="fill-emerald-600 stroke-white" strokeWidth={2} />
        {h !== 0 && <circle cx={toPx(v, x0c + h, def.f(x0c + h)).px} cy={toPx(v, x0c + h, def.f(x0c + h)).py} r={6} className="fill-orange-500 stroke-white" strokeWidth={2} />}
        <text x={10} y={20} fontSize={13} className="fill-emerald-700 dark:fill-emerald-300">— tangent</text>
        <text x={90} y={20} fontSize={13} className="fill-orange-600 dark:fill-orange-300">- - secant</text>
      </PlotFrame>
    </VizLayout>
  );
}
