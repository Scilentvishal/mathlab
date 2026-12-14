import { useMemo, useRef, useState } from 'react';
import { PlotFrame } from '@/components/PlotFrame';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { Tex } from '@/components/Math';
import { classifyBySides } from '@/core/mathematics/geometry';
import { fromPx, toPx, type Viewport } from '@/core/visualization/viewport';
import { formatNumber } from '@/core/solver/format';

interface P { x: number; y: number }
const W = 640;
const H = 460;

/** Square erected on segment PQ, on the side away from R. */
function squareOn(p: P, q: P, r: P): P[] {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  let nx = -dy;
  let ny = dx;
  const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  if ((r.x - mid.x) * nx + (r.y - mid.y) * ny > 0) { nx = -nx; ny = -ny; }
  return [p, q, { x: q.x + nx, y: q.y + ny }, { x: p.x + nx, y: p.y + ny }];
}

function fit(points: P[]): Viewport {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = 1;
  const x0 = Math.min(...xs) - pad;
  const x1 = Math.max(...xs) + pad;
  const y0 = Math.min(...ys) - pad;
  const y1 = Math.max(...ys) + pad;
  const scale = Math.max((x1 - x0) / W, (y1 - y0) / H);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return { xMin: cx - (scale * W) / 2, xMax: cx + (scale * W) / 2, yMin: cy - (scale * H) / 2, yMax: cy + (scale * H) / 2, width: W, height: H };
}

export default function PythagorasViz() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const [gamma, setGamma] = useState(90);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const g = (gamma * Math.PI) / 180;
  const C: P = { x: 0, y: 0 };
  const B: P = { x: a, y: 0 };
  const A: P = { x: b * Math.cos(g), y: b * Math.sin(g) };
  const c = Math.hypot(A.x - B.x, A.y - B.y); // law of cosines (equals Pythagoras when γ = 90°)
  const kind = classifyBySides(a, b, Number(c.toFixed(9)));

  const squares = useMemo(
    () => ({ a: squareOn(C, B, A), b: squareOn(C, A, B), c: squareOn(A, B, C) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [a, b, gamma],
  );
  const v = useMemo(() => fit([...squares.a, ...squares.b, ...squares.c]), [squares]);
  const pts = (poly: P[]): string => poly.map((p) => { const t = toPx(v, p.x, p.y); return `${t.px},${t.py}`; }).join(' ');
  const label = (poly: P[], text: string, cls: string) => {
    const m = poly.reduce((s, p) => ({ x: s.x + p.x / 4, y: s.y + p.y / 4 }), { x: 0, y: 0 });
    const t = toPx(v, m.x, m.y);
    return <text x={t.px} y={t.py} textAnchor="middle" dominantBaseline="middle" fontSize={15} fontWeight={600} className={cls}>{text}</text>;
  };

  const drag = (e: React.PointerEvent<SVGSVGElement>): void => {
    if (!dragging.current || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const p = fromPx(v, ((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
    setA(Math.min(15, Math.max(1, Math.round(p.x * 2) / 2)));
  };
  const Bp = toPx(v, B.x, B.y);
  const exact = gamma === 90;

  return (
    <VizLayout
      controls={
        <>
          <Slider label="Leg a" value={a} min={1} max={15} step={0.5} onChange={setA} />
          <Slider label="Leg b" value={b} min={1} max={15} step={0.5} onChange={setB} />
          <Slider label="Angle between a and b" value={gamma} min={30} max={150} step={1} unit="°" onChange={setGamma} />
          <button type="button" className="rounded border px-3 py-1 text-sm" onClick={() => setGamma(90)}>Reset angle to 90°</button>
          <Readout rows={[
            { label: 'a²', value: formatNumber(a * a) },
            { label: 'b²', value: formatNumber(b * b) },
            { label: 'a² + b²', value: formatNumber(a * a + b * b) },
            { label: 'Third side c', value: formatNumber(c) },
            { label: 'c²', value: formatNumber(c * c) },
            { label: 'Triangle type', value: kind ?? 'not a triangle', tone: kind === 'right' ? 'ok' : undefined },
          ]} />
          {exact ? (
            <Notice><Tex latex={`c=\\sqrt{${formatNumber(a)}^2+${formatNumber(b)}^2}=${formatNumber(c)}`} /> — the area of the large square equals the sum of the other two.</Notice>
          ) : (
            <Notice>With an angle other than 90°, c² ≠ a² + b²: c² is {c * c > a * a + b * b ? 'larger (obtuse angle)' : 'smaller (acute angle)'}. This is the converse of the theorem in action.</Notice>
          )}
          <Notice>Illustration, not proof: the diagram shows numeric agreement for the sizes you choose. See the Proof section for the logical argument.</Notice>
        </>
      }
    >
      <PlotFrame viewport={v} label={`Triangle with legs ${a} and ${b}, included angle ${gamma} degrees, with squares on each side`} svgRef={svgRef} showGrid={false}
        onPointerMove={drag} onPointerUp={() => { dragging.current = false; }}>
        <polygon points={pts(squares.a)} className="fill-sky-200/70 stroke-sky-700 dark:fill-sky-800/60" strokeWidth={1.5} />
        <polygon points={pts(squares.b)} className="fill-emerald-200/70 stroke-emerald-700 dark:fill-emerald-800/60" strokeWidth={1.5} />
        <polygon points={pts(squares.c)} className="fill-amber-200/70 stroke-amber-700 dark:fill-amber-800/60" strokeWidth={1.5} />
        <polygon points={pts([C, B, A])} className="fill-white stroke-slate-900 dark:fill-slate-900 dark:stroke-white" strokeWidth={2.5} />
        {label(squares.a, `a² = ${formatNumber(a * a)}`, 'fill-sky-900 dark:fill-sky-100')}
        {label(squares.b, `b² = ${formatNumber(b * b)}`, 'fill-emerald-900 dark:fill-emerald-100')}
        {label(squares.c, `c² = ${formatNumber(c * c)}`, 'fill-amber-900 dark:fill-amber-100')}
        <circle cx={Bp.px} cy={Bp.py} r={11} tabIndex={0} role="slider" aria-label="Drag to change leg a" aria-valuenow={a} aria-valuemin={1} aria-valuemax={15}
          className="cursor-ew-resize fill-indigo-600 stroke-white focus:stroke-amber-400" strokeWidth={3}
          onPointerDown={(e) => { dragging.current = true; (e.target as Element).setPointerCapture(e.pointerId); }}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') setA((x) => Math.min(15, x + 0.5)); if (e.key === 'ArrowLeft') setA((x) => Math.max(1, x - 0.5)); }} />
      </PlotFrame>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Drag the blue point horizontally (or focus it and use arrow keys) to change leg a.</p>
    </VizLayout>
  );
}
