import {
  create, parseDependencies, evaluateDependencies, addDependencies, subtractDependencies, multiplyDependencies,
  divideDependencies, powDependencies, unaryMinusDependencies, type FactoryFunctionMap, type MathNode,
} from 'mathjs';
import { MathError, MathErrorCode } from '../errors';
import { solveQuadratic } from '../mathematics/algebra';
import { formatNumber, formatSigned } from './format';

const math = create(
  {
    parseDependencies, evaluateDependencies, addDependencies, subtractDependencies, multiplyDependencies,
    divideDependencies, powDependencies, unaryMinusDependencies,
  } as FactoryFunctionMap,
  {},
);

export interface SolutionStep {
  /** Name of the rule / operation applied. */
  readonly rule: string;
  /** Why this transformation is valid. */
  readonly reason: string;
  /** KaTeX string of the resulting state. */
  readonly latex: string;
}

export type EquationType = 'linear' | 'quadratic';

export interface Solution {
  readonly type: EquationType;
  readonly variable: string;
  readonly coefficients: readonly [number, number, number]; // a, b, c in axÂ²+bx+c = 0 (a = 0 for linear)
  readonly steps: readonly SolutionStep[];
  readonly hints: readonly string[];
  /** Real solutions; empty when none; `all` for identities. */
  readonly roots: readonly number[];
  readonly status: 'solutions' | 'no-real-solution' | 'no-solution' | 'all-reals';
  readonly complexRoots: readonly { re: number; im: number }[];
  /** Original sides, kept for substitution checking. */
  readonly source: string;
}

export const SUPPORTED_EQUATIONS = [
  'Linear equations in one variable, e.g. 3x + 5 = 2x - 7 or (x+1)/2 = 4',
  'Quadratic equations in one variable, e.g. x^2 - 5x + 6 = 0 or 2(x-1)^2 = 8',
] as const;

const ALLOWED_OPS = new Set(['+', '-', '*', '/', '^']);

interface Parsed {
  readonly lhs: MathNode;
  readonly rhs: MathNode;
  readonly variable: string;
}

function collectSymbols(node: MathNode, out: Set<string>): void {
  node.traverse((n: MathNode) => {
    if (n.type === 'SymbolNode') {
      const name = (n as MathNode & { name: string }).name;
      if (name === 'pi' || name === 'e') return;
      out.add(name);
    }
  });
}

function validateGrammar(node: MathNode, variable: string): void {
  node.traverse((n: MathNode) => {
    switch (n.type) {
      case 'ConstantNode':
      case 'SymbolNode':
      case 'ParenthesisNode':
        return;
      case 'OperatorNode': {
        const op = (n as MathNode & { op: string; fn: string; args: MathNode[] });
        const isUnary = op.fn === 'unaryMinus' || op.fn === 'unaryPlus';
        if (!isUnary && !ALLOWED_OPS.has(op.op)) {
          throw new MathError(MathErrorCode.UNSUPPORTED, `Operator "${op.op}" is not supported.`);
        }
        if (op.op === '/') {
          const syms = new Set<string>();
          collectSymbols(op.args[1] as MathNode, syms);
          if (syms.has(variable)) {
            throw new MathError(
              MathErrorCode.UNSUPPORTED,
              'Equations with the variable in a denominator (rational equations) are not supported yet.',
            );
          }
        }
        if (op.op === '^') {
          const syms = new Set<string>();
          collectSymbols(op.args[1] as MathNode, syms);
          if (syms.size > 0) throw new MathError(MathErrorCode.UNSUPPORTED, 'Variable exponents are not supported.');
        }
        return;
      }
      default:
        throw new MathError(MathErrorCode.UNSUPPORTED, 'Functions such as sin, sqrt or log are not supported in the solver yet.');
    }
  });
}

