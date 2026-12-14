import { assertPositive } from '../errors';

export const SOLID_IDS = [
  'cube',
  'cuboid',
  'cylinder',
  'cone',
  'sphere',
  'hemisphere',
  'frustum',
  'pyramid',
  'prism',
] as const;

export type SolidId = (typeof SOLID_IDS)[number];

export interface SolidParams {
  /** Primary dimension: side a (cube), length l (cuboid), radius r (cylinder/cone/sphere/hemi/frustum bottom), base b (pyramid/prism). */
  readonly a: number;
  /** Secondary dimension: width w (cuboid), height h (cylinder/cone/frustum/pyramid), triangle height ht (prism). */
  readonly b: number;
  /** Tertiary dimension: height h (cuboid), top radius rTop (frustum), length L (prism). */
  readonly c: number;
  /** Normalized cross-section height ratio in [0, 1] from bottom to top of the solid. */
  readonly sliceRatio: number;
}

export interface FormulaMetric {
  readonly label: string;
  readonly latex: string;
  readonly value: number;
  readonly unit: string;
}

export interface EulerInfo {
  readonly vertices: number;
  readonly edges: number;
  readonly faces: number;
}

export interface SliceInfo {
  readonly shapeName: string;
  readonly area: number;
  readonly perimeter: number;
  readonly dimensionNote: string;
}

export interface SolidMetrics {
  readonly id: SolidId;
  readonly name: string;
  readonly classLevels: readonly number[];
  readonly supportsUnfold: boolean;
  readonly volume: number;
  readonly lateralArea: number;
  readonly totalArea: number;
  readonly extraLabel: string;
  readonly extraValue: number;
  readonly euler: EulerInfo | null;
  readonly slice: SliceInfo;
  readonly formulas: readonly FormulaMetric[];
}

