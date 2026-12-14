import { describe, expect, it } from 'vitest';
import { MathError } from '../errors';
import * as G from './geometry';
import * as A from './algebra';
import * as S from './statistics';
import * as P from './probability';
import * as C from './calculus';
import * as T from './trigonometry';
import * as Q from './sequences';

describe('geometry', () => {
  it('Pythagorean triples', () => {
    expect(G.hypotenuse(3, 4)).toBe(5);
    expect(G.hypotenuse(5, 12)).toBe(13);
    expect(G.missingLeg(25, 7)).toBe(24);
  });
  it('rejects invalid input', () => {
    expect(() => G.hypotenuse(0, 4)).toThrow(MathError);
    expect(() => G.missingLeg(5, 5)).toThrow(MathError);
    expect(() => G.hypotenuse(NaN, 4)).toThrow(MathError);
  });
  it('converse of Pythagoras', () => {
    expect(G.classifyBySides(5, 3, 4)).toBe('right');
    expect(G.classifyBySides(2, 3, 4)).toBe('obtuse');
    expect(G.classifyBySides(4, 5, 6)).toBe('acute');
    expect(G.classifyBySides(1, 2, 3)).toBeNull();
  });
  it('Heron: 13-14-15 has area 84', () => {
    expect(G.heronArea(13, 14, 15)).toBeCloseTo(84, 10);
    expect(G.heronArea(1, 2, 3)).toBeNull();
  });
  it('midpoint, section, distance', () => {
    expect(G.midpoint({ x: 2, y: 4 }, { x: 6, y: 10 })).toEqual({ x: 4, y: 7 });
    expect(G.sectionPoint({ x: 1, y: 7 }, { x: 6, y: -3 }, 2, 3)).toEqual({ x: 3, y: 3 });
    expect(G.distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(() => G.sectionPoint({ x: 0, y: 0 }, { x: 1, y: 1 }, 1, -1)).toThrow(MathError);
  });
  it('angle sum, chords, BPT, tangent, shoelace', () => {
    expect(G.thirdAngle(50, 60)).toBe(70);
    expect(() => G.thirdAngle(100, 80)).toThrow(MathError);
    expect(G.intersectingChordsMissing(4, 6, 3)).toBe(8);
    expect(G.bptMissing(3, 6, 2)).toBe(4);
    expect(G.tangentLength(13, 5)).toBe(12);
    expect(() => G.tangentLength(5, 5)).toThrow(MathError);
    expect(G.polygonArea([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }])).toBe(12);
  });
});

describe('algebra', () => {
  it('quadratic x²-5x+6 → 2,3', () => {
    const r = A.solveQuadratic(1, -5, 6);
    expect(r.kind).toBe('two-real');
    expect(r.realRoots[0]).toBeCloseTo(2, 12);
    expect(r.realRoots[1]).toBeCloseTo(3, 12);
    expect(r.vertex).toEqual({ x: 2.5, y: -0.25 });
  });
  it('repeated and complex roots', () => {
    expect(A.solveQuadratic(1, -2, 1).realRoots).toEqual([1]);
    const c = A.solveQuadratic(1, 2, 5);
    expect(c.kind).toBe('complex');
    expect(c.complexRoots[1]).toEqual({ re: -1, im: 2 });
  });
  it('is stable for large b (cancellation)', () => {
    const r = A.solveQuadratic(1, 1e8, 1);
    expect(r.realRoots[1]).toBeCloseTo(-1e-8, 15);
  });
  it('a = 0 rejected', () => expect(() => A.solveQuadratic(0, 1, 1)).toThrow(MathError));
  it('remainder & factor theorem', () => {
    // p(x)=2x³-3x²+x-5 ; p(2)=16-12+2-5=1
    const p = [2, -3, 1, -5];
    expect(A.evalPolynomial(p, 2)).toBe(1);
    const { quotient, remainder } = A.syntheticDivision(p, 2);
    expect(remainder).toBe(1);
    expect(quotient).toEqual([2, 1, 3]);
    expect(A.isFactor([1, -6, 11, -6], 3)).toBe(true);
    expect(A.isFactor([1, -6, 11, -6], 4)).toBe(false);
  });
  it('linear and 2x2 systems', () => {
    expect(A.solveLinear(2, -6)).toEqual({ kind: 'unique', x: 3 });
    expect(A.solveLinear(0, 5)).toEqual({ kind: 'none' });
    expect(A.solveLinear(0, 0)).toEqual({ kind: 'infinite' });
    expect(A.solveSystem2(1, 1, 5, 1, -1, 1)).toEqual({ kind: 'unique', x: 3, y: 2 });
    expect(A.solveSystem2(1, 2, 3, 2, 4, 6).kind).toBe('infinite');
    expect(A.solveSystem2(1, 2, 3, 2, 4, 7).kind).toBe('none');
  });
  it('combinatorics', () => {
    expect(A.nCr(5, 2)).toBe(10);
    expect(A.nCr(52, 5)).toBe(2598960);
    expect(A.nPr(5, 2)).toBe(20);
    expect(A.binomialCoefficients(5)).toEqual([1, 5, 10, 10, 5, 1]);
    expect(() => A.nCr(3, 5)).toThrow(MathError);
    expect(A.gcd(48, 18)).toBe(6);
  });
});

