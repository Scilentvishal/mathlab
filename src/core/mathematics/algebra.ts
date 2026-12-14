import { MathError, MathErrorCode, assertFinite } from '../errors';

export type RootKind = 'two-real' | 'one-real' | 'complex';

export interface QuadraticResult {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly discriminant: number;
  readonly kind: RootKind;
  /** Real roots (ascending). Empty for complex roots. */
  readonly realRoots: readonly number[];
  /** Complex roots as {re, im}; both present for kind==='complex'. */
  readonly complexRoots: readonly { re: number; im: number }[];
  readonly vertex: { x: number; y: number };
}

/** Solve ax² + bx + c = 0 (a ≠ 0). Uses a numerically stable formulation. */
export function solveQuadratic(a: number, b: number, c: number): QuadraticResult {
  [a, b, c].forEach((v, i) => assertFinite(v, ['a', 'b', 'c'][i] as string));
  if (a === 0) throw new MathError(MathErrorCode.DOMAIN, 'a must not be 0 for a quadratic equation');
  const d = b * b - 4 * a * c;
  const vertex = { x: -b / (2 * a), y: c - (b * b) / (4 * a) };
  if (d > 0) {
    // Stable: avoid cancellation by computing the larger-magnitude root first.
    const q = -0.5 * (b + Math.sign(b || 1) * Math.sqrt(d));
    const r1 = q / a;
    const r2 = c / q;
    const realRoots = [r1, r2].sort((x, y) => x - y);
    return { a, b, c, discriminant: d, kind: 'two-real', realRoots, complexRoots: [], vertex };
  }
  if (d === 0) {
    return { a, b, c, discriminant: d, kind: 'one-real', realRoots: [-b / (2 * a)], complexRoots: [], vertex };
  }
  const re = -b / (2 * a);
  const im = Math.sqrt(-d) / (2 * Math.abs(a));
  return {
    a, b, c, discriminant: d, kind: 'complex', realRoots: [],
    complexRoots: [{ re, im: -im }, { re, im }], vertex,
  };
}

/** Evaluate polynomial; coefficients highest degree first (Horner). */
export function evalPolynomial(coeffs: readonly number[], x: number): number {
  return coeffs.reduce((acc, c) => acc * x + c, 0);
}

/**
 * Synthetic division of p(x) by (x − k). Returns quotient and remainder.
 * By the Remainder Theorem, remainder === p(k).
 */
export function syntheticDivision(coeffs: readonly number[], k: number): { quotient: number[]; remainder: number } {
  if (coeffs.length === 0) throw new MathError(MathErrorCode.INVALID_INPUT, 'Polynomial must have coefficients');
  assertFinite(k, 'k');
  const out: number[] = [coeffs[0] as number];
  for (let i = 1; i < coeffs.length; i += 1) {
    out.push((coeffs[i] as number) + k * (out[i - 1] as number));
  }
  const remainder = out.pop() as number;
  return { quotient: out, remainder };
}

/** Factor Theorem: (x − k) is a factor iff p(k) = 0. */
export function isFactor(coeffs: readonly number[], k: number, tol = 1e-9): boolean {
  return Math.abs(evalPolynomial(coeffs, k)) <= tol;
}

/** Linear a·x + b = 0. */
export function solveLinear(a: number, b: number): { kind: 'unique'; x: number } | { kind: 'none' } | { kind: 'infinite' } {
  assertFinite(a, 'a');
  assertFinite(b, 'b');
  if (a === 0) return b === 0 ? { kind: 'infinite' } : { kind: 'none' };
  return { kind: 'unique', x: -b / a };
}

/** 2×2 linear system a1x+b1y=c1, a2x+b2y=c2 (Cramer's rule). */
export type SystemResult =
  | { kind: 'unique'; x: number; y: number }
  | { kind: 'none' }
  | { kind: 'infinite' };

export function solveSystem2(
  a1: number, b1: number, c1: number, a2: number, b2: number, c2: number,
): SystemResult {
  [a1, b1, c1, a2, b2, c2].forEach((v) => assertFinite(v, 'coefficient'));
  const det = a1 * b2 - a2 * b1;
  if (det !== 0) return { kind: 'unique', x: (c1 * b2 - c2 * b1) / det, y: (a1 * c2 - a2 * c1) / det };
  const dx = c1 * b2 - c2 * b1;
  const dy = a1 * c2 - a2 * c1;
  return dx === 0 && dy === 0 ? { kind: 'infinite' } : { kind: 'none' };
}

/** Binomial coefficient C(n, r) using multiplicative formula (exact for results < 2^53). */
export function nCr(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
    throw new MathError(MathErrorCode.DOMAIN, 'nCr needs integers with 0 ≤ r ≤ n');
  }
  const k = Math.min(r, n - r);
  let result = 1;
  for (let i = 1; i <= k; i += 1) result = (result * (n - k + i)) / i;
  return Math.round(result);
}

export function nPr(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
    throw new MathError(MathErrorCode.DOMAIN, 'nPr needs integers with 0 ≤ r ≤ n');
  }
  let result = 1;
  for (let i = 0; i < r; i += 1) result *= n - i;
  return result;
}

/** Coefficients of (x + y)^n: [C(n,0), …, C(n,n)]. */
export function binomialCoefficients(n: number): number[] {
  return Array.from({ length: n + 1 }, (_, r) => nCr(n, r));
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}
