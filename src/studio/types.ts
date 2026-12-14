import type * as THREE from 'three';
import type { SolidId } from '@/core/mathematics/solids3d';
import type { ClassLevel } from '@/curriculum/schema';

export type AdvancedLabId =
  | 'conics'
  | 'vectors'
  | 'matrix'
  | 'surfaces'
  | 'revolution'
  | 'pythagoras3d'
  | 'trig-helix';

export type LabId = SolidId | AdvancedLabId;

export type CameraPreset = 'iso' | 'front' | 'top' | 'side' | 'reset';

export interface ViewStyle {
  readonly xray: number;
  readonly wireframe: boolean;
  readonly showAxes: boolean;
  readonly showGrid: boolean;
  readonly showInternal: boolean;
  readonly autoRotate: boolean;
}

export interface InspectedPart {
  readonly name: string;
  readonly formula: string;
  readonly value: string;
  readonly description: string;
}

export interface LabCatalogItem {
  readonly id: LabId;
  readonly title: string;
  readonly subtitle: string;
  readonly category: 'solids' | 'geometry' | 'vectors' | 'calculus';
  readonly classLevels: readonly ClassLevel[];
  readonly accent: string;
}

export interface LabSceneController {
  readonly group: THREE.Group;
  dispose(): void;
}

export const LAB_CATEGORIES: readonly { readonly id: LabCatalogItem['category']; readonly label: string }[] = [
  { id: 'solids', label: '3D Solids & Mensuration' },
  { id: 'geometry', label: '3D Geometry & Conics' },
  { id: 'vectors', label: '3D Vectors & Matrices' },
  { id: 'calculus', label: '3D Calculus & Waves' },
];

export const LAB_CATALOG: readonly LabCatalogItem[] = [
  { id: 'cone', title: 'Right Circular Cone', subtitle: 'Unfold sector • Slant l • Slice', category: 'solids', classLevels: [9, 10], accent: '#38bdf8' },
  { id: 'cylinder', title: 'Right Circular Cylinder', subtitle: 'Unroll CSA • Caps • Slice', category: 'solids', classLevels: [8, 9, 10], accent: '#22d3ee' },
  { id: 'cube', title: 'Cube', subtitle: '6-face net • Space diagonal', category: 'solids', classLevels: [8, 9, 10], accent: '#818cf8' },
  { id: 'cuboid', title: 'Cuboid', subtitle: '6-face net • l × w × h', category: 'solids', classLevels: [8, 9, 10], accent: '#a78bfa' },
  { id: 'sphere', title: 'Sphere', subtitle: 'Great circle • Slice r(y)', category: 'solids', classLevels: [9, 10], accent: '#34d399' },
  { id: 'hemisphere', title: 'Hemisphere', subtitle: 'CSA vs TSA • Flat base', category: 'solids', classLevels: [9, 10], accent: '#2dd4bf' },
  { id: 'frustum', title: 'Frustum of a Cone', subtitle: 'Truncated cone • Slant l', category: 'solids', classLevels: [10], accent: '#fbbf24' },
  { id: 'pyramid', title: 'Square Pyramid', subtitle: '4-triangle net • Slant s', category: 'solids', classLevels: [8, 9, 10], accent: '#fb7185' },
  { id: 'prism', title: 'Triangular Prism', subtitle: 'Net unfold • Euler V−E+F=2', category: 'solids', classLevels: [8, 9, 10], accent: '#f472b6' },

  { id: 'conics', title: 'Conic Sections 3D Slicer', subtitle: 'Circle • Ellipse • Parabola • Hyperbola', category: 'geometry', classLevels: [11], accent: '#22d3ee' },
  { id: 'pythagoras3d', title: 'Pythagoras 3D Liquid Tanks', subtitle: 'a² + b² = c² volume transfer', category: 'geometry', classLevels: [8, 10], accent: '#f59e0b' },

  { id: 'vectors', title: '3D Vectors & Cross Product', subtitle: 'a × b area • Projection', category: 'vectors', classLevels: [12], accent: '#34d399' },
  { id: 'matrix', title: '3×3 Matrix Volume Morph', subtitle: 'Det(M) scaling • Basis i, j, k', category: 'vectors', classLevels: [12], accent: '#a78bfa' },

  { id: 'surfaces', title: '3D Surface & Tangent Plane', subtitle: 'z = f(x, y) • Gradient ∇f', category: 'calculus', classLevels: [11, 12], accent: '#38bdf8' },
  { id: 'revolution', title: '360° Solid of Revolution', subtitle: 'π ∫ [f(x)]² dx • Disk slices', category: 'calculus', classLevels: [12], accent: '#f43f5e' },
  { id: 'trig-helix', title: '3D Trig Wave Helix', subtitle: 'Unit circle → sin θ & cos θ shadows', category: 'calculus', classLevels: [10, 11], accent: '#fbbf24' },
];
