import * as THREE from 'three';
import {
  classifyConic,
  det3,
  evalRevolutionCurve,
  evalSurface,
  surfaceGradient,
  transformVec3,
  vec3Cross,
  vec3Dot,
  vec3Mag,
  vec3Projection,
  type Mat3,
  type RevolutionCurveId,
  type SurfaceId,
  type Vec3,
} from '@/core/mathematics/math3d';
import type { LabSceneController, ViewStyle } from '../types';
import { createArrow3D, createRod, createShellMaterial, disposeObject3D, tagPart } from '../threeUtils';

const fmt = (n: number): string => n.toFixed(2);

/* -------------------------------------------------------------------------- */
/* 1. Conic Sections 3D Slicer                                                */
/* -------------------------------------------------------------------------- */
export interface ConicsOptions {
  readonly coneAngleDeg: number; // 20..45
  readonly planeTiltDeg: number; // 0..90
  readonly offset: number; // -2.0..2.0
  readonly style: ViewStyle;
}

export function createConicsScene(opts: ConicsOptions): LabSceneController {
  const group = new THREE.Group();
  const apexY = 2.6;
  const nappeH = 2.5;
  const alpha = (opts.coneAngleDeg * Math.PI) / 180;
  const k = Math.tan(alpha);
  const rMax = nappeH * k;
  const analysis = classifyConic(opts.coneAngleDeg, opts.planeTiltDeg, opts.offset);

  // Double-napped cone centered at (0, apexY, 0)
  const lowerGeo = new THREE.ConeGeometry(rMax, nappeH, 64, 1, true);
  lowerGeo.translate(0, -nappeH / 2, 0);
  const upperGeo = new THREE.ConeGeometry(rMax, nappeH, 64, 1, true);
  upperGeo.rotateX(Math.PI);
  upperGeo.translate(0, nappeH / 2, 0);

  const coneMat = createShellMaterial(0x38bdf8, Math.min(0.45, opts.style.xray), opts.style.wireframe, []);
  const lower = new THREE.Mesh(lowerGeo, coneMat);
  lower.position.y = apexY;
  const upper = new THREE.Mesh(upperGeo, coneMat.clone());
  upper.position.y = apexY;

  tagPart(lower, {
    name: 'Lower Cone Nappe',
    formula: 'x^2 + z^2 = (y\\tan\\alpha)^2',
    value: `α = ${opts.coneAngleDeg}°`,
    description: 'Lower half of the double-napped right circular cone.',
  });
  tagPart(upper, {
    name: 'Upper Cone Nappe',
    formula: 'x^2 + z^2 = (y\\tan\\alpha)^2',
    value: `α = ${opts.coneAngleDeg}°`,
    description: 'Upper half meeting at the vertex/apex.',
  });
  group.add(lower, upper);

  // Cutting glass plane
  const beta = (opts.planeTiltDeg * Math.PI) / 180;
  const planeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 6.2),
    new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  planeMesh.rotation.x = -Math.PI / 2 + beta;
  planeMesh.position.set(0, apexY + opts.offset, 0);
  tagPart(planeMesh, {
    name: 'Cutting Plane',
    formula: `e = \\frac{\\sin\\beta}{\\cos\\alpha}`,
    value: analysis.label,
    description: `Plane tilt β = ${opts.planeTiltDeg}° against cone semi-angle α = ${opts.coneAngleDeg}°.`,
  });
  group.add(planeMesh);

  // Exact parametric intersection curve in apex-centered coordinates, shifted by +apexY
  const colorByKind: Record<string, number> = {
    circle: 0x22d3ee,
    ellipse: 0x34d399,
    parabola: 0xfbbf24,
    hyperbola: 0xf43f5e,
    degenerate: 0xc084fc,
  };
  const curveColor = colorByKind[analysis.kind] ?? 0x22d3ee;
  const lineMat = new THREE.LineBasicMaterial({ color: curveColor });

  const addCurveSegment = (pts: THREE.Vector3[]): void => {
    if (pts.length < 2) return;
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.Line(geo, lineMat));
    // Also render thicker glowing tube along points for strong visual contrast
    if (pts.length >= 4) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, Math.min(96, pts.length * 2), 0.045, 8, false),
        new THREE.MeshStandardMaterial({ color: curveColor, emissive: curveColor, emissiveIntensity: 0.85 }),
      );
      tagPart(tube, {
        name: `Conic Curve: ${analysis.kind.toUpperCase()}`,
        formula: `e = ${fmt(analysis.eccentricity)}`,
        value: analysis.label,
        description: 'Exact 3D intersection of the tilted cutting plane with the double cone.',
      });
      group.add(tube);
    }
  };

  if (opts.planeTiltDeg >= 89) {
    // Near-vertical cut z = -offset (shifted)
    const d = opts.offset === 0 ? 0.5 : opts.offset * 0.8;
    const steps = 120;
    const upperPts: THREE.Vector3[] = [];
    const lowerPts: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = -2.4 + (4.8 * i) / steps;
      const yAbs = Math.hypot(x, d) / k;
      if (yAbs <= nappeH) {
        upperPts.push(new THREE.Vector3(x, apexY + yAbs, d));
        lowerPts.push(new THREE.Vector3(x, apexY - yAbs, d));
      }
    }
    addCurveSegment(upperPts);
    addCurveSegment(lowerPts);
  } else {
    const m = Math.tan(beta);
    const y0 = opts.offset;
    const steps = 420;
    const zMin = -3.2;
    const zMax = 3.2;

    const collectBranch = (sign: 1 | -1): void => {
      let current: THREE.Vector3[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const z = zMin + ((zMax - zMin) * i) / steps;
        const y = y0 + m * z;
        const rhs = k * k * y * y - z * z;
        if (rhs >= 0 && Math.abs(y) <= nappeH) {
          current.push(new THREE.Vector3(sign * Math.sqrt(rhs), apexY + y, z));
        } else if (current.length > 0) {
          addCurveSegment(current);
          current = [];
        }
      }
      if (current.length > 0) addCurveSegment(current);
    };

    if (analysis.kind === 'circle' || analysis.kind === 'ellipse') {
      // Closed loop parametric order around ellipse
      const loopPts: THREE.Vector3[] = [];
      const zValid: { z: number; x: number; y: number }[] = [];
      for (let i = 0; i <= 200; i += 1) {
        const z = zMin + ((zMax - zMin) * i) / 200;
        const y = y0 + m * z;
        const rhs = k * k * y * y - z * z;
        if (rhs >= 0 && Math.abs(y) <= nappeH) {
          zValid.push({ z, x: Math.sqrt(rhs), y });
        }
      }
      zValid.forEach((p) => loopPts.push(new THREE.Vector3(p.x, apexY + p.y, p.z)));
      for (let i = zValid.length - 1; i >= 0; i -= 1) {
        const p = zValid[i];
        if (p) loopPts.push(new THREE.Vector3(-p.x, apexY + p.y, p.z));
      }
      if (loopPts.length > 3 && loopPts[0]) {
        loopPts.push(loopPts[0].clone());
        addCurveSegment(loopPts);
      }
    } else {
      // Open curve (parabola / hyperbola branches): trace -x -> 0 -> +x seamlessly per y-sign
      const upperBranch: { x: number; y: number; z: number }[] = [];
      const lowerBranch: { x: number; y: number; z: number }[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const z = zMin + ((zMax - zMin) * i) / steps;
        const y = y0 + m * z;
        const rhs = k * k * y * y - z * z;
        if (rhs >= 0 && Math.abs(y) <= nappeH) {
          const pt = { x: Math.sqrt(rhs), y, z };
          if (y >= 0) upperBranch.push(pt);
          else lowerBranch.push(pt);
        }
      }
      const makeContinuous = (pts: { x: number; y: number; z: number }[]): THREE.Vector3[] => {
        if (pts.length < 2) return [];
        // Order by z from one end back through apex-side vertex to the other end
        const out: THREE.Vector3[] = [];
        for (let i = pts.length - 1; i >= 0; i -= 1) {
          const p = pts[i];
          if (p) out.push(new THREE.Vector3(-p.x, apexY + p.y, p.z));
        }
        pts.forEach((p) => out.push(new THREE.Vector3(p.x, apexY + p.y, p.z)));
        return out;
      };
      const uPts = makeContinuous(upperBranch);
      const lPts = makeContinuous(lowerBranch);
      if (uPts.length > 0 && lPts.length > 0 && analysis.kind === 'hyperbola') {
        addCurveSegment(uPts);
        addCurveSegment(lPts);
      } else {
        if (uPts.length > 0) addCurveSegment(uPts);
        else if (lPts.length > 0) addCurveSegment(lPts);
        else { collectBranch(1); collectBranch(-1); }
      }
    }
  }

  return { group, dispose: () => disposeObject3D(group) };
}

