import * as THREE from 'three';
import { computeSolidMetrics, type SolidId, type SolidParams } from '@/core/mathematics/solids3d';
import type { LabSceneController, ViewStyle } from '../types';
import {
  createEdgeOverlay,
  createRightAngleMarker,
  createRod,
  createShellMaterial,
  disposeObject3D,
  tagPart,
} from '../threeUtils';

export interface SolidSceneOptions {
  readonly id: SolidId;
  readonly params: SolidParams;
  readonly style: ViewStyle;
  readonly unfold: number; // 0..1
  readonly explode: number; // 0..1
  readonly sliceEnabled: boolean;
}

const fmt = (n: number): string => n.toFixed(2);

function addSliceVisualizer(
  group: THREE.Group,
  solidId: SolidId,
  params: SolidParams,
  sliceY: number,
  maxRadiusOrHalf: number,
  infoText: string,
  areaVal: number,
  perimVal: number,
  shapeName: string,
  extraInfo: { rSlice?: number; wSlice?: number; lSlice?: number },
): void {
  const glassSize = Math.max(4.6, maxRadiusOrHalf * 2.8);
  const planeGeo = new THREE.PlaneGeometry(glassSize, glassSize);
  planeGeo.rotateX(-Math.PI / 2);
  const planeMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.16,
    roughness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(planeGeo, planeMat);
  glass.position.y = sliceY;
  group.add(glass);

  const ringPts = [
    new THREE.Vector3(-glassSize / 2, sliceY, -glassSize / 2),
    new THREE.Vector3(glassSize / 2, sliceY, -glassSize / 2),
    new THREE.Vector3(glassSize / 2, sliceY, glassSize / 2),
    new THREE.Vector3(-glassSize / 2, sliceY, glassSize / 2),
    new THREE.Vector3(-glassSize / 2, sliceY, -glassSize / 2),
  ];
  const border = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(ringPts),
    new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
  );
  group.add(border);

  // Highlighted exact cross-section cap sitting directly on the cut
  let capGeo: THREE.BufferGeometry;
  if (solidId === 'cube' || solidId === 'cuboid' || solidId === 'pyramid' || solidId === 'prism') {
    const w = extraInfo.wSlice ?? params.a;
    const d = extraInfo.lSlice ?? params.b;
    capGeo = new THREE.PlaneGeometry(Math.max(0.02, w), Math.max(0.02, d));
    capGeo.rotateX(-Math.PI / 2);
  } else {
    const r = extraInfo.rSlice ?? params.a;
    capGeo = new THREE.CircleGeometry(Math.max(0.02, r), 64);
    capGeo.rotateX(-Math.PI / 2);
  }

  const capMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = sliceY + 0.004;
  tagPart(cap, {
    name: `Cross-Section (${shapeName})`,
    formula: `A = ${fmt(areaVal)}`,
    value: `Area ${fmt(areaVal)} u² · Perim ${fmt(perimVal)} u`,
    description: infoText,
  });
  group.add(cap);
}

/** Build a hinged face mesh whose bottom edge sits on local y=0, extending +h along local +Y. */
function makeRectFace(
  width: number,
  height: number,
  color: number,
  xray: number,
  wireframe: boolean,
  clipPlanes: THREE.Plane[],
  info: { name: string; formula: string; value: string; description: string },
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height / 2, 0);
  const mat = createShellMaterial(color, xray, wireframe, clipPlanes);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.add(createEdgeOverlay(geo, 0xe0f2fe, clipPlanes));
  return tagPart(mesh, info);
}

