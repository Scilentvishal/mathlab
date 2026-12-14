import type { Chapter, ClassLevel } from './schema';
import { BOARDS } from './boards/boards';

type Strand = Chapter['strand'];
type Seed = readonly [title: string, strand: Strand, lessonIds?: readonly string[], generatorIds?: readonly string[]];

/** Initial topic inventory from the project brief — NOT a verified syllabus. */
const INVENTORY: Record<ClassLevel, readonly Seed[]> = {
  8: [
    ['Rational numbers', 'number'], ['Linear equations in one variable', 'algebra', [], ['linear-equation']],
    ['Understanding quadrilaterals', 'geometry'], ['Practical geometry', 'geometry'], ['Data handling', 'statistics', [], ['mean-median']],
    ['Squares and square roots', 'number'], ['Cubes and cube roots', 'number'], ['Comparing quantities', 'number'],
    ['Algebraic expressions and identities', 'algebra'], ['Mensuration', 'mensuration'], ['Exponents and powers', 'number'],
    ['Direct and inverse proportions', 'number'], ['Factorization', 'algebra'], ['Introduction to graphs', 'algebra'], ['Number patterns', 'number'],
  ],
  9: [
    ['Number systems', 'number'], ['Polynomials', 'algebra', ['remainder-factor-theorem'], ['remainder-theorem']],
    ['Coordinate geometry', 'geometry', [], ['distance-formula']], ['Linear equations in two variables', 'algebra'],
    ['Euclidean geometry', 'geometry'], ['Lines and angles', 'geometry'], ['Triangles', 'geometry'],
    ['Quadrilaterals', 'geometry'], ['Circles', 'geometry'], ["Heron's formula", 'mensuration', [], ['heron-area']],
    ['Surface areas and volumes', 'mensuration'], ['Statistics', 'statistics', [], ['mean-median']], ['Probability', 'probability', ['probability-basics'], ['dice-probability']],
  ],
  10: [
    ['Real numbers', 'number'], ['Polynomials', 'algebra', ['remainder-factor-theorem'], ['remainder-theorem']], ['Pair of linear equations', 'algebra'],
    ['Quadratic equations', 'algebra', ['quadratic-equations'], ['quadratic-roots', 'discriminant-nature']],
    ['Arithmetic progressions', 'algebra', ['sequences-series'], ['ap-nth-term']], ['Triangles', 'geometry', ['pythagoras-theorem'], ['pythagoras-hypotenuse', 'bpt-missing-side']],
    ['Coordinate geometry', 'geometry', [], ['distance-formula']], ['Trigonometry', 'trigonometry', ['trig-unit-circle'], ['trig-height']],
    ['Applications of trigonometry', 'trigonometry', ['trig-unit-circle'], ['trig-height']], ['Circles', 'geometry', [], ['tangent-length']],
    ['Geometrical constructions', 'geometry'], ['Areas related to circles', 'mensuration'], ['Surface areas and volumes', 'mensuration'],
    ['Statistics', 'statistics', [], ['mean-median']], ['Probability', 'probability', ['probability-basics'], ['dice-probability']],
  ],
  11: [
    ['Sets', 'discrete'], ['Relations and functions', 'algebra'], ['Trigonometric functions', 'trigonometry', ['trig-unit-circle']],
    ['Mathematical induction', 'discrete'], ['Complex numbers', 'algebra'], ['Quadratic equations', 'algebra', ['quadratic-equations'], ['quadratic-roots']],
    ['Linear inequalities', 'algebra'], ['Permutations and combinations', 'discrete', [], ['combinations']], ['Binomial theorem', 'algebra', ['binomial-theorem'], ['combinations']],
    ['Sequences and series', 'algebra', ['sequences-series'], ['ap-nth-term']], ['Straight lines', 'geometry'], ['Conic sections', 'geometry'],
    ['Introduction to three-dimensional geometry', 'geometry'], ['Limits and derivatives', 'calculus', ['calculus-derivative'], ['derivative-value']],
    ['Mathematical reasoning', 'discrete'], ['Statistics', 'statistics', [], ['mean-median']], ['Probability', 'probability', ['probability-basics'], ['dice-probability']],
  ],
  12: [
    ['Relations and functions', 'algebra'], ['Inverse trigonometric functions', 'trigonometry'], ['Matrices', 'algebra'], ['Determinants', 'algebra'],
    ['Continuity and differentiability', 'calculus', ['calculus-derivative']], ['Applications of derivatives', 'calculus', ['calculus-derivative'], ['derivative-value']],
    ['Integrals', 'calculus', ['calculus-derivative']], ['Applications of integrals', 'calculus'], ['Differential equations', 'calculus'],
    ['Vector algebra', 'vectors'], ['Three-dimensional geometry', 'vectors'], ['Linear programming', 'algebra'], ['Probability', 'probability', ['bayes-theorem', 'probability-basics'], ['dice-probability', 'bayes-posterior']],
  ],
};

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CHAPTERS: readonly Chapter[] = (Object.entries(INVENTORY) as [string, readonly Seed[]][]).flatMap(
  ([cls, seeds]) =>
    seeds.map(([title, strand, lessonIds = [], generatorIds = []]) => ({
      id: `c${cls}-${slug(title)}`,
      classLevel: Number(cls) as ClassLevel,
      title,
      strand,
      // Every board starts as 'unverified' — see boards.ts.
      boardMappings: Object.fromEntries(BOARDS.map((b) => [b.id, 'unverified' as const])),
      lessonIds: [...lessonIds],
      generatorIds: [...generatorIds],
    })),
);

export function chaptersForClass(level: ClassLevel): readonly Chapter[] {
  return CHAPTERS.filter((c) => c.classLevel === level);
}

export function findChapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}
