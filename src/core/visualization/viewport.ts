export interface Viewport {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
  readonly width: number;
  readonly height: number;
}

export function toPx(v: Viewport, x: number, y: number): { px: number; py: number } {
  return {
    px: ((x - v.xMin) / (v.xMax - v.xMin)) * v.width,
    py: v.height - ((y - v.yMin) / (v.yMax - v.yMin)) * v.height,
  };
}

export function fromPx(v: Viewport, px: number, py: number): { x: number; y: number } {
  return {
    x: v.xMin + (px / v.width) * (v.xMax - v.xMin),
    y: v.yMin + ((v.height - py) / v.height) * (v.yMax - v.yMin),
  };
}

/** "Nice" tick positions (1, 2, 5 × 10^k) within [min, max]. */
export function niceTicks(min: number, max: number, target = 8): number[] {
  const span = max - min;
  if (!(span > 0) || !Number.isFinite(span)) return [];
  const raw = span / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;
  const ticks: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-9; t += step) ticks.push(Number(t.toPrecision(12)));
  return ticks;
}

/**
 * Build an SVG path for y = f(x). Splits the path at non-finite values and at huge jumps
 * (vertical asymptotes such as tan x) instead of drawing misleading connecting lines.
 */
export function samplePath(f: (x: number) => number, v: Viewport, samples = 300): string {
  const parts: string[] = [];
  let pen = false;
  let prevPy = 0;
  for (let i = 0; i <= samples; i += 1) {
    const x = v.xMin + ((v.xMax - v.xMin) * i) / samples;
    const y = f(x);
    if (!Number.isFinite(y)) { pen = false; continue; }
    const { px, py } = toPx(v, x, y);
    const jump = pen && Math.abs(py - prevPy) > v.height * 2;
    const offscreen = py < -v.height * 3 || py > v.height * 4;
    if (offscreen) { pen = false; continue; }
    parts.push(`${pen && !jump ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`);
    pen = true;
    prevPy = py;
  }
  return parts.join('');
}