/* -------------------------------------------------------------------------- */
/* 2. 3D Vectors, Cross Product & Orthogonal Projection                       */
/* -------------------------------------------------------------------------- */
export interface VectorsOptions {
  readonly a: Vec3;
  readonly b: Vec3;
  readonly style: ViewStyle;
}

export function createVectorsScene(opts: VectorsOptions): LabSceneController {
  const group = new THREE.Group();
  const origin = new THREE.Vector3(0, 0.02, 0);
  const va = new THREE.Vector3(opts.a.x, opts.a.y, opts.a.z);
  const vb = new THREE.Vector3(opts.b.x, opts.b.y, opts.b.z);
  const cross = vec3Cross(opts.a, opts.b);
  const vc = new THREE.Vector3(cross.x, cross.y, cross.z);
  const proj = vec3Projection(opts.a, opts.b);
  const vp = new THREE.Vector3(proj.x, proj.y, proj.z);

  const arrowA = createArrow3D(origin, origin.clone().add(va), 0x22d3ee);
  tagPart(arrowA, {
    name: 'Vector a',
    formula: '\\vec{a} = (a_x, a_y, a_z)',
    value: `(${fmt(opts.a.x)}, ${fmt(opts.a.y)}, ${fmt(opts.a.z)}) · |a|=${fmt(vec3Mag(opts.a))}`,
    description: 'Primary 3D vector starting from the origin.',
  });
  group.add(arrowA);

  const arrowB = createArrow3D(origin, origin.clone().add(vb), 0x10b981);
  tagPart(arrowB, {
    name: 'Vector b',
    formula: '\\vec{b} = (b_x, b_y, b_z)',
    value: `(${fmt(opts.b.x)}, ${fmt(opts.b.y)}, ${fmt(opts.b.z)}) · |b|=${fmt(vec3Mag(opts.b))}`,
    description: 'Second 3D vector defining a plane together with a.',
  });
  group.add(arrowB);

  const crossMag = vec3Mag(cross);
  if (crossMag > 1e-4) {
    const arrowC = createArrow3D(origin, origin.clone().add(vc), 0xfbbf24);
    tagPart(arrowC, {
      name: 'Cross Product (a × b)',
      formula: '|\\vec{a}\\times\\vec{b}| = |a||b|\\sin\\theta',
      value: `(${fmt(cross.x)}, ${fmt(cross.y)}, ${fmt(cross.z)}) · mag ${fmt(crossMag)}`,
      description: 'Perpendicular to both a and b via the right-hand rule; length equals parallelogram area.',
    });
    group.add(arrowC);

    // Parallelogram spanned by a and b
    const p0 = origin.clone();
    const p1 = origin.clone().add(va);
    const p2 = origin.clone().add(va).add(vb);
    const p3 = origin.clone().add(vb);
    const paraGeo = new THREE.BufferGeometry();
    paraGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z],
        3,
      ),
    );
    paraGeo.setIndex([0, 1, 2, 0, 2, 3]);
    paraGeo.computeVertexNormals();
    const para = new THREE.Mesh(
      paraGeo,
      createShellMaterial(0x38bdf8, Math.min(0.35, opts.style.xray), opts.style.wireframe, []),
    );
    tagPart(para, {
      name: 'Spanning Parallelogram',
      formula: '\\text{Area} = |\\vec{a} \\times \\vec{b}|',
      value: `${fmt(crossMag)} u²`,
      description: 'Geometric area spanned by vectors a and b equals the magnitude of a × b.',
    });
    group.add(para);
  }

  // Orthogonal projection indicator
  if (vec3Mag(opts.b) > 1e-4) {
    const projArrow = createRod(origin, origin.clone().add(vp), 0.032, 0xf43f5e);
    tagPart(projArrow, {
      name: 'Projection of a onto b',
      formula: '\\text{proj}_{\\vec{b}}\\vec{a} = \\frac{\\vec{a}\\cdot\\vec{b}}{|\\vec{b}|^2}\\vec{b}',
      value: `a·b = ${fmt(vec3Dot(opts.a, opts.b))}`,
      description: 'Shadow cast by vector a onto the direction of vector b.',
    });
    group.add(projArrow);

    const drop = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([origin.clone().add(va), origin.clone().add(vp)]),
      new THREE.LineBasicMaterial({ color: 0xf43f5e }),
    );
    group.add(drop);
  }

  return { group, dispose: () => disposeObject3D(group) };
}

