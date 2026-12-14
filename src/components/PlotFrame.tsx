import { type ReactNode } from 'react';
import { niceTicks, toPx, type Viewport } from '@/core/visualization/viewport';

interface PlotFrameProps {
  readonly viewport: Viewport;
  readonly label: string;
  readonly children?: ReactNode;
  readonly showGrid?: boolean;
  readonly onPointerMove?: (e: React.PointerEvent<SVGSVGElement>) => void;
  readonly onPointerUp?: (e: React.PointerEvent<SVGSVGElement>) => void;
  readonly svgRef?: React.Ref<SVGSVGElement>;
}

/** Shared SVG coordinate plane with grid, axes and tick labels. Visualizations render inside as children. */
export function PlotFrame({ viewport: v, label, children, showGrid = true, onPointerMove, onPointerUp, svgRef }: PlotFrameProps) {
  const xt = niceTicks(v.xMin, v.xMax, 10);
  const yt = niceTicks(v.yMin, v.yMax, 8);
  const origin = toPx(v, 0, 0);
  const axisX = Math.min(Math.max(origin.py, 0), v.height);
  const axisY = Math.min(Math.max(origin.px, 0), v.width);
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${v.width} ${v.height}`}
      role="img"
      aria-label={label}
      className="w-full h-auto max-h-[70vh] touch-none select-none rounded-lg border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {showGrid && xt.map((t) => <line key={`gx${t}`} x1={toPx(v, t, 0).px} x2={toPx(v, t, 0).px} y1={0} y2={v.height} className="stroke-slate-200 dark:stroke-slate-700" strokeWidth={1} />)}
      {showGrid && yt.map((t) => <line key={`gy${t}`} y1={toPx(v, 0, t).py} y2={toPx(v, 0, t).py} x1={0} x2={v.width} className="stroke-slate-200 dark:stroke-slate-700" strokeWidth={1} />)}
      <line x1={0} x2={v.width} y1={axisX} y2={axisX} className="stroke-slate-500" strokeWidth={1.5} />
      <line y1={0} y2={v.height} x1={axisY} x2={axisY} className="stroke-slate-500" strokeWidth={1.5} />
      {xt.filter((t) => t !== 0).map((t) => <text key={`tx${t}`} x={toPx(v, t, 0).px} y={Math.min(axisX + 15, v.height - 3)} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300" fontSize={12}>{t}</text>)}
      {yt.filter((t) => t !== 0).map((t) => <text key={`ty${t}`} y={toPx(v, 0, t).py + 4} x={Math.min(axisY + 5, v.width - 28)} className="fill-slate-600 dark:fill-slate-300" fontSize={12}>{t}</text>)}
      {children}
    </svg>
  );
}
