import { MathError, MathErrorCode, assertFinite } from '../errors';

function assertTermIndex(n: number): void {
  if (!Number.isInteger(n) || n < 1) throw new MathError(MathErrorCode.INVALID_INPUT, 'n must be a positive integer');
}

export const apNthTerm = (a: number, d: number, n: number): number => { assertTermIndex(n); return a + (n - 1) * d; };
export const apSum = (a: number, d: number, n: number): number => { assertTermIndex(n); return (n / 2) * (2 * a + (n - 1) * d); };
export const gpNthTerm = (a: number, r: number, n: number): number => { assertTermIndex(n); return a * r ** (n - 1); };

export function gpSum(a: number, r: number, n: number): number {
  assertTermIndex(n);
  return r === 1 ? a * n : (a * (1 - r ** n)) / (1 - r);
}

/** Sum to infinity of a GP. Only defined for |r| < 1. */
export function gpSumToInfinity(a: number, r: number): number {
  assertFinite(a, 'a');
  assertFinite(r, 'r');
  if (Math.abs(r) >= 1) throw new MathError(MathErrorCode.DOMAIN, 'Infinite GP sum converges only when |r| < 1');
  return a / (1 - r);
}

/** Partial sums S1..Sn for convergence illustrations. */
export function partialSums(terms: readonly number[]): number[] {
  let s = 0;
  return terms.map((t) => (s += t));
}

/** Compound amount A = P(1 + r/n)^(nt). */
export function compoundAmount(principal: number, annualRate: number, periodsPerYear: number, years: number): number {
  if (principal < 0 || annualRate < -1 || periodsPerYear <= 0 || years < 0) {
    throw new MathError(MathErrorCode.DOMAIN, 'Invalid compound interest inputs');
  }
  return principal * (1 + annualRate / periodsPerYear) ** (periodsPerYear * years);
}
