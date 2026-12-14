import * as THREE from 'three';
import type { InspectedPart } from './types';

/** Tag any Object3D (and optionally its mesh) so raycasting in ThreeViewport shows its math card. */
export function tagPart<T extends THREE.Object3D>(obj: T, info: InspectedPart): T {
  obj.userData['partInfo'] = info;
  return obj;
}

export function getPartInfo(obj: THREE.Object3D | null): InspectedPart | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const info = cur.userData['partInfo'] as InspectedPart | undefined;
    if (info) return info;
    cur = cur.parent;
  }
  return null;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

/** Smooth studio material for solid shells, supporting X-ray opacity, wireframe & local clipping. */
export function createShellMaterial(
  color: number,
  xray: number,
  wireframe: boolean,
  clipPlanes: THREE.Plane[],
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.08,
    roughness: 0.25,
    metalness: 0.08,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
    transparent: xray < 0.99 || wireframe,
    opacity: xray,
    wireframe,
    side: THREE.DoubleSide,
    depthWrite: xray > 0.85,
    clippingPlanes: clipPlanes,
    clipShadows: true,
  });
}

/** Glowing studio line-edge overlay for polyhedral crispness. */
export function createEdgeOverlay(
  geometry: THREE.BufferGeometry,
  color: number,
  clipPlanes: THREE.Plane[],
  thresholdAngle = 15,
): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.85,
    clippingPlanes: clipPlanes,
  });
  return new THREE.LineSegments(edges, mat);
}

/** Build a smooth glowing rod between two 3D points (used for internal height, radius, slant, diagonal, vectors). */
export function createRod(
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  color: number,
  emissive = color,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  const safeLen = Math.max(0.001, len);
  const geo = new THREE.CylinderGeometry(radius, radius, safeLen, 16);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  if (len > 1e-6) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  return mesh;
}

/** Build a 3D arrow (rod + cone tip) from origin/start to end. */
export function createArrow3D(
  from: THREE.Vector3,
  to: THREE.Vector3,
  color: number,
  shaftRadius = 0.055,
  headRadius = 0.14,
  headLength = 0.34,
): THREE.Group {
  const group = new THREE.Group();
  const delta = new THREE.Vector3().subVectors(to, from);
  const len = delta.length();
  if (len < 1e-5) return group;

  const dir = delta.clone().normalize();
  const actualHead = Math.min(headLength, len * 0.4);
  const shaftLen = Math.max(0.001, len - actualHead);
  const shaftEnd = from.clone().addScaledVector(dir, shaftLen);

  group.add(createRod(from, shaftEnd, shaftRadius, color));

  const coneGeo = new THREE.ConeGeometry(headRadius, actualHead, 20);
  const coneMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.copy(shaftEnd).addScaledVector(dir, actualHead / 2);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  group.add(cone);
  return group;
}

/** Build a small right-angle square L-marker at `corner` along unit directions `u` and `v`. */
export function createRightAngleMarker(
  corner: THREE.Vector3,
  u: THREE.Vector3,
  v: THREE.Vector3,
  size = 0.28,
  color = 0xfbbf24,
): THREE.Line {
  const p1 = corner.clone().addScaledVector(u, size);
  const p2 = p1.clone().addScaledVector(v, size);
  const p3 = corner.clone().addScaledVector(v, size);
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2, p3]);
  const mat = new THREE.LineBasicMaterial({ color });
  return new THREE.Line(geo, mat);
}
