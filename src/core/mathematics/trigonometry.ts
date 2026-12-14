import { assertFinite, assertPositive, MathError, MathErrorCode } from '../errors';

export const toRadians = (deg: number): number => (deg * Math.PI) / 180;
export const toDegrees = (rad: number): number => (rad * 180) / Math.PI;

/** Point on the unit circle for an angle in degrees. */
export function unitCirclePoint(deg: number): { cos: number; sin: number } {
  assertFinite(deg, 'angle');
  return { cos: Math.cos(toRadians(deg)), sin: Math.sin(toRadians(deg)) };
}

/** tan θ; returns null where undefined (θ = 90° + 180°k). */
export function tanDeg(deg: number): number | null {
  assertFinite(deg, 'angle');
  const r = ((deg % 180) + 180) % 180;
  if (Math.abs(r - 90) < 1e-9) return null;
  return Math.tan(toRadians(deg));
}

/** Height of an object from horizontal distance and angle of elevation (degrees, 0 < θ < 90). */
export function heightFromElevation(distance: number, elevationDeg: number): number {
  assertPositive(distance, 'distance');
  if (!(elevationDeg > 0 && elevationDeg < 90)) {
    throw new MathError(MathErrorCode.DOMAIN, 'Angle of elevation must be between 0° and 90°');
  }
  return distance * Math.tan(toRadians(elevationDeg));
}

/** Exact table values for standard angles, used for reference tests and "exact value" hints. */
export const EXACT_TRIG_TABLE = {
  0: { sin: '0', cos: '1', tan: '0' },
  30: { sin: '1/2', cos: '√3/2', tan: '1/√3' },
  45: { sin: '1/√2', cos: '1/√2', tan: '1' },
  60: { sin: '√3/2', cos: '1/2', tan: '√3' },
  90: { sin: '1', cos: '0', tan: 'undefined' },
} as const;

/** y = A sin(B(x − C)) + D sample for wave visualisation. */
export function sineWave(amplitude: number, frequency: number, phase: number, offset: number): (x: number) => number {
  return (x) => amplitude * Math.sin(frequency * (x - phase)) + offset;
}