export function parseEquation(input: string): Parsed {
  const text = input.trim();
  if (text.length === 0) throw new MathError(MathErrorCode.INVALID_INPUT, 'Please enter an equation.');
  if (text.length > 200) throw new MathError(MathErrorCode.INVALID_INPUT, 'Equation is too long (max 200 characters).');
  const parts = text.split('=');
  if (parts.length !== 2 || parts[0]?.trim() === '' || parts[1]?.trim() === '') {
    throw new MathError(MathErrorCode.PARSE, 'An equation must contain exactly one "=" with an expression on each side.');
  }
  let lhs: MathNode;
  let rhs: MathNode;
  try {
    lhs = math.parse(parts[0] as string);
    rhs = math.parse(parts[1] as string);
  } catch (e) {
    throw new MathError(MathErrorCode.PARSE, `Could not read the equation: ${(e as Error).message}`);
  }
  const syms = new Set<string>();
  collectSymbols(lhs, syms);
  collectSymbols(rhs, syms);
  if (syms.size === 0) throw new MathError(MathErrorCode.INVALID_INPUT, 'The equation has no variable to solve for.');
  if (syms.size > 1) {
    throw new MathError(MathErrorCode.UNSUPPORTED, `Only one variable is supported; found: ${[...syms].join(', ')}.`);
  }
  const variable = [...syms][0] as string;
  validateGrammar(lhs, variable);
  validateGrammar(rhs, variable);
  return { lhs, rhs, variable };
}

type Evaluator = (x: number) => number;
function evaluator(node: MathNode, variable: string): Evaluator {
  const compiled = node.compile();
  return (x) => {
    const v = compiled.evaluate({ [variable]: x, pi: Math.PI, e: Math.E }) as unknown;
    if (typeof v !== 'number') throw new MathError(MathErrorCode.UNSUPPORTED, 'Complex or non-numeric values are not supported.');
    return v;
  };
}

const FIT_POINTS = [0.37, 1.71, -2.13] as const;
const CHECK_POINTS = [3.3, -4.9, 7.1, 0.01] as const;

/** Fit f(x) = lhs âˆ’ rhs to a xÂ² + b x + c and verify it is exactly a polynomial of degree â‰¤ 2. */
function fitPolynomial(f: Evaluator): [number, number, number] {
  const ys = FIT_POINTS.map((x) => f(x));
  if (ys.some((y) => !Number.isFinite(y))) {
    throw new MathError(MathErrorCode.DIVISION_BY_ZERO, 'The equation contains a division by zero.');
  }
  const [x0, x1, x2] = FIT_POINTS;
  const [y0, y1, y2] = ys as [number, number, number];
  // Lagrange â†’ monomial
  const d0 = (x0 - x1) * (x0 - x2);
  const d1 = (x1 - x0) * (x1 - x2);
  const d2 = (x2 - x0) * (x2 - x1);
  const a = y0 / d0 + y1 / d1 + y2 / d2;
  const b = -(y0 * (x1 + x2)) / d0 - (y1 * (x0 + x2)) / d1 - (y2 * (x0 + x1)) / d2;
  const c = (y0 * x1 * x2) / d0 + (y1 * x0 * x2) / d1 + (y2 * x0 * x1) / d2;
  const clean = (v: number): number => (Math.abs(v) < 1e-9 ? 0 : Math.round(v * 1e8) / 1e8);
  const coeffs: [number, number, number] = [clean(a), clean(b), clean(c)];
  for (const x of CHECK_POINTS) {
    const expected = coeffs[0] * x * x + coeffs[1] * x + coeffs[2];
    const actual = f(x);
    if (!Number.isFinite(actual) || Math.abs(actual - expected) > 1e-6 * Math.max(1, Math.abs(actual))) {
      throw new MathError(MathErrorCode.UNSUPPORTED, 'Only polynomial equations of degree 1 or 2 are supported.');
    }
  }
  return coeffs;
}

function polyLatex(a: number, b: number, c: number, v: string): string {
  const parts: [number, string][] = [[a, `${v}^2`], [b, v], [c, '']];
  let out = '';
  parts.forEach(([coef, suffix]) => {
    if (coef === 0) return;
    if (out === '') {
      const mag = suffix && Math.abs(coef) === 1 ? '' : formatNumber(Math.abs(coef));
      out = `${coef < 0 ? '-' : ''}${mag}${suffix}`;
    } else {
      out += ` ${formatSigned(coef, suffix, true)}`;
    }
  });
  return out === '' ? '0' : out;
}