/* -------------------------------------------------------------------------- */
/* 3. 3×3 Matrix Volume & Basis Transformation Morph                          */
/* -------------------------------------------------------------------------- */
export interface MatrixOptions {
  readonly matrix: Mat3;
  readonly style: ViewStyle;
}

export function createMatrixScene(opts: MatrixOptions): LabSceneController {
  const group = new THREE.Group();
  const det = det3(opts.matrix);

  // Reference unit cube wireframe [0, 1]^3
  const refGeo = new THREE.BoxGeometry(1, 1, 1);
  refGeo.translate(0.5, 0.5, 0.5);
  const refEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(refGeo),
    new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.6 }),
  );
  refGeo.dispose();
  group.add(refEdges);

  // Transform all 8 unit cube corners
  const corners: Vec3[] = [
    { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 1 }, { x: 1, y: 1, z: 1 }, { x: 0, y: 1, z: 1 },
  ].map((v) => transformVec3(opts.matrix, v));

  const positions: number[] = [];
  corners.forEach((c) => positions.push(c.x, c.y, c.z));

  const indices = [
    0, 2, 1, 0, 3, 2, // back
    4, 5, 6, 4, 6, 7, // front
    0, 1, 5, 0, 5, 4, // bottom
    3, 6, 2, 3, 7, 6, // top
    0, 4, 7, 0, 7, 3, // left
    1, 2, 6, 1, 6, 5, // right
  ];

  const boxGeo = new THREE.BufferGeometry();
  boxGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  boxGeo.setIndex(indices);
  boxGeo.computeVertexNormals();

  const color = Math.abs(det) < 0.05 ? 0xfbbf24 : det > 0 ? 0x818cf8 : 0xf43f5e;
  const mesh = new THREE.Mesh(
    boxGeo,
    createShellMaterial(color, Math.min(0.65, opts.style.xray), opts.style.wireframe, []),
  );
  tagPart(mesh, {
    name: 'Transformed Unit Cube',
    formula: 'V = |\\det(M)|',
    value: `det = ${fmt(det)} (${det < 0 ? 'inverted orientation' : Math.abs(det) < 0.05 ? 'singular / collapsed' : 'positive orientation'})`,
    description: 'Linear transform M maps the 1×1×1 unit cube into this parallelepiped of volume |det(M)|.',
  });
  group.add(mesh);

  // Transformed basis vectors (columns of M)
  const o = new THREE.Vector3(0, 0, 0);
  const c1 = corners[1] as Vec3;
  const c3 = corners[3] as Vec3;
  const c4 = corners[4] as Vec3;
  group.add(
    tagPart(createArrow3D(o, new THREE.Vector3(c1.x, c1.y, c1.z), 0xf43f5e), {
      name: "Basis Column i'", formula: 'M\\hat{i}', value: `(${fmt(c1.x)}, ${fmt(c1.y)}, ${fmt(c1.z)})`,
      description: 'First column of matrix M.',
    }),
    tagPart(createArrow3D(o, new THREE.Vector3(c3.x, c3.y, c3.z), 0x10b981), {
      name: "Basis Column j'", formula: 'M\\hat{j}', value: `(${fmt(c3.x)}, ${fmt(c3.y)}, ${fmt(c3.z)})`,
      description: 'Second column of matrix M.',
    }),
    tagPart(createArrow3D(o, new THREE.Vector3(c4.x, c4.y, c4.z), 0x38bdf8), {
      name: "Basis Column k'", formula: 'M\\hat{k}', value: `(${fmt(c4.x)}, ${fmt(c4.y)}, ${fmt(c4.z)})`,
      description: 'Third column of matrix M.',
    }),
  );

  return { group, dispose: () => disposeObject3D(group) };
}

