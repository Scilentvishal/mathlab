import { describe, expect, it } from 'vitest';
import { computeSolidMetrics, DEFAULT_SOLID_PARAMS, SOLID_IDS } from './solids3d';
import { classifyConic, det3, revolutionVolume, surfaceGradient, vec3AngleDeg, vec3Cross, vec3Dot, vec3Mag } from './math3d';

describe('solids3d', () => {
  it('computes textbook reference values for all 9 solids', () => {
    const cube = computeSolidMetrics('cube', { a: 4, b: 4, c: 4, sliceRatio: 0.5 });
    expect(cube.volume).toBe(64);
    expect(cube.lateralArea).toBe(64);
    expect(cube.totalArea).toBe(96);
    expect(cube.extraValue).toBeCloseTo(4 * Math.sqrt(3), 10);

    const cuboid = computeSolidMetrics('cuboid', { a: 3, b: 4, c: 12, sliceRatio: 0.5 });
    expect(cuboid.volume).toBe(144);
    expect(cuboid.extraValue).toBeCloseTo(13, 10);

    const cyl = computeSolidMetrics('cylinder', { a: 3, b: 5, c: 3, sliceRatio: 0.5 });
    expect(cyl.volume).toBeCloseTo(45 * Math.PI, 10);
    expect(cyl.lateralArea).toBeCloseTo(30 * Math.PI, 10);
    expect(cyl.totalArea).toBeCloseTo(48 * Math.PI, 10);

    const cone = computeSolidMetrics('cone', { a: 3, b: 4, c: 3, sliceRatio: 0.5 });
    expect(cone.extraValue).toBeCloseTo(5, 10);
    expect(cone.volume).toBeCloseTo(12 * Math.PI, 10);
    expect(cone.lateralArea).toBeCloseTo(15 * Math.PI, 10);
    expect(cone.slice.area).toBeCloseTo(Math.PI * 1.5 * 1.5, 10);

    const sphere = computeSolidMetrics('sphere', { a: 3, b: 3, c: 3, sliceRatio: 0.5 });
    expect(sphere.volume).toBeCloseTo(36 * Math.PI, 10);
    expect(sphere.totalArea).toBeCloseTo(36 * Math.PI, 10);
    expect(sphere.slice.area).toBeCloseTo(9 * Math.PI, 10);

    const hemi = computeSolidMetrics('hemisphere', { a: 3, b: 3, c: 3, sliceRatio: 0 });
    expect(hemi.volume).toBeCloseTo(18 * Math.PI, 10);
    expect(hemi.totalArea).toBeCloseTo(27 * Math.PI, 10);

    const frustum = computeSolidMetrics('frustum', { a: 4, b: 3, c: 1, sliceRatio: 0.5 });
    expect(frustum.volume).toBeCloseTo(21 * Math.PI, 10);
    expect(frustum.extraValue).toBeCloseTo(Math.hypot(3, 3), 10);

    const pyr = computeSolidMetrics('pyramid', { a: 6, b: 4, c: 6, sliceRatio: 0.5 });
    expect(pyr.extraValue).toBeCloseTo(5, 10);
    expect(pyr.volume).toBe(48);
    expect(pyr.totalArea).toBe(96);

    const prism = computeSolidMetrics('prism', { a: 6, b: 4, c: 10, sliceRatio: 0.5 });
    expect(prism.volume).toBe(120);
  });

  it('satisfies Euler V - E + F = 2 on all polyhedra and computes all defaults cleanly', () => {
    SOLID_IDS.forEach((id) => {
      const m = computeSolidMetrics(id, DEFAULT_SOLID_PARAMS[id]);
      expect(m.volume).toBeGreaterThan(0);
      if (m.euler) expect(m.euler.vertices - m.euler.edges + m.euler.faces).toBe(2);
    });
  });
});

describe('math3d', () => {
  it('computes 3D dot, cross, angle and determinant accurately', () => {
    const i = { x: 1, y: 0, z: 0 };
    const j = { x: 0, y: 1, z: 0 };
    expect(vec3Dot(i, j)).toBe(0);
    expect(vec3Cross(i, j)).toEqual({ x: 0, y: 0, z: 1 });
    expect(vec3AngleDeg(i, j)).toBeCloseTo(90, 10);
    expect(vec3Mag({ x: 2, y: 3, z: 6 })).toBe(7);
    expect(det3([2, 0, 0, 0, 3, 0, 0, 0, 4])).toBe(24);
    expect(det3([1, 2, 3, 2, 4, 6, 0, 1, 1])).toBe(0);
  });

  it('classifies conic sections by plane tilt', () => {
    expect(classifyConic(30, 0, 1.5).kind).toBe('circle');
    expect(classifyConic(30, 35, 1.5).kind).toBe('ellipse');
    expect(classifyConic(30, 60, 1.5).kind).toBe('parabola');
    expect(classifyConic(30, 80, 1.5).kind).toBe('hyperbola');
    expect(classifyConic(30, 30, 0).kind).toBe('degenerate');
  });

  it('computes 3D surface gradients and solid of revolution volume', () => {
    const g = surfaceGradient('paraboloid', 2, -4);
    expect(g.fx).toBeCloseTo(1, 5);
    expect(g.fy).toBeCloseTo(-2, 5);
    expect(revolutionVolume('sqrt', 0, 4, 360)).toBeCloseTo(8 * Math.PI, 6);
    expect(revolutionVolume('sqrt', 0, 4, 180)).toBeCloseTo(4 * Math.PI, 6);
  });
});