export const DEFAULT_SOLID_PARAMS: Record<SolidId, SolidParams> = {
  cube: { a: 3, b: 3, c: 3, sliceRatio: 0.5 },
  cuboid: { a: 4, b: 2.5, c: 3, sliceRatio: 0.5 },
  cylinder: { a: 1.8, b: 4, c: 1.8, sliceRatio: 0.5 },
  cone: { a: 2.2, b: 4.2, c: 2.2, sliceRatio: 0.5 },
  sphere: { a: 2.4, b: 2.4, c: 2.4, sliceRatio: 0.5 },
  hemisphere: { a: 2.5, b: 2.5, c: 2.5, sliceRatio: 0.5 },
  frustum: { a: 2.5, b: 3.6, c: 1.2, sliceRatio: 0.5 },
  pyramid: { a: 3.4, b: 3.8, c: 3.4, sliceRatio: 0.5 },
  prism: { a: 3.0, b: 2.6, c: 4.2, sliceRatio: 0.5 },
};

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export function computeSolidMetrics(id: SolidId, p: SolidParams): SolidMetrics {
  const t = clamp01(p.sliceRatio);
  switch (id) {
    case 'cube': {
      assertPositive(p.a, 'side a');
      const a = p.a;
      const volume = a ** 3;
      const lateralArea = 4 * a * a;
      const totalArea = 6 * a * a;
      const diag = a * Math.sqrt(3);
      return {
        id, name: 'Cube', classLevels: [8, 9, 10], supportsUnfold: true,
        volume, lateralArea, totalArea, extraLabel: 'Space Diagonal', extraValue: diag,
        euler: { vertices: 8, edges: 12, faces: 6 },
        slice: { shapeName: 'Square', area: a * a, perimeter: 4 * a, dimensionNote: `side = ${a.toFixed(2)}` },
        formulas: [
          { label: 'Volume', latex: 'V = a^3', value: volume, unit: 'u³' },
          { label: 'LSA', latex: '\\text{LSA} = 4a^2', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = 6a^2', value: totalArea, unit: 'u²' },
          { label: 'Diagonal', latex: 'd = a\\sqrt{3}', value: diag, unit: 'u' },
        ],
      };
    }
    case 'cuboid': {
      assertPositive(p.a, 'length l');
      assertPositive(p.b, 'width w');
      assertPositive(p.c, 'height h');
      const [l, w, h] = [p.a, p.b, p.c];
      const volume = l * w * h;
      const lateralArea = 2 * h * (l + w);
      const totalArea = 2 * (l * w + w * h + h * l);
      const diag = Math.hypot(l, w, h);
      return {
        id, name: 'Cuboid', classLevels: [8, 9, 10], supportsUnfold: true,
        volume, lateralArea, totalArea, extraLabel: 'Space Diagonal', extraValue: diag,
        euler: { vertices: 8, edges: 12, faces: 6 },
        slice: { shapeName: 'Rectangle', area: l * w, perimeter: 2 * (l + w), dimensionNote: `${l.toFixed(2)} × ${w.toFixed(2)}` },
        formulas: [
          { label: 'Volume', latex: 'V = lwh', value: volume, unit: 'u³' },
          { label: 'LSA', latex: '\\text{LSA} = 2h(l+w)', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = 2(lw+wh+hl)', value: totalArea, unit: 'u²' },
          { label: 'Diagonal', latex: 'd = \\sqrt{l^2+w^2+h^2}', value: diag, unit: 'u' },
        ],
      };
    }
    case 'cylinder': {
      assertPositive(p.a, 'radius r');
      assertPositive(p.b, 'height h');
      const [r, h] = [p.a, p.b];
      const volume = Math.PI * r * r * h;
      const lateralArea = 2 * Math.PI * r * h;
      const totalArea = 2 * Math.PI * r * (r + h);
      const circ = 2 * Math.PI * r;
      return {
        id, name: 'Right Circular Cylinder', classLevels: [8, 9, 10], supportsUnfold: true,
        volume, lateralArea, totalArea, extraLabel: 'Circumference', extraValue: circ,
        euler: null,
        slice: { shapeName: 'Circle', area: Math.PI * r * r, perimeter: circ, dimensionNote: `r = ${r.toFixed(2)}` },
        formulas: [
          { label: 'Volume', latex: 'V = \\pi r^2 h', value: volume, unit: 'u³' },
          { label: 'CSA', latex: '\\text{CSA} = 2\\pi rh', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = 2\\pi r(r+h)', value: totalArea, unit: 'u²' },
          { label: 'Base Area', latex: 'A_b = \\pi r^2', value: Math.PI * r * r, unit: 'u²' },
        ],
      };
    }
    case 'cone': {
      assertPositive(p.a, 'radius r');
      assertPositive(p.b, 'height h');
      const [r, h] = [p.a, p.b];
      const slant = Math.hypot(r, h);
      const volume = (Math.PI * r * r * h) / 3;
      const lateralArea = Math.PI * r * slant;
      const totalArea = Math.PI * r * (r + slant);
      const rSlice = r * (1 - t);
      return {
        id, name: 'Right Circular Cone', classLevels: [9, 10], supportsUnfold: true,
        volume, lateralArea, totalArea, extraLabel: 'Slant Height l', extraValue: slant,
        euler: null,
        slice: {
          shapeName: rSlice < 1e-4 ? 'Apex Point' : 'Circle',
          area: Math.PI * rSlice * rSlice,
          perimeter: 2 * Math.PI * rSlice,
          dimensionNote: `r(y) = ${rSlice.toFixed(2)}`,
        },
        formulas: [
          { label: 'Volume', latex: 'V = \\tfrac{1}{3}\\pi r^2 h', value: volume, unit: 'u³' },
          { label: 'CSA', latex: '\\text{CSA} = \\pi r l', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = \\pi r(r+l)', value: totalArea, unit: 'u²' },
          { label: 'Slant', latex: 'l = \\sqrt{r^2+h^2}', value: slant, unit: 'u' },
        ],
      };
    }
    case 'sphere': {
      assertPositive(p.a, 'radius r');
      const r = p.a;
      const volume = (4 / 3) * Math.PI * r ** 3;
      const totalArea = 4 * Math.PI * r * r;
      const y = (t * 2 - 1) * r;
      const rSlice = Math.sqrt(Math.max(0, r * r - y * y));
      return {
        id, name: 'Sphere', classLevels: [9, 10], supportsUnfold: false,
        volume, lateralArea: totalArea, totalArea, extraLabel: 'Great Circle Area', extraValue: Math.PI * r * r,
        euler: null,
        slice: {
          shapeName: rSlice < 1e-4 ? 'Pole Point' : 'Circle',
          area: Math.PI * rSlice * rSlice,
          perimeter: 2 * Math.PI * rSlice,
          dimensionNote: `r(y) = ${rSlice.toFixed(2)} at y = ${y.toFixed(2)}`,
        },
        formulas: [
          { label: 'Volume', latex: 'V = \\tfrac{4}{3}\\pi r^3', value: volume, unit: 'u³' },
          { label: 'Surface', latex: 'A = 4\\pi r^2', value: totalArea, unit: 'u²' },
          { label: 'Great Circle', latex: 'A_g = \\pi r^2', value: Math.PI * r * r, unit: 'u²' },
          { label: 'Slice Radius', latex: 'r_s = \\sqrt{r^2-y^2}', value: rSlice, unit: 'u' },
        ],
      };
    }
    case 'hemisphere': {
      assertPositive(p.a, 'radius r');
      const r = p.a;
      const volume = (2 / 3) * Math.PI * r ** 3;
      const lateralArea = 2 * Math.PI * r * r;
      const totalArea = 3 * Math.PI * r * r;
      const y = t * r;
      const rSlice = Math.sqrt(Math.max(0, r * r - y * y));
      return {
        id, name: 'Hemisphere', classLevels: [9, 10], supportsUnfold: false,
        volume, lateralArea, totalArea, extraLabel: 'Flat Base Area', extraValue: Math.PI * r * r,
        euler: null,
        slice: {
          shapeName: rSlice < 1e-4 ? 'Pole Point' : 'Circle',
          area: Math.PI * rSlice * rSlice,
          perimeter: 2 * Math.PI * rSlice,
          dimensionNote: `r(y) = ${rSlice.toFixed(2)}`,
        },
        formulas: [
          { label: 'Volume', latex: 'V = \\tfrac{2}{3}\\pi r^3', value: volume, unit: 'u³' },
          { label: 'CSA', latex: '\\text{CSA} = 2\\pi r^2', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = 3\\pi r^2', value: totalArea, unit: 'u²' },
          { label: 'Base Area', latex: 'A_b = \\pi r^2', value: Math.PI * r * r, unit: 'u²' },
        ],
      };
    }
    case 'frustum': {
      assertPositive(p.a, 'bottom radius R');
      assertPositive(p.b, 'height h');
      assertPositive(p.c, 'top radius r');
      const [R, h, r] = [p.a, p.b, p.c];
      const slant = Math.hypot(h, R - r);
      const volume = (Math.PI * h * (R * R + R * r + r * r)) / 3;
      const lateralArea = Math.PI * (R + r) * slant;
      const totalArea = lateralArea + Math.PI * (R * R + r * r);
      const rSlice = R + (r - R) * t;
      return {
        id, name: 'Frustum of a Cone', classLevels: [10], supportsUnfold: false,
        volume, lateralArea, totalArea, extraLabel: 'Slant Height l', extraValue: slant,
        euler: null,
        slice: {
          shapeName: 'Circle',
          area: Math.PI * rSlice * rSlice,
          perimeter: 2 * Math.PI * rSlice,
          dimensionNote: `r(y) = ${rSlice.toFixed(2)}`,
        },
        formulas: [
          { label: 'Volume', latex: 'V = \\tfrac{1}{3}\\pi h(R^2+Rr+r^2)', value: volume, unit: 'u³' },
          { label: 'CSA', latex: '\\text{CSA} = \\pi(R+r)l', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = \\pi(R+r)l + \\pi(R^2+r^2)', value: totalArea, unit: 'u²' },
          { label: 'Slant', latex: 'l = \\sqrt{h^2+(R-r)^2}', value: slant, unit: 'u' },
        ],
      };
    }
    case 'pyramid': {
      assertPositive(p.a, 'base side b');
      assertPositive(p.b, 'height h');
      const [b, h] = [p.a, p.b];
      const slant = Math.hypot(h, b / 2);
      const volume = (b * b * h) / 3;
      const lateralArea = 2 * b * slant;
      const totalArea = b * b + lateralArea;
      const bSlice = b * (1 - t);
      return {
        id, name: 'Square Pyramid', classLevels: [8, 9, 10], supportsUnfold: true,
        volume, lateralArea, totalArea, extraLabel: 'Slant Height s', extraValue: slant,
        euler: { vertices: 5, edges: 8, faces: 5 },
        slice: {
          shapeName: bSlice < 1e-4 ? 'Apex Point' : 'Square',
          area: bSlice * bSlice,
          perimeter: 4 * bSlice,
          dimensionNote: `side = ${bSlice.toFixed(2)}`,
        },
        formulas: [
          { label: 'Volume', latex: 'V = \\tfrac{1}{3}b^2 h', value: volume, unit: 'u³' },
          { label: 'LSA', latex: '\\text{LSA} = 2bs', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = b^2 + 2bs', value: totalArea, unit: 'u²' },
          { label: 'Slant', latex: 's = \\sqrt{h^2+(b/2)^2}', value: slant, unit: 'u' },
        ],
      };
    }
    case 'prism': {
      assertPositive(p.a, 'base b');
      assertPositive(p.b, 'triangle height ht');
      assertPositive(p.c, 'prism length L');
      const [b, ht, L] = [p.a, p.b, p.c];
      const leg = Math.hypot(b / 2, ht);
      const baseArea = 0.5 * b * ht;
      const perim = b + 2 * leg;
      const volume = baseArea * L;
      const lateralArea = perim * L;
      const totalArea = lateralArea + 2 * baseArea;
      const wSlice = b * (1 - t);
      return {
        id, name: 'Triangular Prism', classLevels: [8, 9, 10], supportsUnfold: true,
        volume, lateralArea, totalArea, extraLabel: 'Triangle Base Area', extraValue: baseArea,
        euler: { vertices: 6, edges: 9, faces: 5 },
        slice: {
          shapeName: wSlice < 1e-4 ? 'Top Ridge Edge' : 'Rectangle',
          area: wSlice * L,
          perimeter: 2 * (wSlice + L),
          dimensionNote: `${wSlice.toFixed(2)} × ${L.toFixed(2)}`,
        },
        formulas: [
          { label: 'Volume', latex: 'V = \\tfrac{1}{2}b h_t L', value: volume, unit: 'u³' },
          { label: 'LSA', latex: '\\text{LSA} = P_{\\triangle} \\cdot L', value: lateralArea, unit: 'u²' },
          { label: 'TSA', latex: '\\text{TSA} = \\text{LSA} + bh_t', value: totalArea, unit: 'u²' },
          { label: 'Euler', latex: 'V - E + F = 2', value: 2, unit: '' },
        ],
      };
    }
  }
}
