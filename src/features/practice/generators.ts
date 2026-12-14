import { hypotenuse, bptMissing, distance, heronArea, tangentLength } from '@/core/mathematics/geometry';
import { nCr, solveQuadratic, evalPolynomial, syntheticDivision } from '@/core/mathematics/algebra';
import { mean, median } from '@/core/mathematics/statistics';
import { bayesPosterior, createRng, randomInt, type Rng } from '@/core/mathematics/probability';
import { apNthTerm } from '@/core/mathematics/sequences';
import { heightFromElevation } from '@/core/mathematics/trigonometry';
import { solveLinear } from '@/core/mathematics/algebra';
import { MathError, MathErrorCode } from '@/core/errors';
import type { Difficulty, Question, QuestionGenerator } from './types';

const PYTHAGOREAN_TRIPLES: readonly (readonly [number, number, number])[] = [
  [3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37],
];

interface Draft {
  kind?: Question['kind'];
  prompt: string;
  answer: number | string;
  tolerance?: number;
  options?: readonly string[];
  hints: readonly string[];
  explanation: readonly string[];
}

function make(id: string, label: string, topic: string, build: (rng: Rng, d: Difficulty) => Draft): QuestionGenerator {
  return {
    id, label, topic,
    generate(seed, difficulty) {
      const rng = createRng(seed * 7919 + difficulty);
      const draft = build(rng, difficulty);
      return {
        id: `${id}:${seed}:${difficulty}`,
        generatorId: id,
        kind: draft.kind ?? 'numeric',
        difficulty,
        prompt: draft.prompt,
        answer: draft.answer,
        tolerance: draft.tolerance ?? 0,
        ...(draft.options ? { options: draft.options } : {}),
        hints: draft.hints,
        explanation: draft.explanation,
      };
    },
  };
}

const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)] as T;
const r2 = (n: number): number => Math.round(n * 100) / 100;