/* -------------------------------------------------------------------------- */
/* 4. 3D Surface z = f(x,y) & Tangent Plane                                   */
/* -------------------------------------------------------------------------- */
export interface SurfaceOptions {
  readonly surfaceId: SurfaceId;
  readonly px: number;
  readonly py: number;
  readonly style: ViewStyle;
}

export function createSurfaceScene(opts: SurfaceOptions): LabSceneController {
  const group = new THREE.Group();
  const segs = 44;
  const minC = -3;
  const maxC = 3;
  const span = maxC - minC;

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const lift = 1.6; // shift upward cleanly above grid

  for (let iy = 0; iy <= segs; iy += 1) {
    const y = minC + (span * iy) / segs;
    for (let ix = 0; ix <= segs; ix += 1) {
      const x = minC + (span * ix) / segs;
      const z = evalSurface(opts.surfaceId, x, y);
      // Map math (x, y, z) -> Three.js (x, z + lift, y) so vertical height is Three Y!
      positions.push(x, z + lift, y);
      const t = Math.min(1, Math.max(0, (z + 1.5) / 4));
      colors.push(0.15 + 0.75 * t, 0.45 + 0.45 * (1 - Math.abs(t - 0.5)), 0.95 - 0.65 * t);
    }
  }

  for (let iy = 0; iy < segs; iy += 1) {
    for (let ix = 0; ix < segs; ix += 1) {
      const a = iy * (segs + 1) + ix;
      const b = a + 1;
      const c = a + (segs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const surfGeo = new THREE.BufferGeometry();
  surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  surfGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  surfGeo.setIndex(indices);
  surfGeo.computeVertexNormals();

  const surfMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.05,
    transparent: opts.style.xray < 0.99 || opts.style.wireframe,
    opacity: opts.style.xray,
    wireframe: opts.style.wireframe,
    side: THREE.DoubleSide,
  });
  const surfMesh = new THREE.Mesh(surfGeo, surfMat);
  tagPart(surfMesh, {
    name: `3D Surface (${opts.surfaceId})`,
    formula: 'z = f(x, y)',
    value: `f(${fmt(opts.px)}, ${fmt(opts.py)}) = ${fmt(evalSurface(opts.surfaceId, opts.px, opts.py))}`,
    description: 'Height-mapped 3D surface; color encodes elevation z.',
  });
  group.add(surfMesh);

  // Tangent plane & gradient at (px, py)
  const grad = surfaceGradient(opts.surfaceId, opts.px, opts.py);
  const p3 = new THREE.Vector3(opts.px, grad.z + lift, opts.py);

  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.8 }),
  );
  marker.position.copy(p3);
  group.add(marker);

  // Build local tangent plane patch around p3
  const halfPatch = 1.1;
  const corners = [
    [-halfPatch, -halfPatch],
    [halfPatch, -halfPatch],
    [halfPatch, halfPatch],
    [-halfPatch, halfPatch],
  ].map(([dx, dy]) => {
    const dz = grad.fx * (dx as number) + grad.fy * (dy as number);
    return new THREE.Vector3(p3.x + (dx as number), p3.y + dz, p3.z + (dy as number));
  });
  const tpGeo = new THREE.BufferGeometry();
  tpGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(corners.flatMap((v) => [v.x, v.y, v.z]), 3),
  );
  tpGeo.setIndex([0, 2, 1, 0, 3, 2]);
  tpGeo.computeVertexNormals();
  const tpMesh = new THREE.Mesh(
    tpGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  tagPart(tpMesh, {
    name: '3D Tangent Plane',
    formula: 'z - z_0 = f_x(x-x_0) + f_y(y-y_0)',
    value: `∂f/∂x = ${fmt(grad.fx)} · ∂f/∂y = ${fmt(grad.fy)}`,
    description: 'Linear approximation touching the surface smoothly at the probe point.',
  });
  group.add(tpMesh);

  // Normal vector (-fx, 1, -fy) in Three Y-up coords
  const normalVec = new THREE.Vector3(-grad.fx, 1, -grad.fy).normalize().multiplyScalar(1.4);
  const normalArrow = createArrow3D(p3, p3.clone().add(normalVec), 0xfbbf24);
  tagPart(normalArrow, {
    name: 'Surface Normal Vector',
    formula: '\\vec{n} = (-f_x, -f_y, 1)',
    value: `(-${fmt(grad.fx)}, -${fmt(grad.fy)}, 1)`,
    description: 'Perpendicular to the tangent plane at the probe point.',
  });
  group.add(normalArrow);

  return { group, dispose: () => disposeObject3D(group) };
}