export function solveEquation(input: string): Solution {
  const { lhs, rhs, variable: v } = parseEquation(input);
  const fl = evaluator(lhs, v);
  const fr = evaluator(rhs, v);
  const [a, b, c] = fitPolynomial((x) => fl(x) - fr(x));
  const steps: SolutionStep[] = [];
  const hints: string[] = [];
  steps.push({
    rule: 'Given equation',
    reason: 'Start from the equation exactly as entered.',
    latex: `${lhs.toTex({ parenthesis: 'keep' })} = ${rhs.toTex({ parenthesis: 'keep' })}`,
  });
  steps.push({
    rule: 'Move everything to one side and collect like terms',
    reason: 'Subtracting the right side from both sides keeps the equation balanced and lets us read off the coefficients.',
    latex: `${polyLatex(a, b, c, v)} = 0`,
  });

  if (a === 0) return solveLinearSteps(input, v, b, c, steps, hints);
  return solveQuadraticSteps(input, v, a, b, c, steps, hints);
}

function solveLinearSteps(
  source: string, v: string, b: number, c: number, steps: SolutionStep[], hints: string[],
): Solution {
  hints.push(
    'Get all terms containing the variable on one side and the numbers on the other.',
    `Isolate the term with ${v}: subtract the constant from both sides.`,
    `Finally divide both sides by the coefficient of ${v}, which must not be 0.`,
  );
  const common = { type: 'linear' as const, variable: v, coefficients: [0, b, c] as [number, number, number], hints, source, complexRoots: [] };
  if (b === 0) {
    const identity = c === 0;
    steps.push({
      rule: identity ? 'Identity' : 'Contradiction',
      reason: identity
        ? `The ${v}-terms cancel and we are left with 0 = 0, which is always true.`
        : `The ${v}-terms cancel and we are left with ${formatNumber(c)} = 0, which is never true.`,
      latex: identity ? '0 = 0' : `${formatNumber(c)} = 0`,
    });
    return { ...common, steps, roots: [], status: identity ? 'all-reals' : 'no-solution' };
  }
  steps.push({
    rule: 'Subtract the constant from both sides',
    reason: 'Inverse of addition: subtracting the same number from both sides keeps equality.',
    latex: `${formatNumber(b)}${v} = ${formatNumber(-c)}`,
  });
  const root = -c / b;
  steps.push({
    rule: 'Divide both sides by the coefficient',
    reason: `Division by ${formatNumber(b)} is valid because it is not zero.`,
    latex: `${v} = \\frac{${formatNumber(-c)}}{${formatNumber(b)}} = ${formatNumber(root)}`,
  });
  steps.push(verifyStep(source, v, [root]));
  return { ...common, steps, roots: [root], status: 'solutions' };
}

