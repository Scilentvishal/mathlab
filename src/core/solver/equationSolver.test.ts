import { describe, expect, it } from 'vitest';
import { MathError, MathErrorCode } from '../errors';
import { checkEquivalentStep, checkProposedRoot, solveEquation } from './equationSolver';

const codeOf = (fn: () => unknown): string | undefined => {
  try { fn(); } catch (e) { return (e as MathError).code; }
  return undefined;
};

describe('equation solver', () => {
  it('solves linear 3x+5=2x-7 → x=-12', () => {
    const s = solveEquation('3x + 5 = 2x - 7');
    expect(s.type).toBe('linear');
    expect(s.roots[0]).toBeCloseTo(-12, 8);
    expect(s.steps.at(-1)?.rule).toBe('Verify by substitution');
  });
  it('handles constant denominators: (x+1)/2 = 4 → 7', () => {
    expect(solveEquation('(x+1)/2 = 4').roots[0]).toBeCloseTo(7, 8);
  });
  it('identity and contradiction', () => {
    expect(solveEquation('2x + 1 = 2x + 1').status).toBe('all-reals');
    expect(solveEquation('2x + 1 = 2x + 3').status).toBe('no-solution');
  });
  it('solves quadratics with reference roots', () => {
    expect(solveEquation('x^2 - 5x + 6 = 0').roots.map((r) => Math.round(r))).toEqual([2, 3]);
    const s = solveEquation('2(x-1)^2 = 8');
    expect(s.roots[0]).toBeCloseTo(-1, 8);
    expect(s.roots[1]).toBeCloseTo(3, 8);
    expect(solveEquation('x^2 = 9').roots).toEqual([-3, 3]);
    expect(solveEquation('x^2 - 2x + 1 = 0').roots).toEqual([1]);
  });
  it('no real roots reports complex pair', () => {
    const s = solveEquation('x^2 + 2x + 5 = 0');
    expect(s.status).toBe('no-real-solution');
    expect(s.complexRoots[1]).toEqual({ re: -1, im: 2 });
  });
  it('works with other variable names', () => {
    expect(solveEquation('y^2 = 16').variable).toBe('y');
  });
  it('rejects invalid / unsupported input with clear codes', () => {
    expect(codeOf(() => solveEquation(''))).toBe(MathErrorCode.INVALID_INPUT);
    expect(codeOf(() => solveEquation('x + 1'))).toBe(MathErrorCode.PARSE);
    expect(codeOf(() => solveEquation('x + = 3'))).toBe(MathErrorCode.PARSE);
    expect(codeOf(() => solveEquation('5 = 5'))).toBe(MathErrorCode.INVALID_INPUT);
    expect(codeOf(() => solveEquation('x + y = 3'))).toBe(MathErrorCode.UNSUPPORTED);
    expect(codeOf(() => solveEquation('x^3 = 8'))).toBe(MathErrorCode.UNSUPPORTED);
    expect(codeOf(() => solveEquation('1/x = 2'))).toBe(MathErrorCode.UNSUPPORTED);
    expect(codeOf(() => solveEquation('sin(x) = 0'))).toBe(MathErrorCode.UNSUPPORTED);
    expect(codeOf(() => solveEquation('x/0 = 1'))).toBe(MathErrorCode.DIVISION_BY_ZERO);
  });
  it('verifies student answers by substitution', () => {
    expect(checkProposedRoot('x^2 - 5x + 6 = 0', 2).isCorrect).toBe(true);
    expect(checkProposedRoot('x^2 - 5x + 6 = 0', 4).isCorrect).toBe(false);
  });
  it('checks equivalence of intermediate steps', () => {
    expect(checkEquivalentStep('3x + 5 = 2x - 7', 'x = -12').isCorrect).toBe(true);
    expect(checkEquivalentStep('3x + 5 = 2x - 7', 'x = 12').isCorrect).toBe(false);
  });
});
