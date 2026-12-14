import type { Lesson } from './schema';

/** Lightweight index (no content) used for navigation & search without loading lesson bodies. */
export interface LessonIndexEntry {
  readonly id: string;
  readonly title: string;
  readonly kind: Lesson['kind'];
  readonly classLevels: Lesson['classLevels'];
  readonly completeness: Lesson['completeness'];
  readonly keywords: readonly string[];
}

type Loader = () => Promise<Lesson>;

const byId = (id: string) => async (): Promise<Lesson> => {
  const { referenceLessons } = await import('./content/referenceLessons');
  const found = referenceLessons.find((l) => l.id === id);
  if (!found) throw new Error(`Lesson ${id} not found`);
  return found;
};

/** To add a lesson: add a loader here + an index entry. Nothing else changes. */
const LOADERS: Record<string, Loader> = {
  'pythagoras-theorem': async () => (await import('./content/pythagoras')).pythagorasLesson,
  'quadratic-equations': async () => (await import('./content/quadratic')).quadraticLesson,
  'trig-unit-circle': byId('trig-unit-circle'),
  'probability-basics': byId('probability-basics'),
  'bayes-theorem': byId('bayes-theorem'),
  'remainder-factor-theorem': byId('remainder-factor-theorem'),
  'binomial-theorem': byId('binomial-theorem'),
  'sequences-series': byId('sequences-series'),
  'calculus-derivative': byId('calculus-derivative'),
};

export const LESSON_INDEX: readonly LessonIndexEntry[] = [
  { id: 'pythagoras-theorem', title: 'Pythagoras Theorem and its Converse', kind: 'theorem', classLevels: [8, 10], completeness: 'complete', keywords: ['right triangle', 'hypotenuse', 'distance', 'converse'] },
  { id: 'quadratic-equations', title: 'Quadratic Equations', kind: 'topic', classLevels: [10, 11], completeness: 'complete', keywords: ['discriminant', 'parabola', 'roots', 'formula'] },
  { id: 'trig-unit-circle', title: 'Trigonometric Ratios and the Unit Circle', kind: 'topic', classLevels: [10, 11], completeness: 'reference', keywords: ['sine', 'cosine', 'tangent', 'height and distance'] },
  { id: 'probability-basics', title: 'Probability: Experiments and Simulation', kind: 'topic', classLevels: [9, 10, 11, 12], completeness: 'reference', keywords: ['dice', 'coin', 'conditional'] },
  { id: 'bayes-theorem', title: "Bayes' Theorem", kind: 'theorem', classLevels: [12], completeness: 'reference', keywords: ['posterior', 'prior', 'screening'] },
  { id: 'remainder-factor-theorem', title: 'Remainder and Factor Theorems', kind: 'theorem', classLevels: [9, 10], completeness: 'reference', keywords: ['polynomial', 'synthetic division'] },
  { id: 'binomial-theorem', title: 'Binomial Theorem', kind: 'theorem', classLevels: [11], completeness: 'reference', keywords: ['expansion', 'combination', 'pascal'] },
  { id: 'sequences-series', title: 'Sequences and Series (AP and GP)', kind: 'topic', classLevels: [10, 11], completeness: 'reference', keywords: ['arithmetic', 'geometric', 'progression', 'sum'] },
  { id: 'calculus-derivative', title: 'Derivative, Tangent and Area under a Curve', kind: 'topic', classLevels: [11, 12], completeness: 'reference', keywords: ['tangent', 'secant', 'integral', 'limit', 'differentiation'] },
];

const cache = new Map<string, Promise<Lesson>>();

export function loadLesson(id: string): Promise<Lesson> {
  const loader = LOADERS[id];
  if (!loader) return Promise.reject(new Error(`Unknown lesson: ${id}`));
  let p = cache.get(id);
  if (!p) {
    p = loader();
    cache.set(id, p);
  }
  return p;
}

export function lessonIds(): string[] {
  return Object.keys(LOADERS);
}
