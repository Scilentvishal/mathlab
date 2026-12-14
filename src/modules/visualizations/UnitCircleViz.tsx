import { useRef, useState } from 'react';
import { PlotFrame } from '@/components/PlotFrame';
import { Slider } from '@/components/Slider';
import { Notice, Readout, VizLayout } from '@/components/Layout';
import { tanDeg, toRadians, unitCirclePoint } from '@/core/mathematics/trigonometry';
import { fromPx, samplePath, toPx, type Viewport } from '@/core/visualization/viewport';
import { formatNumber } from '@/core/solver/format';

const circleView: Viewport = { xMin: -1.6, xMax: 1.6, yMin: -1.3, yMax: 1.3, width: 480, height: 390 };
const waveView: Viewport = { xMin: 0, xMax: 360, yMin: -1.5, yMax: 1.5, width: 480, height: 200 };

export default function UnitCircleViz() {
  const [deg, setDeg] = useState(30);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const { cos, sin } = unitCirclePoint(deg);
  const tan = tanDeg(deg);
  const O = toPx(circleView, 0, 0);
  const P = toPx(circleView, cos, sin);
  const Cx = toPx(circleView, cos, 0);
  const r = O.px - toPx(circleView, -1, 0).px;

  const onMove = (e: React.PointerEvent<SVGSVGElement>): void => {
    if (!drag.current || !svg.current) return;
    const box = svg.current.getBoundingClientRect();
    const p = fromPx(circleView, ((e.clientX - box.left) / box.width) * circleView.width, ((e.clientY - box.top) / box.height) * circleView.height);
    const d = (Math.atan2(p.y, p.x) * 180) / Math.PI;
    setDeg(Math.round(((d % 360) + 360) % 360));
  };
  const wx = (x: number): number => toPx(waveView, x, 0).px;

  return (
    <VizLayout
      controls={
        <>
          <Slider label="Angle θ" value={deg} min={0} max={360} step={1} unit="°" onChange={setDeg} />
          <Readout rows={[
            { label: 'θ in radians', value: `${formatNumber(toRadians(deg))} (${formatNumber(deg / 180)}π)` },
            { label: 'cos θ (x)', value: formatNumber(cos) },
            { label: 'sin θ (y)', value: formatNumber(sin) },
            { label: 'tan θ', value: tan === null ? 'undefined (cos θ = 0)' : formatNumber(tan), tone: tan === null ? 'warn' : undefined },
            { label: 'sin² + cos²', value: formatNumber(sin * sin + cos * cos) },
          ]} />
          <Notice>The point (cos θ, sin θ) always lies on the circle x² + y² = 1, which is why sin²θ + cos²θ = 1.</Notice>
          <PlotFrame viewport={waveView} label="Sine and cosine graphs with current angle marked">
            <path d={samplePath((x) => Math.sin(toRadians(x)), waveView, 180)} fill="none" className="stroke-rose-600" strokeWidth={2.5} />
            <path d={samplePath((x) => Math.cos(toRadians(x)), waveView, 180)} fill="none" className="stroke-sky-600" strokeWidth={2.5} />
            <line x1={wx(deg)} x2={wx(deg)} y1={0} y2={waveView.height} className="stroke-slate-500" strokeDasharray="5 4" />
            <circle cx={wx(deg)} cy={toPx(waveView, 0, sin).py} r={5} className="fill-rose-600" />
            <circle cx={wx(deg)} cy={toPx(waveView, 0, cos).py} r={5} className="fill-sky-600" />
            <text x={8} y={16} fontSize={13} className="fill-rose-700 dark:fill-rose-300">sin θ</text>
            <text x={60} y={16} fontSize={13} className="fill-sky-700 dark:fill-sky-300">cos θ</text>
          </PlotFrame>
        </>
      }
    >
      <PlotFrame viewport={circleView} label={`Unit circle with angle ${deg} degrees`} svgRef={svg} onPointerMove={onMove} onPointerUp={() => { drag.current = false; }}>
        <circle cx={O.px} cy={O.py} r={r} fill="none" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth={2} />
        <line x1={O.px} y1={O.py} x2={P.px} y2={P.py} className="stroke-indigo-600" strokeWidth={3} />
        <line x1={P.px} y1={P.py} x2={Cx.px} y2={Cx.py} className="stroke-rose-600" strokeWidth={3} />
        <line x1={O.px} y1={O.py} x2={Cx.px} y2={Cx.py} className="stroke-sky-600" strokeWidth={3} />
        <path d={`M${O.px + 28},${O.py} A28,28 0 ${deg > 180 ? 1 : 0} 0 ${O.px + 28 * cos},${O.py - 28 * sin}`} fill="none" className="stroke-amber-500" strokeWidth={2.5} />
        <circle cx={P.px} cy={P.py} r={11} tabIndex={0} role="slider" aria-label="Drag around the circle to change the angle" aria-valuenow={deg} aria-valuemin={0} aria-valuemax={360}
          className="cursor-grab fill-indigo-600 stroke-white focus:stroke-amber-400" strokeWidth={3}
          onPointerDown={(e) => { drag.current = true; (e.target as Element).setPointerCapture(e.pointerId); }}
          onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setDeg((d) => (d + 1) % 361); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setDeg((d) => (d + 360) % 361); }} />
        <text x={(P.px + Cx.px) / 2 + (cos >= 0 ? 8 : -8)} y={(P.py + Cx.py) / 2} textAnchor={cos >= 0 ? 'start' : 'end'} fontSize={13} className="fill-rose-700 dark:fill-rose-300">sin θ</text>
        <text x={(O.px + Cx.px) / 2} y={Cx.py + (sin >= 0 ? 16 : -8)} textAnchor="middle" fontSize={13} className="fill-sky-700 dark:fill-sky-300">cos θ</text>
      </PlotFrame>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Drag the blue point around the circle, or focus it and press the arrow keys.</p>
    </VizLayout>
  );
}
