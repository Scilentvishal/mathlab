import { useMemo, useState } from 'react';
import { PlotFrame } from '@/components/PlotFrame';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { Tex } from '@/components/Math';
import { solveQuadratic } from '@/core/mathematics/algebra';
import { samplePath, toPx, type Viewport } from '@/core/visualization/viewport';
import { formatNumber } from '@/core/solver/format';

export default function QuadraticViz() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(-5);
  const [c, setC] = useState(6);

  const result = useMemo(() => (a === 0 ? null : solveQuadratic(a, b, c)), [a, b, c]);
  const view = useMemo<Viewport>(() => {
    const vx = result ? result.vertex.x : 0;
    const span = Math.max(8, ...(result ? result.realRoots.map((r) => Math.abs(r - vx) * 1.6) : [0]));
    const vy = result ? result.vertex.y : c;
    const yspan = Math.max(10, Math.abs(c - vy) * 1.5, 6);
    return { xMin: vx - span, xMax: vx + span, yMin: vy - yspan * 0.6, yMax: vy + yspan * 1.0, width: 640, height: 420 };
  }, [result, c]);
  const f = (x: number): number => a * x * x + b * x + c;

  return (
    <VizLayout
      controls={
        <>
          <Slider label="a (x² coeff.)" value={a} min={-4} max={4} step={0.5} onChange={setA} />
          <Slider label="b (x coeff.)" value={b} min={-10} max={10} step={0.5} onChange={setB} />
          <Slider label="c (constant)" value={c} min={-10} max={10} step={0.5} onChange={setC} />
          {a === 0 ? (
            <Notice tone="warn">a = 0: this is a straight line, not a quadratic. Set a to a non-zero value.</Notice>
          ) : result && (
            <>
              <Readout rows={[
                { label: 'Equation', value: <Tex latex={`${formatNumber(a)}x^2 ${b < 0 ? '-' : '+'} ${formatNumber(Math.abs(b))}x ${c < 0 ? '-' : '+'} ${formatNumber(Math.abs(c))} = 0`} /> },
                { label: 'Discriminant D', value: formatNumber(result.discriminant) },
                { label: 'Roots', value: result.kind === 'complex' ? `none real (complex: ${formatNumber(result.complexRoots[0]?.re ?? 0)} ± ${formatNumber(result.complexRoots[1]?.im ?? 0)}i)` : result.realRoots.map(formatNumber).join(', ') },
                { label: 'Vertex', value: `(${formatNumber(result.vertex.x)}, ${formatNumber(result.vertex.y)})` },
                { label: 'Opens', value: a > 0 ? 'upward (minimum)' : 'downward (maximum)' },
              ]} />
              <Notice>
                {result.kind === 'two-real' && 'D > 0: the parabola crosses the x-axis twice.'}
                {result.kind === 'one-real' && 'D = 0: the parabola just touches the x-axis at its vertex.'}
                {result.kind === 'complex' && 'D < 0: the parabola never meets the x-axis, so there are no real roots.'}
              </Notice>
            </>
          )}
        </>
      }
    >
      <PlotFrame viewport={view} label={`Graph of y = ${a}x² + ${b}x + ${c}`}>
        <path d={samplePath(f, view, 240)} fill="none" className="stroke-indigo-600" strokeWidth={3} />
        {result && (
          <>
            <line y1={0} y2={view.height} x1={toPx(view, result.vertex.x, 0).px} x2={toPx(view, result.vertex.x, 0).px} className="stroke-slate-400" strokeDasharray="6 4" />
            <circle cx={toPx(view, result.vertex.x, result.vertex.y).px} cy={toPx(view, result.vertex.x, result.vertex.y).py} r={6} className="fill-amber-500 stroke-white" strokeWidth={2} />
            {result.realRoots.map((r) => (
              <g key={r}>
                <circle cx={toPx(view, r, 0).px} cy={toPx(view, r, 0).py} r={7} className="fill-rose-600 stroke-white" strokeWidth={2} />
                <text x={toPx(view, r, 0).px} y={toPx(view, r, 0).py - 12} textAnchor="middle" fontSize={13} fontWeight={600} className="fill-rose-700 dark:fill-rose-300">{formatNumber(r)}</text>
              </g>
            ))}
          </>
        )}
      </PlotFrame>
    </VizLayout>
  );
}
