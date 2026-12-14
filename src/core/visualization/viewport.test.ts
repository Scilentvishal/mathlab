import { describe, expect, it } from 'vitest';
import { fromPx, niceTicks, samplePath, toPx, type Viewport } from './viewport';

const v: Viewport = { xMin: -10, xMax: 10, yMin: -5, yMax: 5, width: 400, height: 200 };

describe('viewport', () => {
  it('maps coordinates and round-trips', () => {
    expect(toPx(v, 0, 0)).toEqual({ px: 200, py: 100 });
    expect(toPx(v, -10, 5)).toEqual({ px: 0, py: 0 });
    const p = toPx(v, 3.5, -2);
    const q = fromPx(v, p.px, p.py);
    expect(q.x).toBeCloseTo(3.5, 10);
    expect(q.y).toBeCloseTo(-2, 10);
  });
  it('generates nice ticks', () => {
    expect(niceTicks(0, 10, 5)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(niceTicks(1, 1)).toEqual([]);
  });
  it('breaks path at asymptotes and undefined values', () => {
    const tanPath = samplePath(Math.tan, { ...v, xMin: -3, xMax: 3 }, 600);
    expect(tanPath.match(/M/g)?.length).toBeGreaterThan(1);
    const sqrtPath = samplePath(Math.sqrt, v, 100);
    expect(sqrtPath.startsWith('M')).toBe(true);
    expect(sqrtPath.match(/M/g)?.length).toBe(1);
  });
});