/* -------------------------------------------------------------------------- */
/* 5. 360° Solid of Revolution + Disk Method                                  */
/* -------------------------------------------------------------------------- */
export interface RevolutionOptions {
  readonly curveId: RevolutionCurveId;
  readonly sweepDeg: number;
  readonly showDisks: boolean;
  readonly style: ViewStyle;
}

export function createRevolutionScene(opts: RevolutionOptions): LabSceneController {
  const group = new THREE.Group();
  const a = 0.2;
  const b = 4.0;
  const centerY = 2.0;
  const profilePts: THREE.Vector2[] = [];
  const curve3DPts: THREE.Vector3[] = [];
  const samples = 48;

  for (let i = 0; i <= samples; i += 1) {
    const x = a + ((b - a) * i) / samples;
    const r = Math.max(0.02, evalRevolutionCurve(opts.curveId, x));
    // LatheGeometry revolves Vector2(radius, y) around local +Y; we'll rotate -90° on Z to align along +X
    profilePts.push(new THREE.Vector2(r, x - 2.1));
    curve3DPts.push(new THREE.Vector3(x - 2.1, centerY + r, 0));
  }

  const phiLen = (Math.min(360, Math.max(10, opts.sweepDeg)) * Math.PI) / 180;
  const latheGeo = new THREE.LatheGeometry(profilePts, 48, 0, phiLen);
  latheGeo.rotateZ(-Math.PI / 2); // now axis of revolution is +X!
  latheGeo.translate(0, centerY, 0);

  const latheMesh = new THREE.Mesh(
    latheGeo,
    createShellMaterial(0xf43f5e, opts.style.xray, opts.style.wireframe, []),
  );
  tagPart(latheMesh, {
    name: 'Solid of Revolution',
    formula: 'V = \\pi \\int_a^b [f(x)]^2\\,dx',
    value: `Sweep ${opts.sweepDeg}°`,
    description: 'Generated by rotating the curve y = f(x) around the horizontal axis.',
  });
  group.add(latheMesh);

  // Highlighted 2D generator curve on top edge
  const curveLine = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve3DPts), 48, 0.045, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 0.75 }),
  );
  group.add(curveLine);

  // Horizontal axis of revolution rod
  group.add(createRod(new THREE.Vector3(-2.6, centerY, 0), new THREE.Vector3(2.6, centerY, 0), 0.03, 0x38bdf8));

  if (opts.showDisks) {
    const nDisks = 10;
    const dx = (b - a) / nDisks;
    for (let i = 0; i < nDisks; i += 1) {
      const xm = a + (i + 0.5) * dx;
      const r = Math.max(0.05, evalRevolutionCurve(opts.curveId, xm));
      const diskGeo = new THREE.CylinderGeometry(r, r, dx * 0.9, 32);
      diskGeo.rotateZ(-Math.PI / 2);
      const disk = new THREE.Mesh(
        diskGeo,
        createShellMaterial(0x22d3ee, 0.42, false, []),
      );
      disk.position.set(xm - 2.1, centerY, 0);
      tagPart(disk, {
        name: `Integration Disk #${i + 1}`,
        formula: '\\Delta V = \\pi [f(x_i)]^2 \\Delta x',
        value: `r = ${fmt(r)} u · Δx = ${fmt(dx)} u`,
        description: 'Cylindrical disk slice summing to the definite integral volume.',
      });
      group.add(disk);
    }
  }

  return { group, dispose: () => disposeObject3D(group) };
}