describe('statistics & probability', () => {
  const d = [2, 4, 4, 4, 5, 5, 7, 9];
  it('mean/median/mode/sd (textbook set)', () => {
    expect(S.mean(d)).toBe(5);
    expect(S.median(d)).toBe(4.5);
    expect(S.modes(d)).toEqual([4]);
    expect(S.variance(d)).toBe(4);
    expect(S.standardDeviation(d)).toBe(2);
    expect(S.variance([1, 2, 3, 4], true)).toBeCloseTo(5 / 3, 12);
  });
  it('edge cases', () => {
    expect(() => S.mean([])).toThrow(MathError);
    expect(S.modes([1, 2, 3])).toEqual([]);
    expect(S.histogram([1, 2, 3, 4, 5], 2).map((b) => b.count)).toEqual([2, 3]);
  });
  it('Bayes: disease test example', () => {
    // prevalence 1%, sensitivity 99%, false positive 5% → P(D|+) = 0.0099/0.0594 = 1/6
    const [pd] = P.bayesPosterior([0.01, 0.99], [0.99, 0.05]) as [number, number];
    expect(pd).toBeCloseTo(1 / 6, 10);
    expect(() => P.bayesPosterior([0.5, 0.4], [1, 1])).toThrow(MathError);
  });
  it('conditional probability and dice', () => {
    expect(P.conditionalProbability(0.2, 0.5)).toBeCloseTo(0.4);
    expect(() => P.conditionalProbability(0.1, 0)).toThrow(MathError);
    expect(P.twoDiceSumProbability(7)).toBeCloseTo(6 / 36);
    expect(P.twoDiceSumProbability(13)).toBe(0);
  });
  it('seeded simulations are reproducible and converge', () => {
    const a = P.simulateDice(P.createRng(42), 6000);
    const b = P.simulateDice(P.createRng(42), 6000);
    expect(a).toEqual(b);
    expect(a.reduce((s, v) => s + v, 0)).toBe(6000);
    a.forEach((c) => expect(Math.abs(c / 6000 - 1 / 6)).toBeLessThan(0.03));
    const c = P.simulateCoins(P.createRng(7), 10000);
    expect(Math.abs(c.heads / 10000 - 0.5)).toBeLessThan(0.03);
  });
});

describe('calculus', () => {
  it('derivative of x³ at 2 is 12', () => expect(C.derivativeAt((x) => x ** 3, 2)).toBeCloseTo(12, 5));
  it('∫0..π sin = 2; ∫0..1 x² = 1/3', () => {
    expect(C.integrate(Math.sin, 0, Math.PI)).toBeCloseTo(2, 8);
    expect(C.integrate((x) => x * x, 0, 1)).toBeCloseTo(1 / 3, 12);
    expect(() => C.integrate((x) => x, 0, 1, 3)).toThrow(MathError);
  });
  it('Riemann sums bracket the integral for increasing f', () => {
    const f = (x: number): number => x * x;
    expect(C.riemannSum(f, 0, 1, 100, 'left')).toBeLessThan(1 / 3);
    expect(C.riemannSum(f, 0, 1, 100, 'right')).toBeGreaterThan(1 / 3);
  });
  it('Mean value theorem for x² on [1,3] gives c = 2', () => {
    const pts = C.findMeanValuePoints((x) => x * x, 1, 3);
    expect(pts).toHaveLength(1);
    expect(pts[0]).toBeCloseTo(2, 5);
  });
  it('limit sin(x)/x → 1; discontinuity → null', () => {
    expect(C.estimateLimit((x) => Math.sin(x) / x, 0)).toBeCloseTo(1, 6);
    expect(C.estimateLimit((x) => 1 / x, 0)).toBeNull();
    expect(C.estimateLimit((x) => (x < 0 ? 0 : 1), 0)).toBeNull();
  });
  it('secant on identical points throws', () => expect(() => C.secantSlope((x) => x, 1, 1)).toThrow(MathError));
});

describe('trigonometry & sequences', () => {
  it('standard angles', () => {
    expect(T.unitCirclePoint(30).sin).toBeCloseTo(0.5, 12);
    expect(T.unitCirclePoint(60).cos).toBeCloseTo(0.5, 12);
    expect(T.tanDeg(45)).toBeCloseTo(1, 12);
    expect(T.tanDeg(90)).toBeNull();
    expect(T.tanDeg(270)).toBeNull();
    expect(T.heightFromElevation(10, 45)).toBeCloseTo(10, 10);
    expect(() => T.heightFromElevation(10, 90)).toThrow(MathError);
  });
  it('AP and GP', () => {
    expect(Q.apNthTerm(2, 3, 10)).toBe(29);
    expect(Q.apSum(2, 3, 10)).toBe(155);
    expect(Q.gpNthTerm(2, 3, 5)).toBe(162);
    expect(Q.gpSum(1, 2, 10)).toBe(1023);
    expect(Q.gpSumToInfinity(1, 0.5)).toBe(2);
    expect(() => Q.gpSumToInfinity(1, 1)).toThrow(MathError);
    expect(Q.compoundAmount(1000, 0.1, 1, 2)).toBeCloseTo(1210, 8);
  });
});