function buildBoxSolid(
  group: THREE.Group,
  l: number,
  w: number,
  h: number,
  isCube: boolean,
  opts: SolidSceneOptions,
  clipPlanes: THREE.Plane[],
): void {
  const { xray, wireframe } = opts.style;
  const u = opts.unfold;
  const e = opts.explode * 1.1;
  const unfoldAngle = u * (Math.PI / 2);
  const faceColor = isCube ? 0x6366f1 : 0x8b5cf6;
  const capColor = isCube ? 0x4f46e5 : 0x7c3aed;

  const baseInfo = {
    name: isCube ? 'Square Face' : 'Base / Top Face',
    formula: isCube ? 'A = a^2' : 'A = l \\times w',
    value: `${fmt(l * w)} u²`,
    description: `${isCube ? 'Cube' : 'Cuboid'} horizontal face (${fmt(l)} × ${fmt(w)}).`,
  };

  // Bottom face at y=0
  const bottomGeo = new THREE.PlaneGeometry(l, w);
  bottomGeo.rotateX(-Math.PI / 2);
  const bottom = new THREE.Mesh(bottomGeo, createShellMaterial(capColor, xray, wireframe, clipPlanes));
  bottom.add(createEdgeOverlay(bottomGeo, 0xe0f2fe, clipPlanes));
  bottom.position.y = -e * 0.4;
  tagPart(bottom, baseInfo);
  group.add(bottom);

  // Front (+Z) hinge
  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, 0, w / 2 + e);
  frontPivot.rotation.x = unfoldAngle;
  frontPivot.add(
    makeRectFace(l, h, faceColor, xray, wireframe, clipPlanes, {
      name: 'Front Lateral Face',
      formula: isCube ? 'A = a^2' : 'A = l \\times h',
      value: `${fmt(l * h)} u²`,
      description: 'Hinges outward 90° during net unfolding.',
    }),
  );
  group.add(frontPivot);

  // Back (-Z) hinge + Top face hinged at top of Back face
  const backPivot = new THREE.Group();
  backPivot.position.set(0, 0, -w / 2 - e);
  backPivot.rotation.x = -unfoldAngle;
  backPivot.add(
    makeRectFace(l, h, faceColor, xray, wireframe, clipPlanes, {
      name: 'Back Lateral Face',
      formula: isCube ? 'A = a^2' : 'A = l \\times h',
      value: `${fmt(l * h)} u²`,
      description: 'Hinges backward 90° and carries the top cap in the net.',
    }),
  );

  const topPivot = new THREE.Group();
  topPivot.position.set(0, h + e * 0.6, 0);
  topPivot.rotation.x = -(Math.PI / 2) - unfoldAngle;
  const topFace = makeRectFace(l, w, capColor, xray, wireframe, clipPlanes, baseInfo);
  topFace.rotation.y = Math.PI; // orient inward/outward cleanly
  topPivot.add(topFace);
  backPivot.add(topPivot);
  group.add(backPivot);

  // Left (-X) hinge
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-l / 2 - e, 0, 0);
  leftPivot.rotation.y = Math.PI / 2;
  leftPivot.rotation.order = 'YXZ';
  leftPivot.rotation.x = -unfoldAngle;
  leftPivot.add(
    makeRectFace(w, h, faceColor, xray, wireframe, clipPlanes, {
      name: 'Left Lateral Face',
      formula: isCube ? 'A = a^2' : 'A = w \\times h',
      value: `${fmt(w * h)} u²`,
      description: 'Side face along width w and height h.',
    }),
  );
  group.add(leftPivot);

  // Right (+X) hinge
  const rightPivot = new THREE.Group();
  rightPivot.position.set(l / 2 + e, 0, 0);
  rightPivot.rotation.y = -Math.PI / 2;
  rightPivot.rotation.order = 'YXZ';
  rightPivot.rotation.x = -unfoldAngle;
  rightPivot.add(
    makeRectFace(w, h, faceColor, xray, wireframe, clipPlanes, {
      name: 'Right Lateral Face',
      formula: isCube ? 'A = a^2' : 'A = w \\times h',
      value: `${fmt(w * h)} u²`,
      description: 'Side face along width w and height h.',
    }),
  );
  group.add(rightPivot);

  if (opts.style.showInternal && u < 0.05) {
    const c1 = new THREE.Vector3(-l / 2, 0, -w / 2);
    const c2 = new THREE.Vector3(l / 2, h, w / 2);
    const baseCorner = new THREE.Vector3(l / 2, 0, w / 2);
    const diag = Math.hypot(l, w, h);

    const spaceDiag = createRod(c1, c2, 0.055, 0xf43f5e);
    tagPart(spaceDiag, {
      name: 'Space Diagonal (d)',
      formula: isCube ? 'd = a\\sqrt{3}' : 'd = \\sqrt{l^2+w^2+h^2}',
      value: `${fmt(diag)} u`,
      description: 'Longest straight segment inside the box, joining opposite 3D corners.',
    });
    group.add(spaceDiag);

    const baseDiag = createRod(c1, baseCorner, 0.04, 0x10b981);
    tagPart(baseDiag, {
      name: 'Floor Face Diagonal',
      formula: 'd_b = \\sqrt{l^2+w^2}',
      value: `${fmt(Math.hypot(l, w))} u`,
      description: 'Forms the base leg of the internal Pythagoras right triangle.',
    });
    group.add(baseDiag);

    const heightRod = createRod(baseCorner, c2, 0.045, 0xfbbf24);
    tagPart(heightRod, {
      name: 'Vertical Height (h)',
      formula: 'h',
      value: `${fmt(h)} u`,
      description: 'Perpendicular height forming a right angle with the floor diagonal.',
    });
    group.add(heightRod);
    group.add(
      createRightAngleMarker(
        baseCorner,
        new THREE.Vector3().subVectors(c1, baseCorner).normalize(),
        new THREE.Vector3(0, 1, 0),
        0.28,
      ),
    );
  }
}