/* -------------------------------------------------------------------------- */
/* 6. Pythagoras 3D Liquid Volume Tanks                                       */
/* -------------------------------------------------------------------------- */
export interface Pythagoras3DOptions {
  readonly a: number;
  readonly b: number;
  readonly gammaDeg: number;
  readonly pour: number; // 0..1
  readonly style: ViewStyle;
}

export function createPythagoras3DScene(opts: Pythagoras3DOptions): LabSceneController {
  const group = new THREE.Group();
  const scale = 0.55;
  const a = opts.a * scale;
  const b = opts.b * scale;
  const g = (opts.gammaDeg * Math.PI) / 180;
  const C = new THREE.Vector3(-a * 0.4, 0.05, 0);
  const B = new THREE.Vector3(C.x + a, 0.05, 0);
  const A = new THREE.Vector3(C.x + b * Math.cos(g), 0.05, -b * Math.sin(g));
  const c = C.distanceTo(A) > 0 ? B.distanceTo(A) : a;

  const tankDepth = 0.7;

  const makeSquareTank = (
    p: THREE.Vector3,
    q: THREE.Vector3,
    opp: THREE.Vector3,
    side: number,
    fillFrac: number,
    color: number,
    label: string,
    realSide: number,
  ): void => {
    const dir = new THREE.Vector3().subVectors(q, p).normalize();
    let out = new THREE.Vector3(-dir.z, 0, dir.x);
    const mid = new THREE.Vector3().addVectors(p, q).multiplyScalar(0.5);
    if (new THREE.Vector3().subVectors(opp, mid).dot(out) > 0) out = out.negate();

    const angleY = Math.atan2(out.x, out.z);
    const holder = new THREE.Group();
    holder.position.copy(mid).addScaledVector(out, side / 2);
    holder.rotation.y = angleY;

    const glassGeo = new THREE.BoxGeometry(side, tankDepth, side);
    glassGeo.translate(0, tankDepth / 2, 0);
    const glass = new THREE.Mesh(glassGeo, createShellMaterial(0x94a3b8, 0.2, opts.style.wireframe, []));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glassGeo), new THREE.LineBasicMaterial({ color: 0xcbd5e1 }));
    holder.add(glass, edges);

    if (fillFrac > 0.01) {
      const liqH = Math.max(0.01, tankDepth * fillFrac);
      const liqGeo = new THREE.BoxGeometry(side * 0.94, liqH, side * 0.94);
      liqGeo.translate(0, liqH / 2, 0);
      const liq = new THREE.Mesh(
        liqGeo,
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.2 }),
      );
      holder.add(liq);
    }

    tagPart(holder, {
      name: label,
      formula: 'V = s^2 \\cdot d',
      value: `Area = ${fmt(realSide * realSide)} u²`,
      description: `Glass square tank on side ${fmt(realSide)} u (${Math.round(fillFrac * 100)}% filled).`,
    });
    group.add(holder);
  };

  // Liquid volume transfers from tanks a and b into tank c (capped at 100% if obtuse, underfills if acute)
  const srcFill = 1 - opts.pour;
  const totalReal = opts.a * opts.a + opts.b * opts.b;
  const cReal = Math.sqrt(opts.a * opts.a + opts.b * opts.b - 2 * opts.a * opts.b * Math.cos(g));
  const cFill = Math.min(1.15, (totalReal / Math.max(0.01, cReal * cReal)) * opts.pour);

  makeSquareTank(C, B, A, a, srcFill, 0x38bdf8, 'Square Tank on Leg a', opts.a);
  makeSquareTank(C, A, B, b, srcFill, 0x10b981, 'Square Tank on Leg b', opts.b);
  makeSquareTank(A, B, C, c, cFill, 0xf59e0b, 'Square Tank on Side c', cReal);

  // Center triangle prism
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([C.x, 0.06, C.z, B.x, 0.06, B.z, A.x, 0.06, A.z], 3),
  );
  triGeo.setIndex([0, 1, 2]);
  triGeo.computeVertexNormals();
  group.add(new THREE.Mesh(triGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })));

  return { group, dispose: () => disposeObject3D(group) };
}

