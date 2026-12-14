import { integrate } from './calculus';

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const vec3Mag = (v: Vec3): number => Math.hypot(v.x, v.y, v.z);
export const vec3Dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const vec3Cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

export function vec3AngleDeg(a: Vec3, b: Vec3): number | null {
  const ma = vec3Mag(a);
  const mb = vec3Mag(b);
  if (ma < 1e-9 || mb < 1e-9) return null;
  const cos = Math.min(1, Math.max(-1, vec3Dot(a, b) / (ma * mb)));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function vec3Projection(a: Vec3, onto: Vec3): Vec3 {
  const denom = vec3Dot(onto, onto);
  if (denom < 1e-9) return { x: 0, y: 0, z: 0 };
  const s = vec3Dot(a, onto) / denom;
  return { x: onto.x * s, y: onto.y * s, z: onto.z * s };
}

/** 3×3 matrix stored row-major: [m00, m01, m02, m10, m11, m12, m20, m21, m22]. */
export type Mat3 = readonly [number, number, number, number, number, number, number, number, number];

export function det3(m: Mat3): number {
  const [a, b, c, d, e, f, g, h, i] = m;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

export function transformVec3(m: Mat3, v: Vec3): Vec3 {
  return {
    x: m[0] * v.x + m[1] * v.y + m[2] * v.z,
    y: m[3] * v.x + m[4] * v.y + m[5] * v.z,
    z: m[6] * v.x + m[7] * v.y + m[8] * v.z,
  };
}

export type ConicKind = 'circle' | 'ellipse' | 'parabola' | 'hyperbola' | 'degenerate';

export interface ConicAnalysis {
  readonly kind: ConicKind;
  readonly eccentricity: number;
  readonly label: string;
}

/**
 * Double-napped cone with semi-vertical angle `coneAngleDeg` (from axis) cut by a plane
 * tilted `planeTiltDeg` from horizontal (0° = horizontal, 90° = vertical) at height `offset`.
 * Eccentricity e = sin(tilt) / cos(coneAngle).
 */
export function classifyConic(coneAngleDeg: number, planeTiltDeg: number, offset: number): ConicAnalysis {
  const alpha = (coneAngleDeg * Math.PI) / 180;
  const beta = (Math.abs(planeTiltDeg) * Math.PI) / 180;
  const e = Math.sin(beta) / Math.cos(alpha);
  if (Math.abs(offset) < 0.04) {
    return { kind: 'degenerate', eccentricity: e, label: 'Degenerate (passes through apex)' };
  }
  if (Math.abs(planeTiltDeg) < 1) {
    return { kind: 'circle', eccentricity: 0, label: 'Circle (e = 0)' };
  }
  const critical = 90 - coneAngleDeg;
  if (Math.abs(Math.abs(planeTiltDeg) - critical) < 1.5) {
    return { kind: 'parabola', eccentricity: 1, label: 'Parabola (e = 1)' };
  }
  if (Math.abs(planeTiltDeg) < critical) {
    return { kind: 'ellipse', eccentricity: e, label: `Ellipse (e = ${e.toFixed(2)})` };
  }
  return { kind: 'hyperbola', eccentricity: e, label: `Hyperbola (e = ${e.toFixed(2)})` };
}

export type SurfaceId = 'paraboloid' | 'saddle' | 'ripple' | 'gaussian';

export function evalSurface(id: SurfaceId, x: number, y: number): number {
  switch (id) {
    case 'paraboloid': return 0.25 * (x * x + y * y) - 1;
    case 'saddle': return 0.22 * (x * x - y * y);
    case 'ripple': {
      const r = Math.hypot(x, y);
      return r < 1e-4 ? 1.5 : (1.5 * Math.sin(r * 1.4)) / (r * 0.7 + 0.5);
    }
    case 'gaussian': return 2.2 * Math.exp(-0.22 * (x * x + y * y)) - 0.3;
  }
}

export function surfaceGradient(id: SurfaceId, x: number, y: number, h = 1e-4): { fx: number; fy: number; z: number } {
  const z = evalSurface(id, x, y);
  const fx = (evalSurface(id, x + h, y) - evalSurface(id, x - h, y)) / (2 * h);
  const fy = (evalSurface(id, x, y + h) - evalSurface(id, x, y - h)) / (2 * h);
  return { fx, fy, z };
}

export type RevolutionCurveId = 'sqrt' | 'parabola' | 'sine' | 'cone-line';

export function evalRevolutionCurve(id: RevolutionCurveId, x: number): number {
  switch (id) {
    case 'sqrt': return Math.sqrt(Math.max(0, x));
    case 'parabola': return 0.25 * x * x + 0.4;
    case 'sine': return 1.1 + 0.55 * Math.sin(x * 1.4);
    case 'cone-line': return 0.45 * x;
  }
}

/** Volume of solid of revolution around x-axis: V = π ∫_a^b [f(x)]² dx (scaled by sweepDeg in [0,360]). */
export function revolutionVolume(id: RevolutionCurveId, a: number, b: number, sweepDeg = 360): number {
  const full = Math.PI * integrate((x) => evalRevolutionCurve(id, x) ** 2, a, b, 200);
  return full * (Math.min(360, Math.max(0, sweepDeg)) / 360);
}
