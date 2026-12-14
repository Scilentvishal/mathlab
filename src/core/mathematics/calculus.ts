import { MathError, MathErrorCode, assertFinite } from '../errors';

export type Fn = (x: number) => number;

/** Central difference derivative with step scaled to |x|. Accuracy ≈ O(h²). */
export function derivativeAt(f: Fn, x: number, h = 1e-5): number {
  assertFinite(x, 'x');
  const step = h * Math.max(1, Math.abs(x));
  return (f(x + step) - f(x - step)) / (2 * step);
}

/** Slope of secant through (a, f(a)) and (b, f(b)). */
export function secantSlope(f: Fn, a: number, b: number): number {
  if (a === b) throw new MathError(MathErrorCode.DIVISION_BY_ZERO, 'Secant needs two distinct x-values');
  return (f(b) - f(a)) / (b - a);
}

/** Composite Simpson's rule on [a, b] with an even number of subintervals n. */
export function integrate(f: Fn, a: number, b: number, n = 200): number {
  assertFinite(a, 'a');
  assertFinite(b, 'b');
  if (!Number.isInteger(n) || n < 2 || n % 2 !== 0) throw new MathError(MathErrorCode.INVALID_INPUT, 'n must be an even integer ≥ 2');
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i += 1) s += f(a + i * h) * (i % 2 === 0 ? 2 : 4);
  const v = (s * h) / 3;
  if (!Number.isFinite(v)) throw new MathError(MathErrorCode.DOMAIN, 'Function is not finite on the interval');
  return v;
}

/** Left, right and midpoint Riemann sums for illustrating area under a curve. */
export function riemannSum(f: Fn, a: number, b: number, n: number, rule: 'left' | 'right' | 'mid'): number {
  if (!Number.isInteger(n) || n < 1) throw new MathError(MathErrorCode.INVALID_INPUT, 'n must be a positive integer');
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i += 1) {
    const x = rule === 'left' ? a + i * h : rule === 'right' ? a + (i + 1) * h : a + (i + 0.5) * h;
    s += f(x) * h;
  }
  return s;
}

/**
 * Mean Value Theorem: find c in (a, b) with f'(c) = (f(b) − f(a)) / (b − a)
 * by scanning for a sign change of g(x)=f'(x)−m then bisection. Returns all located points.
 * Caller is responsible for f being continuous on [a,b] and differentiable on (a,b).
 */
export function findMeanValuePoints(f: Fn, a: number, b: number, samples = 400): number[] {
  const m = secantSlope(f, a, b);
  const g: Fn = (x) => derivativeAt(f, x) - m;
  const xs = Array.from({ length: samples + 1 }, (_, i) => a + ((b - a) * i) / samples);
  const found: number[] = [];
  for (let i = 0; i < samples; i += 1) {
    let lo = xs[i] as number;
    let hi = xs[i + 1] as number;
    const glo = g(lo);
    const ghi = g(hi);
    if (glo === 0 && lo > a) found.push(lo);
    if (glo * ghi < 0) {
      for (let k = 0; k < 60; k += 1) {
        const mid = (lo + hi) / 2;
        if (g(lo) * g(mid) <= 0) hi = mid; else lo = mid;
      }
      found.push((lo + hi) / 2);
    }
  }
  return found;
}

/** Limit estimate by approaching `point` from both sides; returns null when sides disagree or blow up. */
export function estimateLimit(f: Fn, point: number, tol = 1e-4): number | null {
  const side = (dir: 1 | -1): number | null => {
    let prev = NaN;
    for (let k = 3; k <= 7; k += 1) {
      const v = f(point + dir * 10 ** -k);
      if (!Number.isFinite(v)) return null;
      prev = v;
    }
    return prev;
  };
  const l = side(-1);
  const r = side(1);
  if (l === null || r === null) return null;
  return Math.abs(l - r) <= tol * Math.max(1, Math.abs(l)) ? (l + r) / 2 : null;
}