function solveQuadraticSteps(
  source: string, v: string, a: number, b: number, c: number, steps: SolutionStep[], hints: string[],
): Solution {
  hints.push(
    'Write the equation as axÂ² + bx + c = 0 and identify a, b and c.',
    'Compute the discriminant D = bÂ² âˆ’ 4ac. Its sign tells you how many real roots exist.',
    'Use x = (âˆ’b Â± âˆšD) / 2a, or try to factorise by finding two numbers with product ac and sum b.',
  );
  const q = solveQuadratic(a, b, c);
  steps.push({
    rule: 'Identify coefficients',
    reason: 'Compare with the standard form axÂ² + bx + c = 0.',
    latex: `a = ${formatNumber(a)},\\; b = ${formatNumber(b)},\\; c = ${formatNumber(c)}`,
  });
  steps.push({
    rule: 'Discriminant',
    reason: 'D = bÂ² âˆ’ 4ac decides the nature of roots: D > 0 two real, D = 0 one repeated, D < 0 no real roots.',
    latex: `D = (${formatNumber(b)})^2 - 4(${formatNumber(a)})(${formatNumber(c)}) = ${formatNumber(q.discriminant)}`,
  });
  const base = { type: 'quadratic' as const, variable: v, coefficients: [a, b, c] as [number, number, number], hints, source };
  if (q.kind === 'complex') {
    steps.push({
      rule: 'Negative discriminant',
      reason: 'The square root of a negative number is not real, so the parabola never meets the x-axis. (Complex roots are shown below for Class 11+.)',
      latex: `${v} = ${formatNumber(q.complexRoots[0]?.re ?? 0)} \\pm ${formatNumber(q.complexRoots[1]?.im ?? 0)}i`,
    });
    return { ...base, steps, roots: [], status: 'no-real-solution', complexRoots: q.complexRoots };
  }
  steps.push({
    rule: 'Quadratic formula',
    reason: 'Derived by completing the square on axÂ² + bx + c = 0; valid because a â‰  0.',
    latex: `${v} = \\frac{-(${formatNumber(b)}) \\pm \\sqrt{${formatNumber(q.discriminant)}}}{2(${formatNumber(a)})}`,
  });
  const roots = q.realRoots;
  steps.push({
    rule: q.kind === 'one-real' ? 'Repeated root' : 'Two real roots',
    reason: q.kind === 'one-real' ? 'D = 0 so the Â± gives the same value.' : 'Evaluate the + and âˆ’ cases separately.',
    latex: roots.map((r, i) => `${v}_{${i + 1}} = ${formatNumber(r)}`).join(',\\; '),
  });
  steps.push(verifyStep(source, v, roots));
  return { ...base, steps, roots, status: 'solutions', complexRoots: [] };
}

function verifyStep(source: string, v: string, roots: readonly number[]): SolutionStep {
  const { lhs, rhs } = parseEquation(source);
  const fl = evaluator(lhs, v);
  const fr = evaluator(rhs, v);
  const rows = roots.map((r) => `${v}=${formatNumber(r)}:\\; ${formatNumber(fl(r))} = ${formatNumber(fr(r))}`);
  return {
    rule: 'Verify by substitution',
    reason: 'Substituting each root into the ORIGINAL equation guards against errors and extraneous roots.',
    latex: rows.join('\\quad '),
  };
}

export interface AnswerCheck {
  readonly isCorrect: boolean;
  readonly message: string;
}

/** Check a student's proposed value by substituting into the original equation. */
export function checkProposedRoot(equation: string, value: number, tol = 1e-6): AnswerCheck {
  if (!Number.isFinite(value)) return { isCorrect: false, message: 'Enter a finite number.' };
  const { lhs, rhs, variable } = parseEquation(equation);
  const l = evaluator(lhs, variable)(value);
  const r = evaluator(rhs, variable)(value);
  if (!Number.isFinite(l) || !Number.isFinite(r)) return { isCorrect: false, message: 'The equation is undefined at this value.' };
  const ok = Math.abs(l - r) <= tol * Math.max(1, Math.abs(l), Math.abs(r));
  return {
    isCorrect: ok,
    message: ok
      ? `Correct: both sides equal ${formatNumber(l)} when ${variable} = ${formatNumber(value)}.`
      : `Not a solution: left side = ${formatNumber(l)}, right side = ${formatNumber(r)}.`,
  };
}

/** Check whether a student's intermediate equation keeps the same solution set as the original. */
export function checkEquivalentStep(original: string, step: string): AnswerCheck {
  const o = solveEquation(original);
  const s = solveEquation(step);
  if (o.variable !== s.variable) return { isCorrect: false, message: 'The variable changed between steps.' };
  const same =
    o.status === s.status &&
    o.roots.length === s.roots.length &&
    o.roots.every((r, i) => Math.abs(r - (s.roots[i] as number)) < 1e-6);
  return {
    isCorrect: same,
    message: same ? 'This step is equivalent to the original equation.' : 'This step changes the solution set â€” check the last operation.',
  };
}