/** Parametric unrolling cylinder lateral sheet: t=0 closed cylinder, t=1 flat rectangle laid on floor. */
function buildCylinderLateralGeometry(r: number, h: number, unfold: number): THREE.BufferGeometry {
  const segsU = 48;
  const segsV = 2;
  const positions: number[] = [];
  const indices: number[] = [];
  const W = 2 * Math.PI * r;
  const alpha = 2 * Math.PI * (1 - unfold);
  const tilt = unfold * (Math.PI / 2);
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  for (let iv = 0; iv <= segsV; iv += 1) {
    const v = iv / segsV;
    const ly = v * h;
    for (let iu = 0; iu <= segsU; iu += 1) {
      const u = iu / segsU - 0.5;
      const s = u * W;
      let x: number;
      let zRel: number;
      if (alpha > 1e-4) {
        const R = W / alpha;
        const phi = s / R;
        x = R * Math.sin(phi);
        zRel = R * (1 - Math.cos(phi));
      } else {
        x = s;
        zRel = 0;
      }
      // Pivot around bottom-back (y=0, z=-r) tilting backward to lay flat on floor y=0
      const yRot = ly * cosT + zRel * sinT;
      const zRot = -r - ly * sinT + zRel * cosT;
      positions.push(x, yRot, zRot);
    }
  }

  for (let iv = 0; iv < segsV; iv += 1) {
    for (let iu = 0; iu < segsU; iu += 1) {
      const a = iv * (segsU + 1) + iu;
      const b = a + 1;
      const c = a + (segsU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildCylinderSolid(
  group: THREE.Group,
  r: number,
  h: number,
  opts: SolidSceneOptions,
  clipPlanes: THREE.Plane[],
): void {
  const { xray, wireframe } = opts.style;
  const u = opts.unfold;
  const e = opts.explode * 1.15;

  const latGeo = buildCylinderLateralGeometry(r, h, u);
  const latMesh = new THREE.Mesh(latGeo, createShellMaterial(0x06b6d4, xray, wireframe, clipPlanes));
  tagPart(latMesh, {
    name: 'Curved Surface (CSA)',
    formula: '\\text{CSA} = 2\\pi r h',
    value: `${fmt(2 * Math.PI * r * h)} u²`,
    description: `Unrolls into a ${fmt(2 * Math.PI * r)} × ${fmt(h)} rectangle.`,
  });
  group.add(latMesh);

  // Bottom circle cap hinged at z = +r edge when closed, flips forward along +Z as unfold goes 0->1
  const capGeo = new THREE.CircleGeometry(r, 64);
  capGeo.rotateX(-Math.PI / 2);
  const capInfo = {
    name: 'Circular Cap',
    formula: 'A = \\pi r^2',
    value: `${fmt(Math.PI * r * r)} u²`,
    description: `Circle of radius r = ${fmt(r)} u.`,
  };

  const bottomCap = new THREE.Mesh(capGeo, createShellMaterial(0x0284c7, xray, wireframe, clipPlanes));
  bottomCap.add(createEdgeOverlay(capGeo, 0xe0f2fe, clipPlanes, 10));
  bottomCap.position.set(0, -e, u * r * 2);
  tagPart(bottomCap, capInfo);
  group.add(bottomCap);

  // Top cap: sits at y=h when closed; smoothly translates to rest beside the unrolled sheet at z = -r - h - r
  const topPivot = new THREE.Group();
  const closedPos = new THREE.Vector3(0, h + e, 0);
  const flatPos = new THREE.Vector3(0, 0.01, -r - h - r);
  topPivot.position.lerpVectors(closedPos, flatPos, u);
  const topCap = new THREE.Mesh(capGeo.clone(), createShellMaterial(0x0284c7, xray, wireframe, clipPlanes));
  topCap.add(createEdgeOverlay(capGeo, 0xe0f2fe, clipPlanes, 10));
  tagPart(topCap, capInfo);
  topPivot.add(topCap);
  group.add(topPivot);

  if (opts.style.showInternal && u < 0.05) {
    const o = new THREE.Vector3(0, 0, 0);
    const top = new THREE.Vector3(0, h, 0);
    const rim = new THREE.Vector3(r, 0, 0);
    const hRod = createRod(o, top, 0.05, 0xfbbf24);
    tagPart(hRod, {
      name: 'Axis Height (h)',
      formula: 'h',
      value: `${fmt(h)} u`,
      description: 'Central axis perpendicular to both circular bases.',
    });
    const rRod = createRod(o, rim, 0.05, 0x10b981);
    tagPart(rRod, {
      name: 'Base Radius (r)',
      formula: 'r',
      value: `${fmt(r)} u`,
      description: 'Distance from center axis to circular boundary.',
    });
    group.add(hRod, rRod, createRightAngleMarker(o, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  }
}

/** Exact isometric cone lateral unroll: preserves slant height l and base arc length 2πr! */
function buildConeLateralGeometry(r: number, h: number, unfold: number): THREE.BufferGeometry {
  const l = Math.hypot(r, h);
  const thetaFlat = (2 * Math.PI * r) / l;
  const phiSweep = 2 * Math.PI * (1 - unfold) + thetaFlat * unfold;
  const rEff = (2 * Math.PI * r) / phiSweep;
  const hEff = Math.sqrt(Math.max(0, l * l - rEff * rEff));

  const segsU = 56;
  const segsV = 12;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segsV; iv += 1) {
    const v = iv / segsV; // 0 = base rim, 1 = apex
    const rad = rEff * (1 - v);
    const y = hEff * v;
    for (let iu = 0; iu <= segsU; iu += 1) {
      const u = iu / segsU - 0.5;
      const angle = u * phiSweep;
      const x = rad * Math.sin(angle);
      // Shift Z slightly so the center of the cone stays nicely centered at z=0 when closed,
      // and apex stays inside viewport when unfolded flat
      const z = -rad * Math.cos(angle) + unfold * (rEff - l * 0.5);
      positions.push(x, y, z);
    }
  }

  for (let iv = 0; iv < segsV; iv += 1) {
    for (let iu = 0; iu < segsU; iu += 1) {
      const a = iv * (segsU + 1) + iu;
      const b = a + 1;
      const c = a + (segsU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildConeSolid(
  group: THREE.Group,
  r: number,
  h: number,
  opts: SolidSceneOptions,
  clipPlanes: THREE.Plane[],
): void {
  const { xray, wireframe } = opts.style;
  const u = opts.unfold;
  const e = opts.explode * 1.1;
  const l = Math.hypot(r, h);

  const latGeo = buildConeLateralGeometry(r, h, u);
  const latMesh = new THREE.Mesh(latGeo, createShellMaterial(0x0ea5e9, xray, wireframe, clipPlanes));
  latMesh.position.y = e * 0.45;
  tagPart(latMesh, {
    name: 'Conical Lateral Surface',
    formula: '\\text{CSA} = \\pi r l',
    value: `${fmt(Math.PI * r * l)} u²`,
    description: `Unfolds into a circular sector of radius l = ${fmt(l)} u and arc ${fmt(2 * Math.PI * r)} u.`,
  });
  group.add(latMesh);

  const baseGeo = new THREE.CircleGeometry(r, 64);
  baseGeo.rotateX(-Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, createShellMaterial(0x0369a1, xray, wireframe, clipPlanes));
  baseMesh.add(createEdgeOverlay(baseGeo, 0xe0f2fe, clipPlanes, 10));
  baseMesh.position.set(0, -e * 0.7, -u * (l * 0.5 + r * 1.1));
  tagPart(baseMesh, {
    name: 'Circular Base',
    formula: 'A_b = \\pi r^2',
    value: `${fmt(Math.PI * r * r)} u²`,
    description: `Base circle of radius r = ${fmt(r)} u.`,
  });
  group.add(baseMesh);

  if (opts.style.showInternal && u < 0.05) {
    const o = new THREE.Vector3(0, 0, 0);
    const apex = new THREE.Vector3(0, h, 0);
    const rim = new THREE.Vector3(r, 0, 0);

    const hRod = createRod(o, apex, 0.05, 0xfbbf24);
    tagPart(hRod, { name: 'Perpendicular Height (h)', formula: 'h', value: `${fmt(h)} u`, description: 'Vertical height from base center to apex.' });
    const rRod = createRod(o, rim, 0.05, 0x10b981);
    tagPart(rRod, { name: 'Base Radius (r)', formula: 'r', value: `${fmt(r)} u`, description: 'Radius of the circular base.' });
    const lRod = createRod(rim, apex, 0.055, 0xf43f5e);
    tagPart(lRod, { name: 'Slant Height (l)', formula: 'l = \\sqrt{r^2 + h^2}', value: `${fmt(l)} u`, description: 'Hypotenuse of the internal right triangle formed by r and h.' });

    group.add(hRod, rRod, lRod, createRightAngleMarker(o, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  }
}

function buildSphereSolid(
  group: THREE.Group,
  r: number,
  isHemi: boolean,
  opts: SolidSceneOptions,
  clipPlanes: THREE.Plane[],
): void {
  const { xray, wireframe } = opts.style;
  const e = opts.explode * 0.7;
  const cy = isHemi ? 0 : r;

  const geo = isHemi
    ? new THREE.SphereGeometry(r, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2)
    : new THREE.SphereGeometry(r, 48, 32);
  const mesh = new THREE.Mesh(geo, createShellMaterial(isHemi ? 0x14b8a6 : 0x10b981, xray, wireframe, clipPlanes));
  mesh.position.y = cy + (isHemi ? e * 0.5 : 0);
  tagPart(mesh, {
    name: isHemi ? 'Curved Hemisphere Dome' : 'Spherical Surface',
    formula: isHemi ? '\\text{CSA} = 2\\pi r^2' : 'A = 4\\pi r^2',
    value: `${fmt((isHemi ? 2 : 4) * Math.PI * r * r)} u²`,
    description: `All surface points lie at fixed distance r = ${fmt(r)} u from the center.`,
  });
  group.add(mesh);

  if (isHemi) {
    const baseGeo = new THREE.CircleGeometry(r, 64);
    baseGeo.rotateX(-Math.PI / 2);
    const base = new THREE.Mesh(baseGeo, createShellMaterial(0x0f766e, xray, wireframe, clipPlanes));
    base.add(createEdgeOverlay(baseGeo, 0xccfbf1, clipPlanes, 10));
    base.position.y = -e * 0.6;
    tagPart(base, {
      name: 'Hemisphere Flat Base',
      formula: 'A_b = \\pi r^2',
      value: `${fmt(Math.PI * r * r)} u²`,
      description: 'Adds πr² to CSA (2πr²) to make TSA = 3πr².',
    });
    group.add(base);
  }

  // Great circle ring
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(r * Math.cos(a), cy, r * Math.sin(a)));
  }
  const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0x99f6e4 }));
  group.add(ring);

  if (opts.style.showInternal) {
    const center = new THREE.Vector3(0, cy, 0);
    const right = new THREE.Vector3(r, cy, 0);
    const pole = new THREE.Vector3(0, cy + r, 0);
    const rRod = createRod(center, right, 0.05, 0xfbbf24);
    tagPart(rRod, { name: 'Radius (r)', formula: 'r', value: `${fmt(r)} u`, description: 'Constant distance from center to surface.' });
    const vRod = createRod(center, pole, 0.04, 0x38bdf8);
    tagPart(vRod, { name: 'Polar Radius', formula: 'r', value: `${fmt(r)} u`, description: 'Vertical radius to the top pole.' });
    group.add(rRod, vRod);
  }
}

function buildFrustumSolid(
  group: THREE.Group,
  R: number,
  h: number,
  r: number,
  opts: SolidSceneOptions,
  clipPlanes: THREE.Plane[],
): void {
  const { xray, wireframe } = opts.style;
  const e = opts.explode * 0.9;
  const slant = Math.hypot(h, R - r);

  const latGeo = new THREE.CylinderGeometry(r, R, h, 56, 1, true);
  latGeo.translate(0, h / 2, 0);
  const lat = new THREE.Mesh(latGeo, createShellMaterial(0xf59e0b, xray, wireframe, clipPlanes));
  tagPart(lat, {
    name: 'Frustum Curved Surface',
    formula: '\\text{CSA} = \\pi(R + r)l',
    value: `${fmt(Math.PI * (R + r) * slant)} u²`,
    description: 'Surface formed by cutting the top of a cone parallel to its base.',
  });
  group.add(lat);

  const botGeo = new THREE.CircleGeometry(R, 64);
  botGeo.rotateX(-Math.PI / 2);
  const bot = new THREE.Mesh(botGeo, createShellMaterial(0xd97706, xray, wireframe, clipPlanes));
  bot.add(createEdgeOverlay(botGeo, 0xfef3c7, clipPlanes, 10));
  bot.position.y = -e * 0.7;
  tagPart(bot, { name: 'Lower Base (R)', formula: '\\pi R^2', value: `${fmt(Math.PI * R * R)} u²`, description: `Radius R = ${fmt(R)} u.` });
  group.add(bot);

  const topGeo = new THREE.CircleGeometry(r, 64);
  topGeo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeo, createShellMaterial(0xd97706, xray, wireframe, clipPlanes));
  top.add(createEdgeOverlay(topGeo, 0xfef3c7, clipPlanes, 10));
  top.position.y = h + e * 0.7;
  tagPart(top, { name: 'Upper Cap (r)', formula: '\\pi r^2', value: `${fmt(Math.PI * r * r)} u²`, description: `Radius r = ${fmt(r)} u.` });
  group.add(top);

  if (opts.style.showInternal) {
    const o = new THREE.Vector3(0, 0, 0);
    const oTop = new THREE.Vector3(0, h, 0);
    const pBot = new THREE.Vector3(R, 0, 0);
    const pTop = new THREE.Vector3(r, h, 0);

    group.add(
      tagPart(createRod(o, oTop, 0.05, 0xfbbf24), { name: 'Height (h)', formula: 'h', value: `${fmt(h)} u`, description: 'Perpendicular distance between the two circular faces.' }),
      tagPart(createRod(o, pBot, 0.045, 0x10b981), { name: 'Bottom Radius (R)', formula: 'R', value: `${fmt(R)} u`, description: 'Larger base radius.' }),
      tagPart(createRod(oTop, pTop, 0.045, 0x38bdf8), { name: 'Top Radius (r)', formula: 'r', value: `${fmt(r)} u`, description: 'Smaller top radius.' }),
      tagPart(createRod(pBot, pTop, 0.055, 0xf43f5e), { name: 'Slant Height (l)', formula: 'l = \\sqrt{h^2+(R-r)^2}', value: `${fmt(slant)} u`, description: 'Slanted edge between bottom and top rims.' }),
    );
  }
}

function buildPyramidSolid(
  group: THREE.Group,
  b: number,
  h: number,
  opts: SolidSceneOptions,
  clipPlanes: THREE.Plane[],
): void {
  const { xray, wireframe } = opts.style;
  const u = opts.unfold;
  const e = opts.explode * 0.9;
  const half = b / 2;
  const slant = Math.hypot(h, half);
  const closedSlope = Math.atan2(h, half); // angle above horizontal floor
  const tiltDown = closedSlope + (Math.PI - closedSlope) * u; // closedSlope -> PI (flat outside!)

  const baseGeo = new THREE.PlaneGeometry(b, b);
  baseGeo.rotateX(-Math.PI / 2);
  const base = new THREE.Mesh(baseGeo, createShellMaterial(0xe11d48, xray, wireframe, clipPlanes));
  base.add(createEdgeOverlay(baseGeo, 0xffe4e6, clipPlanes));
  base.position.y = -e * 0.4;
  tagPart(base, { name: 'Square Base', formula: 'A_b = b^2', value: `${fmt(b * b)} u²`, description: `Square base of side b = ${fmt(b)} u.` });
  group.add(base);

  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.Float32BufferAttribute([-half, 0, 0, half, 0, 0, 0, slant, 0], 3));
  triGeo.setIndex([0, 1, 2]);
  triGeo.computeVertexNormals();

  const dirs = [
    { pos: [0, 0, half + e] as const, rotY: 0 },
    { pos: [half + e, 0, 0] as const, rotY: Math.PI / 2 },
    { pos: [0, 0, -half - e] as const, rotY: Math.PI },
    { pos: [-half - e, 0, 0] as const, rotY: -Math.PI / 2 },
  ];

  dirs.forEach((d, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(d.pos[0], d.pos[1], d.pos[2]);
    pivot.rotation.y = d.rotY;
    pivot.rotation.order = 'YXZ';
    pivot.rotation.x = -(Math.PI / 2 - closedSlope) + u * (Math.PI - closedSlope);
    // Let's keep angle exact: at u=0, local +Y leans INWARD (-Z) toward apex at (0,h,0).
    // Local +Y rotated around X by -angle leans toward -Z if angle > 0:
    // (0, slant, 0) rotated around X by alpha -> (0, slant*cos(alpha), slant*sin(alpha)).
    // We want z_local = -half at u=0 => sin(alpha) = -half/slant => alpha = -(PI/2 - closedSlope).
    // At u=1 (flat outward on +Z): z_local = +slant, y_local = 0 => alpha = +PI/2!
    const alphaClosed = -(Math.PI / 2 - closedSlope);
    pivot.rotation.x = alphaClosed + u * (Math.PI / 2 - alphaClosed);
    void tiltDown;

    const face = new THREE.Mesh(triGeo.clone(), createShellMaterial(0xf43f5e, xray, wireframe, clipPlanes));
    face.add(createEdgeOverlay(triGeo, 0xffe4e6, clipPlanes));
    tagPart(face, {
      name: `Triangular Face #${idx + 1}`,
      formula: 'A_{\\triangle} = \\tfrac{1}{2} b s',
      value: `${fmt(0.5 * b * slant)} u²`,
      description: `Isosceles triangle with base ${fmt(b)} u and slant height ${fmt(slant)} u.`,
    });
    pivot.add(face);
    group.add(pivot);
  });

  if (opts.style.showInternal && u < 0.05) {
    const o = new THREE.Vector3(0, 0, 0);
    const apex = new THREE.Vector3(0, h, 0);
    const edgeMid = new THREE.Vector3(0, 0, half);
    group.add(
      tagPart(createRod(o, apex, 0.05, 0xfbbf24), { name: 'Pyramid Height (h)', formula: 'h', value: `${fmt(h)} u`, description: 'Perpendicular height from center of square base to apex.' }),
      tagPart(createRod(o, edgeMid, 0.045, 0x10b981), { name: 'Half Base (b/2)', formula: 'b/2', value: `${fmt(half)} u`, description: 'Apothem of the square base.' }),
      tagPart(createRod(edgeMid, apex, 0.055, 0x38bdf8), { name: 'Slant Height (s)', formula: 's = \\sqrt{h^2 + (b/2)^2}', value: `${fmt(slant)} u`, description: 'Height of each triangular lateral face.' }),
      createRightAngleMarker(o, new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)),
    );
  }
}

function buildPrismSolid(
  group: THREE.Group,
  b: number,
  ht: number,
  L: number,
  opts: SolidSceneOptions,
  clipPlanes: THREE.Plane[],
): void {
  const { xray, wireframe } = opts.style;
  const u = opts.unfold;
  const e = opts.explode * 0.9;
  const halfB = b / 2;
  const halfL = L / 2;
  const leg = Math.hypot(halfB, ht);
  const slopeAngle = Math.atan2(ht, halfB); // angle of slant face from horizontal inward

  // Bottom rectangular face at y=0 (width b along X, length L along Z)
  const botGeo = new THREE.PlaneGeometry(b, L);
  botGeo.rotateX(-Math.PI / 2);
  const bot = new THREE.Mesh(botGeo, createShellMaterial(0xdb2777, xray, wireframe, clipPlanes));
  bot.add(createEdgeOverlay(botGeo, 0xfce7f3, clipPlanes));
  bot.position.y = -e * 0.4;
  tagPart(bot, { name: 'Bottom Rectangular Face', formula: 'b \\times L', value: `${fmt(b * L)} u²`, description: `Rectangle ${fmt(b)} × ${fmt(L)} u.` });
  group.add(bot);

  // Left & Right rectangular slant faces hinged along X = -b/2 and +b/2
  const makeSideRect = (): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(leg, L);
    g.rotateX(-Math.PI / 2);
    g.translate(leg / 2, 0, 0); // extends along +X from hinge x=0
    return g;
  };

  // Right hinge at x = +b/2: closed rotates UP & IN (+Z rotation = PI - slopeAngle), flat outward = 0
  const rightPivot = new THREE.Group();
  rightPivot.position.set(halfB + e, 0, 0);
  rightPivot.rotation.z = (Math.PI - slopeAngle) * (1 - u);
  const rGeo = makeSideRect();
  const rMesh = new THREE.Mesh(rGeo, createShellMaterial(0xec4899, xray, wireframe, clipPlanes));
  rMesh.add(createEdgeOverlay(rGeo, 0xfce7f3, clipPlanes));
  tagPart(rMesh, { name: 'Slant Lateral Face', formula: '\\text{leg} \\times L', value: `${fmt(leg * L)} u²`, description: `Slanted side rectangle ${fmt(leg)} × ${fmt(L)} u.` });
  rightPivot.add(rMesh);
  group.add(rightPivot);

  // Left hinge at x = -b/2: mirrored
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-halfB - e, 0, 0);
  leftPivot.rotation.y = Math.PI;
  leftPivot.rotation.order = 'YXZ';
  leftPivot.rotation.z = (Math.PI - slopeAngle) * (1 - u);
  const lGeo = makeSideRect();
  const lMesh = new THREE.Mesh(lGeo, createShellMaterial(0xec4899, xray, wireframe, clipPlanes));
  lMesh.add(createEdgeOverlay(lGeo, 0xfce7f3, clipPlanes));
  tagPart(lMesh, { name: 'Slant Lateral Face', formula: '\\text{leg} \\times L', value: `${fmt(leg * L)} u²`, description: `Slanted side rectangle ${fmt(leg)} × ${fmt(L)} u.` });
  leftPivot.add(lMesh);
  group.add(leftPivot);

  // Front (+Z) & Back (-Z) triangular end caps hinged at z = ±L/2
  const capTri = new THREE.BufferGeometry();
  capTri.setAttribute('position', new THREE.Float32BufferAttribute([-halfB, 0, 0, halfB, 0, 0, 0, ht, 0], 3));
  capTri.setIndex([0, 1, 2]);
  capTri.computeVertexNormals();

  [1, -1].forEach((sign) => {
    const capPivot = new THREE.Group();
    capPivot.position.set(0, 0, sign * (halfL + e));
    capPivot.rotation.x = sign * u * (Math.PI / 2);
    const capMesh = new THREE.Mesh(capTri.clone(), createShellMaterial(0xbe185d, xray, wireframe, clipPlanes));
    capMesh.add(createEdgeOverlay(capTri, 0xfce7f3, clipPlanes));
    tagPart(capMesh, {
      name: 'Triangular End Cap',
      formula: 'A_{\\triangle} = \\tfrac{1}{2} b h_t',
      value: `${fmt(0.5 * b * ht)} u²`,
      description: 'Isosceles triangular cross-section along prism length.',
    });
    capPivot.add(capMesh);
    group.add(capPivot);
  });

  if (opts.style.showInternal && u < 0.05) {
    const baseMid = new THREE.Vector3(0, 0, 0);
    const ridgeMid = new THREE.Vector3(0, ht, 0);
    group.add(
      tagPart(createRod(baseMid, ridgeMid, 0.045, 0xfbbf24), { name: 'Triangle Height (ht)', formula: 'h_t', value: `${fmt(ht)} u`, description: 'Altitude of the triangular cross-section.' }),
      tagPart(createRod(new THREE.Vector3(0, 0, -halfL), new THREE.Vector3(0, 0, halfL), 0.04, 0x38bdf8), { name: 'Prism Length (L)', formula: 'L', value: `${fmt(L)} u`, description: 'Extrusion length between the two triangular bases.' }),
    );
  }
}

export function createSolidScene(opts: SolidSceneOptions): LabSceneController {
  const group = new THREE.Group();
  const metrics = computeSolidMetrics(opts.id, opts.params);

  // Height of the solid for slicing
  const { a, b, c, sliceRatio } = opts.params;
  let minY = 0;
  let maxY = b;
  let maxExtent = a;
  if (opts.id === 'cube') { maxY = a; maxExtent = a; }
  else if (opts.id === 'cuboid') { maxY = c; maxExtent = Math.max(a, b); }
  else if (opts.id === 'sphere') { minY = 0; maxY = 2 * a; maxExtent = a; }
  else if (opts.id === 'hemisphere') { maxY = a; maxExtent = a; }
  else if (opts.id === 'prism') { maxY = b; maxExtent = Math.max(a, c); }
  else if (opts.id === 'frustum') { maxY = b; maxExtent = Math.max(a, c); }

  const sliceY = minY + (maxY - minY) * Math.min(0.99, Math.max(0.01, sliceRatio));
  const sliceActive = opts.sliceEnabled && opts.unfold < 0.05;
  const clipPlanes = sliceActive ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), sliceY)] : [];

  switch (opts.id) {
    case 'cube': buildBoxSolid(group, a, a, a, true, opts, clipPlanes); break;
    case 'cuboid': buildBoxSolid(group, a, b, c, false, opts, clipPlanes); break;
    case 'cylinder': buildCylinderSolid(group, a, b, opts, clipPlanes); break;
    case 'cone': buildConeSolid(group, a, b, opts, clipPlanes); break;
    case 'sphere': buildSphereSolid(group, a, false, opts, clipPlanes); break;
    case 'hemisphere': buildSphereSolid(group, a, true, opts, clipPlanes); break;
    case 'frustum': buildFrustumSolid(group, a, b, c, opts, clipPlanes); break;
    case 'pyramid': buildPyramidSolid(group, a, b, opts, clipPlanes); break;
    case 'prism': buildPrismSolid(group, a, b, c, opts, clipPlanes); break;
  }

  if (sliceActive) {
    const t = Math.min(1, Math.max(0, sliceRatio));
    const extra: { rSlice?: number; wSlice?: number; lSlice?: number } = {};
    if (opts.id === 'cone') extra.rSlice = a * (1 - t);
    else if (opts.id === 'cylinder') extra.rSlice = a;
    else if (opts.id === 'sphere') {
      const y = (t * 2 - 1) * a;
      extra.rSlice = Math.sqrt(Math.max(0, a * a - y * y));
    } else if (opts.id === 'hemisphere') {
      const y = t * a;
      extra.rSlice = Math.sqrt(Math.max(0, a * a - y * y));
    } else if (opts.id === 'frustum') {
      extra.rSlice = a + (c - a) * t;
    } else if (opts.id === 'cube') {
      extra.wSlice = a;
      extra.lSlice = a;
    } else if (opts.id === 'cuboid') {
      extra.wSlice = a;
      extra.lSlice = b;
    } else if (opts.id === 'pyramid') {
      extra.wSlice = a * (1 - t);
      extra.lSlice = a * (1 - t);
    } else if (opts.id === 'prism') {
      extra.wSlice = a * (1 - t);
      extra.lSlice = c;
    }

    addSliceVisualizer(
      group,
      opts.id,
      opts.params,
      sliceY,
      maxExtent,
      `Horizontal cross-section at y = ${fmt(sliceY)} u (${metrics.slice.dimensionNote}).`,
      metrics.slice.area,
      metrics.slice.perimeter,
      metrics.slice.shapeName,
      extra,
    );
  }

  return {
    group,
    dispose: () => disposeObject3D(group),
  };
}
