import { describe, expect, it } from 'vitest';
import { evaluate } from 'mathjs';
import { GENERATORS } from './generators';
import { solveEquation } from '@/core/solver/equationSolver';
import { derivativeAt } from '@/core/mathematics/calculus';
import { parseNumericInput, recommendDifficulty, validateAnswer, weakTopics } from './validation';
import type { Attempt, Difficulty } from './types';

const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);
const DIFFS: Difficulty[] = [1, 2, 3];
const math = (s: string): string => s.replace(/^\$|\$$/g, '');

function forEach(id: string, fn: (q: ReturnType<(typeof GENERATORS)[number]['generate']>) => void): void {
  const g = GENERATORS.find((x) => x.id === id);
  if (!g) throw new Error(`missing generator ${id}`);
  SEEDS.forEach((s) => DIFFS.forEach((d) => fn(g.generate(s, d))));
}

describe('generators: structure', () => {
  it('are deterministic, unique-id and well formed', () => {
    const ids = new Set(GENERATORS.map((g) => g.id));
    expect(ids.size).toBe(GENERATORS.length);
    GENERATORS.forEach((g) => {
      SEEDS.forEach((s) => DIFFS.forEach((d) => {
        const q = g.generate(s, d);
        expect(q).toEqual(g.generate(s, d));
        expect(q.hints.length).toBeGreaterThan(0);
        expect(q.explanation.length).toBeGreaterThan(0);
        expect(Number.isFinite(Number(q.answer)) || q.kind === 'fill').toBe(true);
        if (q.kind === 'mcq') expect(q.options?.[Number(q.answer)]).toBeDefined();
        // a model solution must validate against itself
        expect(validateAnswer(q, q.answer).isCorrect).toBe(true);
      }));
    });
  });
  it('produce varied questions', () => {
    GENERATORS.forEach((g) => {
      const prompts = new Set(SEEDS.map((s) => g.generate(s, 2).prompt));
      expect(prompts.size).toBeGreaterThan(3);
    });
  });
});

describe('generators: answers are mathematically correct (independent cross-checks)', () => {
  it('linear-equation agrees with the equation solver', () => {
    forEach('linear-equation', (q) => {
      const eq = /\$(.+)\$/.exec(q.prompt)?.[1]?.replace(/^.*?:\s*/, '') as string;
      expect(solveEquation(eq).roots[0]).toBeCloseTo(Number(q.answer), 8);
    });
  });
  it('quadratic-roots: larger root agrees with the equation solver', () => {
    forEach('quadratic-roots', (q) => {
      const eq = (/\$(.+)\$/.exec(q.prompt)?.[1] as string);
      const roots = solveEquation(eq).roots;
      expect(roots.at(-1)).toBeCloseTo(Number(q.answer), 6);
    });
  });
  it('remainder-theorem agrees with direct evaluation', () => {
    forEach('remainder-theorem', (q) => {
      const m = /\$(.+?)\$ is divided by \$x - \((-?\d+)\)\$/.exec(q.prompt);
      expect(m).not.toBeNull();
      const val = evaluate(math(m?.[1] as string), { x: Number(m?.[2]) }) as number;
      expect(val).toBeCloseTo(Number(q.answer), 8);
    });
  });
  it('derivative-value agrees with numerical differentiation', () => {
    forEach('derivative-value', (q) => {
      const m = /f\(x\) = (.+?)\$, find \$f'\((-?\d+)\)/.exec(q.prompt);
      expect(m).not.toBeNull();
      const f = (x: number): number => evaluate(m?.[1] as string, { x }) as number;
      expect(derivativeAt(f, Number(m?.[2]))).toBeCloseTo(Number(q.answer), 3);
    });
  });
  it('dice-probability agrees with brute-force enumeration', () => {
    forEach('dice-probability', (q) => {
      const target = Number(/sum is (\d+)\?/.exec(q.prompt)?.[1]);
      let fav = 0;
      for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i + j === target) fav += 1;
      expect(Number(q.answer)).toBeCloseTo(fav / 36, 3);
    });
  });
  it('combinations agrees with Pascal recurrence', () => {
    const pascal = (n: number, r: number): number => (r === 0 || r === n ? 1 : pascal(n - 1, r - 1) + pascal(n - 1, r));
    forEach('combinations', (q) => {
      const m = /chosen (\d+)?/.exec(q.prompt);
      const nums = q.prompt.match(/\d+/g)?.map(Number) as number[];
      expect(m).not.toBeNull();
      expect(pascal(nums[1] as number, nums[0] as number)).toBe(Number(q.answer));
    });
  });
  it('pythagoras answers satisfy c² = a² + b²', () => {
    forEach('pythagoras-hypotenuse', (q) => {
      const nums = q.prompt.match(/\d+/g)?.map(Number) as number[];
      const [x, y] = nums as [number, number];
      const ans = Number(q.answer);
      if (q.prompt.includes('Find the hypotenuse')) expect(ans * ans).toBe(x * x + y * y);
      else expect(ans * ans + y * y).toBe(x * x);
    });
  });
  it('discriminant-nature matches sign of D', () => {
    forEach('discriminant-nature', (q) => {
      const m = /\$(-?\d+)x\^2 \+ \((-?\d+)\)x \+ \((-?\d+)\)/.exec(q.prompt) as RegExpExecArray;
      const [a, b, c] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const d = b * b - 4 * a * c;
      expect(Number(q.answer)).toBe(d > 0 ? 0 : d === 0 ? 1 : 2);
    });
  });
});

describe('validation & analytics', () => {
  it('parses numeric input forms', () => {
    expect(parseNumericInput(' 3/4 ')).toBe(0.75);
    expect(parseNumericInput('-2.5')).toBe(-2.5);
    expect(() => parseNumericInput('abc')).toThrow();
    expect(() => parseNumericInput('1/0')).toThrow();
    expect(() => parseNumericInput('')).toThrow();
  });
  it('validates with tolerance and reports invalid input politely', () => {
    const q = GENERATORS.find((g) => g.id === 'trig-height')?.generate(1, 1);
    expect(q).toBeDefined();
    if (!q) return;
    expect(validateAnswer(q, String(Number(q.answer) + 0.005)).isCorrect).toBe(true);
    expect(validateAnswer(q, String(Number(q.answer) + 1)).isCorrect).toBe(false);
    expect(validateAnswer(q, 'banana').isCorrect).toBe(false);
  });
  const mk = (g: string, ok: boolean, i: number): Attempt => ({ questionId: `${g}${i}`, generatorId: g, isCorrect: ok, hintsUsed: 0, at: i });
  it('identifies weak topics and adapts difficulty', () => {
    const attempts = [mk('a', false, 1), mk('a', false, 2), mk('a', true, 3), mk('b', true, 4), mk('b', true, 5), mk('b', true, 6), mk('c', false, 7)];
    const weak = weakTopics(attempts);
    expect(weak.map((w) => w.generatorId)).toEqual(['a']);
    expect(recommendDifficulty(attempts, 'b')).toBe(3);
    expect(recommendDifficulty(attempts, 'a')).toBe(1);
    expect(recommendDifficulty(attempts, 'zzz')).toBe(1);
  });
});
