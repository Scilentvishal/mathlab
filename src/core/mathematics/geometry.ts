import { MathError, MathErrorCode, assertFinite, assertPositive } from '../errors';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export function distance(p: Point, q: Point): number {
  return Math.hypot(q.x - p.x, q.y - p.y);
}

export function midpoint(p: Point, q: Point): Point {
  return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
}

/** Section formula: point dividing PQ internally in ratio m:n. */
export function sectionPoint(p: Point, q: Point, m: number, n: number): Point {
  if (m + n === 0) throw new MathError(MathErrorCode.DIVISION_BY_ZERO, 'm + n must not be 0');
  return { x: (m * q.x + n * p.x) / (m + n), y: (m * q.y + n * p.y) / (m + n) };
}

/** Pythagoras: hypotenuse from legs. */
export function hypotenuse(a: number, b: number): number {
  assertPositive(a, 'a');
  assertPositive(b, 'b');
  return Math.sqrt(a * a + b * b);
}

/** Pythagoras: missing leg from hypotenuse and the other leg. */
export function missingLeg(c: number, a: number): number {
  assertPositive(c, 'hypotenuse');
  assertPositive(a, 'leg');
  if (a >= c) throw new MathError(MathErrorCode.DOMAIN, 'A leg must be shorter than the hypotenuse');
  return Math.sqrt(c * c - a * a);
}

/**
 * Converse of Pythagoras: classify a triangle by its sides.
 * Uses c² vs a²+b² with the longest side as c. Returns null if sides violate the triangle inequality.
 */
export type TriangleKind = 'right' | 'acute' | 'obtuse';
export function classifyBySides(s1: number, s2: number, s3: number, tol = 1e-9): TriangleKind | null {
  [s1, s2, s3].forEach((s, i) => assertPositive(s, `side ${i + 1}`));
  const [a, b, c] = [s1, s2, s3].sort((x, y) => x - y) as [number, number, number];
  if (a + b <= c) return null;
  const diff = a * a + b * b - c * c;
  const scale = Math.max(1, c * c);
  if (Math.abs(diff) <= tol * scale) return 'right';
  return diff > 0 ? 'acute' : 'obtuse';
}

/** Heron's formula. Returns null when the sides cannot form a triangle. */
export function heronArea(a: number, b: number, c: number): number | null {
  [a, b, c].forEach((s, i) => assertPositive(s, `side ${i + 1}`));
  if (a + b <= c || a + c <= b || b + c <= a) return null;
  const s = (a + b + c) / 2;
  return Math.sqrt(s * (s - a) * (s - b) * (s - c));
}

/** Triangle angle sum helper: third interior angle in degrees. */
export function thirdAngle(a: number, b: number): number {
  assertFinite(a, 'angle A');
  assertFinite(b, 'angle B');
  if (a <= 0 || b <= 0 || a + b >= 180) {
    throw new MathError(MathErrorCode.DOMAIN, 'Two angles of a triangle must be positive and sum to less than 180°');
  }
  return 180 - a - b;
}

/** Intersecting chords: PA·PB = PC·PD. Returns the missing segment PD given PA, PB, PC. */
export function intersectingChordsMissing(pa: number, pb: number, pc: number): number {
  assertPositive(pa, 'PA');
  assertPositive(pb, 'PB');
  assertPositive(pc, 'PC');
  return (pa * pb) / pc;
}

/** Basic Proportionality Theorem: DE ∥ BC ⇒ AD/DB = AE/EC. Returns EC given AD, DB, AE. */
export function bptMissing(ad: number, db: number, ae: number): number {
  assertPositive(ad, 'AD');
  assertPositive(db, 'DB');
  assertPositive(ae, 'AE');
  return (ae * db) / ad;
}

/** Tangent length from external point at distance d from centre of circle radius r. */
export function tangentLength(d: number, r: number): number {
  assertPositive(d, 'distance');
  assertPositive(r, 'radius');
  if (d <= r) throw new MathError(MathErrorCode.DOMAIN, 'Point must lie outside the circle');
  return Math.sqrt(d * d - r * r);
}

/** Area of a polygon (shoelace formula). Absolute value. */
export function polygonArea(points: readonly Point[]): number {
  if (points.length < 3) throw new MathError(MathErrorCode.INVALID_INPUT, 'A polygon needs at least 3 points');
  let sum = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length] as Point;
    sum += p.x * q.y - q.x * p.y;
  });
  return Math.abs(sum) / 2;
}