export const GENERATORS: readonly QuestionGenerator[] = [
  make('pythagoras-hypotenuse', 'Pythagoras: find a side', 'Triangles', (rng, d) => {
    const [a, b, c] = pick(rng, PYTHAGOREAN_TRIPLES.slice(0, d === 1 ? 2 : PYTHAGOREAN_TRIPLES.length));
    const k = d === 3 ? randomInt(rng, 2, 4) : 1;
    const findHyp = d === 1 || rng() < 0.5;
    const [A, B, C] = [a * k, b * k, c * k];
    if (findHyp) {
      return { prompt: `The legs of a right triangle are ${A} and ${B}. Find the hypotenuse.`, answer: hypotenuse(A, B),
        hints: ['Which side is opposite the right angle?', 'Use $c^2 = a^2 + b^2$.'],
        explanation: [`$c^2 = ${A}^2 + ${B}^2 = ${A * A + B * B}$`, `$c = ${C}$`] };
    }
    return { prompt: `The hypotenuse of a right triangle is ${C} and one leg is ${A}. Find the other leg.`, answer: B,
      hints: ['The hypotenuse is the longest side.', 'Rearrange: $b^2 = c^2 - a^2$.'],
      explanation: [`$b^2 = ${C}^2 - ${A}^2 = ${C * C - A * A}$`, `$b = ${B}$`] };
  }),
  make('bpt-missing-side', 'Basic proportionality theorem', 'Triangles', (rng, d) => {
    const ad = randomInt(rng, 2, 4 + 2 * d);
    const db = randomInt(rng, 2, 6 + 2 * d);
    const ae = randomInt(rng, 2, 6);
    const ec = bptMissing(ad, db, ae);
    const x = r2(ec);
    return { prompt: `In triangle ABC, DE ∥ BC with D on AB and E on AC. If AD = ${ad}, DB = ${db} and AE = ${ae}, find EC (2 decimal places).`, answer: x, tolerance: 0.01,
      hints: ['Parallel line ⇒ it divides the two sides in the same ratio.', '$\\dfrac{AD}{DB} = \\dfrac{AE}{EC}$'],
      explanation: [`$EC = \\dfrac{AE\\times DB}{AD} = \\dfrac{${ae}\\times${db}}{${ad}}$`, `$EC \\approx ${x}$`] };
  }),
  make('linear-equation', 'Linear equations', 'Algebra', (rng, d) => {
    const a = randomInt(rng, 2, 4 + 3 * d);
    const x = randomInt(rng, -9, 12);
    const c = randomInt(rng, 1, 9 * d);
    const b = a * x + c;
    const solved = solveLinear(a, -(b - c));
    if (solved.kind !== 'unique') throw new MathError(MathErrorCode.INVALID_INPUT, 'generator invariant');
    return { prompt: `Solve for x: $${a}x + ${c} = ${b}$`, answer: solved.x,
      hints: ['Subtract the constant from both sides first.', 'Then divide by the coefficient of x.'],
      explanation: [`$${a}x = ${b} - ${c} = ${b - c}$`, `$x = \\dfrac{${b - c}}{${a}} = ${x}$`] };
  }),
  make('quadratic-roots', 'Quadratic equations: roots', 'Algebra', (rng, d) => {
    const range = 3 + 3 * d;
    let p = randomInt(rng, -range, range);
    let q = randomInt(rng, -range, range);
    if (p === q) q += 1;
    if (p > q) [p, q] = [q, p];
    const b = -(p + q);
    const c = p * q;
    const sol = solveQuadratic(1, b, c);
    const bs = b === 0 ? '' : b > 0 ? ` + ${b}x` : ` - ${-b}x`;
    const cs = c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`;
    return { prompt: `Find the larger root of $x^2${bs}${cs} = 0$.`, answer: sol.realRoots[1] as number, tolerance: 1e-6,
      hints: ['Find two numbers whose product is c and sum is b… careful with signs.', 'Or use $x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}$.'],
      explanation: [`$D = ${b * b - 4 * c}$`, `Roots are ${p} and ${q}`, `Larger root: ${q}`] };
  }),
  make('discriminant-nature', 'Nature of roots', 'Algebra', (rng, d) => {
    const a = randomInt(rng, 1, 2 + d);
    const b = randomInt(rng, -6 - d, 6 + d);
    const c = randomInt(rng, -6 - d, 6 + d);
    const disc = b * b - 4 * a * c;
    const options = ['Two distinct real roots', 'Two equal real roots', 'No real roots'];
    const answer = disc > 0 ? 0 : disc === 0 ? 1 : 2;
    return { kind: 'mcq', prompt: `Without solving, what is the nature of the roots of $${a}x^2 + (${b})x + (${c}) = 0$?`, answer, options,
      hints: ['Compute $D = b^2 - 4ac$.', 'Sign of D decides: positive, zero or negative.'],
      explanation: [`$D = (${b})^2 - 4(${a})(${c}) = ${disc}$`, `So: ${options[answer] as string}`] };
  }),
  make('ap-nth-term', 'Arithmetic progressions', 'Sequences', (rng, d) => {
    const a = randomInt(rng, -5, 15);
    const diff = randomInt(rng, 2, 3 + 2 * d);
    const n = randomInt(rng, 8, 10 + 10 * d);
    return { prompt: `Find the ${n}th term of the AP ${a}, ${a + diff}, ${a + 2 * diff}, …`, answer: apNthTerm(a, diff, n),
      hints: ['Find the common difference d.', '$a_n = a + (n-1)d$'],
      explanation: [`$d = ${diff}$`, `$a_{${n}} = ${a} + ${n - 1}\\times${diff} = ${apNthTerm(a, diff, n)}$`] };
  }),
  make('mean-median', 'Mean and median', 'Statistics', (rng, d) => {
    const size = 5 + d;
    const data = Array.from({ length: size }, () => randomInt(rng, 2, 20 + 10 * d));
    const askMedian = rng() < 0.5;
    const sorted = [...data].sort((x, y) => x - y);
    return { prompt: `For the data ${data.join(', ')}, find the ${askMedian ? 'median' : 'mean (2 decimal places)'}.`,
      answer: askMedian ? median(data) : r2(mean(data)), tolerance: askMedian ? 0 : 0.01,
      hints: askMedian ? ['Arrange the values in order first.', 'With an even count, average the middle two.'] : ['Add all values.', 'Divide by how many there are.'],
      explanation: askMedian ? [`Sorted: ${sorted.join(', ')}`, `Median = ${median(data)}`] : [`Sum = ${data.reduce((s, v) => s + v, 0)}`, `Mean = Sum ÷ ${size}`] };
  }),
  make('dice-probability', 'Dice probability', 'Probability', (rng) => {
    const target = randomInt(rng, 2, 12);
    let fav = 0;
    for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i + j === target) fav += 1;
    return { prompt: `Two fair dice are rolled. What is the probability that the sum is ${target}? (Give a decimal to 3 places.)`, answer: Math.round((fav / 36) * 1000) / 1000, tolerance: 0.001,
      hints: ['Count ordered pairs (i, j) with i + j equal to the target.', 'There are 36 equally likely pairs.'],
      explanation: [`${fav} favourable pairs out of 36`, `$P = \\dfrac{${fav}}{36}$`] };
  }),
  make('combinations', 'Combinations', 'Counting', (rng, d) => {
    const n = randomInt(rng, 5, 6 + 3 * d);
    const r = randomInt(rng, 2, Math.min(4, n - 1));
    return { prompt: `In how many ways can ${r} students be chosen from ${n}?`, answer: nCr(n, r),
      hints: ['Order does not matter, so use combinations.', '$\\binom{n}{r} = \\dfrac{n!}{r!(n-r)!}$'],
      explanation: [`$\\binom{${n}}{${r}} = ${nCr(n, r)}$`] };
  }),
  make('distance-formula', 'Distance formula', 'Coordinate geometry', (rng, d) => {
    const t = pick(rng, PYTHAGOREAN_TRIPLES.slice(0, 3));
    const x1 = randomInt(rng, -5, 5);
    const y1 = randomInt(rng, -5, 5);
    const p = { x: x1, y: y1 };
    const q = { x: x1 + (rng() < 0.5 ? -t[0] : t[0]) * (d > 1 ? 1 : 1), y: y1 + (rng() < 0.5 ? -t[1] : t[1]) };
    return { prompt: `Find the distance between A(${p.x}, ${p.y}) and B(${q.x}, ${q.y}).`, answer: distance(p, q),
      hints: ['Find the horizontal and vertical differences.', '$d = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$'],
      explanation: [`$\\Delta x = ${q.x - p.x},\\ \\Delta y = ${q.y - p.y}$`, `$d = ${distance(p, q)}$`] };
  }),
  make('heron-area', "Heron's formula", 'Mensuration', (rng) => {
    const t = pick(rng, [[13, 14, 15, 84], [5, 12, 13, 30], [9, 10, 17, 36], [7, 15, 20, 42]] as const);
    const area = heronArea(t[0], t[1], t[2]) as number;
    return { prompt: `Find the area of a triangle with sides ${t[0]}, ${t[1]} and ${t[2]} cm.`, answer: Math.round(area), tolerance: 0.01,
      hints: ['Compute the semi-perimeter s first.', '$A = \\sqrt{s(s-a)(s-b)(s-c)}$'],
      explanation: [`$s = ${(t[0] + t[1] + t[2]) / 2}$`, `$A = ${t[3]}\\ \\text{cm}^2$`] };
  }),
  make('tangent-length', 'Tangent length', 'Circles', (rng) => {
    const t = pick(rng, [[5, 12, 13], [8, 15, 17], [7, 24, 25], [3, 4, 5]] as const);
    return { prompt: `A point P is ${t[2]} cm from the centre of a circle of radius ${t[0]} cm. Find the length of the tangent from P.`, answer: tangentLength(t[2], t[0]),
      hints: ['The radius to the point of contact is perpendicular to the tangent.', 'Use Pythagoras in triangle OPT.'],
      explanation: [`$PT^2 = ${t[2]}^2 - ${t[0]}^2$`, `$PT = ${t[1]}$`] };
  }),
  make('trig-height', 'Height and distance', 'Trigonometry', (rng) => {
    const angle = pick(rng, [30, 45, 60] as const);
    const dist = randomInt(rng, 10, 60);
    const h = heightFromElevation(dist, angle);
    return { prompt: `From a point ${dist} m from the foot of a tower, the angle of elevation of its top is ${angle}°. Find the height (2 decimal places).`, answer: r2(h), tolerance: 0.01,
      hints: ['Draw the right triangle: distance is the base, height is the side opposite the angle.', '$\\tan\\theta = \\dfrac{\\text{opposite}}{\\text{adjacent}}$'],
      explanation: [`$h = ${dist}\\tan ${angle}^\\circ$`, `$h \\approx ${r2(h)}$ m`] };
  }),
  make('remainder-theorem', 'Remainder theorem', 'Polynomials', (rng, d) => {
    const coeffs = [randomInt(rng, 1, 3), randomInt(rng, -5, 5), randomInt(rng, -6, 6), randomInt(rng, -8, 8)];
    const k = randomInt(rng, -2 - d, 2 + d) || 1;
    const rem = syntheticDivision(coeffs, k).remainder;
    const [a, b, c, e] = coeffs as [number, number, number, number];
    return { prompt: `Find the remainder when $${a}x^3 + (${b})x^2 + (${c})x + (${e})$ is divided by $x - (${k})$.`, answer: rem,
      hints: ['You do not need long division.', 'Remainder = $p(k)$.'],
      explanation: [`$p(${k}) = ${evalPolynomial(coeffs, k)}$`] };
  }),
  make('derivative-value', 'Derivative at a point', 'Calculus', (rng, d) => {
    const a = randomInt(rng, 1, 4);
    const b = randomInt(rng, -5, 5);
    const c = randomInt(rng, -6, 6);
    const x0 = randomInt(rng, -3, 3);
    const ans = 3 * a * x0 * x0 + 2 * b * x0 + c;
    return { prompt: `If $f(x) = ${a}x^3 + (${b})x^2 + (${c})x${d > 1 ? ' + 7' : ''}$, find $f'(${x0})$.`, answer: ans,
      hints: ['Use the power rule term by term.', "$f'(x) = 3ax^2 + 2bx + c$"],
      explanation: [`$f'(x) = ${3 * a}x^2 + ${2 * b}x + ${c}$`, `$f'(${x0}) = ${ans}$`] };
  }),
  make('bayes-posterior', "Bayes' theorem", 'Probability', (rng) => {
    const prev = pick(rng, [0.01, 0.02, 0.05, 0.1] as const);
    const sens = pick(rng, [0.9, 0.95, 0.99] as const);
    const fpr = pick(rng, [0.02, 0.05, 0.1] as const);
    const [post] = bayesPosterior([prev, 1 - prev], [sens, fpr]) as [number, number];
    return { prompt: `A disease affects ${prev * 100}% of people. A test is positive for ${sens * 100}% of sick people and for ${fpr * 100}% of healthy people. A person tests positive. What is the probability they are sick? (3 decimal places)`, answer: Math.round(post * 1000) / 1000, tolerance: 0.001,
      hints: ['Compute P(positive) using both groups.', '$P(S\\mid +) = \\dfrac{P(S)P(+\\mid S)}{P(+)}$'],
      explanation: [`$P(+) = ${prev}\\times${sens} + ${r2(1 - prev) === 1 - prev ? 1 - prev : (1 - prev).toFixed(2)}\\times${fpr}$`, `$P(S\\mid +) \\approx ${post.toFixed(3)}$`] };
  }),
];

export function getGenerator(id: string): QuestionGenerator | undefined {
  return GENERATORS.find((g) => g.id === id);
}