/* -------------------------------------------------------------------------- */
/* 7. 3D Trig Wave Helix & Sin/Cos Wall Projections                           */
/* -------------------------------------------------------------------------- */
export interface TrigHelixOptions {
  readonly angleDeg: number;
  readonly turns: number;
  readonly style: ViewStyle;
}

export function createTrigHelixScene(opts: TrigHelixOptions): LabSceneController {
  const group = new THREE.Group();
  const r = 1.4;
  const centerY = 1.8;
  const zStart = -2.4;
  const zLen = 4.8;
  const maxTheta = opts.turns * Math.PI * 2;
  const curTheta = (opts.angleDeg * Math.PI) / 180;

  const helixPts: THREE.Vector3[] = [];
  const sinPts: THREE.Vector3[] = [];
  const cosPts: THREE.Vector3[] = [];
  const steps = 140;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const th = t * maxTheta;
    const z = zStart + t * zLen;
    const x = r * Math.cos(th);
    const y = centerY + r * Math.sin(th);
    helixPts.push(new THREE.Vector3(x, y, z));
    sinPts.push(new THREE.Vector3(-2.6, y, z)); // Side wall projection (sin θ)
    cosPts.push(new THREE.Vector3(x, 0.04, z)); // Floor projection (cos θ)
  }

  const helixTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 140, 0.05, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.7 }),
  );
  tagPart(helixTube, {
    name: '3D Unit Circle Helix',
    formula: '(\\cos\\theta, \\sin\\theta, \\theta)',
    value: `θ = ${opts.angleDeg}°`,
    description: 'Circular motion stretched along the z-axis reveals sine and cosine waves simultaneously.',
  });
  group.add(helixTube);

  const sinTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sinPts), 140, 0.04, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.75 }),
  );
  tagPart(sinTube, {
    name: 'Sine Wave Wall Projection',
    formula: 'y = \\sin\\theta',
    value: `sin(${opts.angleDeg}°) = ${fmt(Math.sin(curTheta))}`,
    description: 'Vertical shadow of the rotating unit-circle point.',
  });
  group.add(sinTube);

  const cosTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cosPts), 140, 0.04, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.75 }),
  );
  tagPart(cosTube, {
    name: 'Cosine Wave Floor Projection',
    formula: 'x = \\cos\\theta',
    value: `cos(${opts.angleDeg}°) = ${fmt(Math.cos(curTheta))}`,
    description: 'Horizontal shadow of the rotating unit-circle point.',
  });
  group.add(cosTube);

  // Unit circle ring at current Z
  const tCur = Math.min(1, curTheta / maxTheta);
  const zCur = zStart + tCur * zLen;
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(r * Math.cos(a), centerY + r * Math.sin(a), zCur));
  }
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0x94a3b8 })));

  // Active point + projection rays
  const p = new THREE.Vector3(r * Math.cos(curTheta), centerY + r * Math.sin(curTheta), zCur);
  const cOrigin = new THREE.Vector3(0, centerY, zCur);
  group.add(
    createRod(cOrigin, p, 0.045, 0xfbbf24),
    createRod(p, new THREE.Vector3(-2.6, p.y, zCur), 0.025, 0xf43f5e),
    createRod(p, new THREE.Vector3(p.x, 0.04, zCur), 0.025, 0x38bdf8),
  );
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfbbf24, emissiveIntensity: 0.9 }),
  );
  dot.position.copy(p);
  group.add(dot);

  return { group, dispose: () => disposeObject3D(group) };
}
