import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraPreset, InspectedPart, LabSceneController, ViewStyle } from './types';
import { createArrow3D, disposeObject3D, getPartInfo } from './threeUtils';

export interface ThreeViewportHandle {
  setCameraPreset(preset: CameraPreset): void;
  captureScreenshot(): string | null;
}

interface ThreeViewportProps {
  readonly buildScene: () => LabSceneController;
  readonly style: ViewStyle;
  readonly onSelectPart: (part: InspectedPart | null) => void;
}

function buildStudioAxes(): THREE.Group {
  const g = new THREE.Group();
  const len = 5.5;
  const o = new THREE.Vector3(0, 0, 0);
  g.add(createArrow3D(o, new THREE.Vector3(len, 0, 0), 0xf43f5e, 0.025, 0.08, 0.22)); // +X
  g.add(createArrow3D(o, new THREE.Vector3(0, len, 0), 0x10b981, 0.025, 0.08, 0.22)); // +Y
  g.add(createArrow3D(o, new THREE.Vector3(0, 0, len), 0x38bdf8, 0.025, 0.08, 0.22)); // +Z
  return g;
}

export const ThreeViewport = forwardRef<ThreeViewportHandle, ThreeViewportProps>(function ThreeViewport(
  { buildScene, style, onSelectPart },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const axesRef = useRef<THREE.Group | null>(null);
  const activeControllerRef = useRef<LabSceneController | null>(null);
  const highlightedRef = useRef<{ mesh: THREE.Mesh; prevColor: number; prevIntensity: number } | null>(null);
  const styleRef = useRef(style);
  styleRef.current = style;
  const onSelectRef = useRef(onSelectPart);
  onSelectRef.current = onSelectPart;

  const clearHighlight = (): void => {
    const prev = highlightedRef.current;
    if (!prev) return;
    const mat = prev.mesh.material as THREE.MeshStandardMaterial;
    if (mat && 'emissive' in mat) {
      mat.emissive.setHex(prev.prevColor);
      mat.emissiveIntensity = prev.prevIntensity;
    }
    highlightedRef.current = null;
  };

  useImperativeHandle(ref, () => ({
    setCameraPreset(preset: CameraPreset) {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;
      ctrl.target.set(0, 1.4, 0);
      switch (preset) {
        case 'front': cam.position.set(0, 2.2, 9.5); break;
        case 'top': cam.position.set(0, 10.5, 0.01); break;
        case 'side': cam.position.set(9.5, 2.2, 0); break;
        case 'iso':
        case 'reset':
          cam.position.set(6.4, 4.8, 7.2);
          break;
      }
      ctrl.update();
    },
    captureScreenshot(): string | null {
      const r = rendererRef.current;
      const s = sceneRef.current;
      const c = cameraRef.current;
      if (!r || !s || !c) return null;
      r.render(s, c);
      return r.domElement.toDataURL('image/png');
    },
  }));

  // Initialize WebGLRenderer, Lights, Grid, Axes, OrbitControls, and Raycaster once
  useEffect(() => {
    const host = containerRef.current;
    if (!host) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    const w = Math.max(host.clientWidth, 320);
    const h = Math.max(host.clientHeight, 240);
    renderer.setSize(w, h);
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);
    camera.position.set(6.4, 4.8, 7.2);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.4, 0);
    controls.minDistance = 2.2;
    controls.maxDistance = 32;
    controls.update();
    controlsRef.current = controls;

    // Studio three-point lighting
    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 1.05));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(7, 11, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-8, 5, -7);
    scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight(0xfde68a, 0.45);
    fillLight.position.set(3, -4, 6);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(16, 16, 0x334155, 0x1e293b);
    grid.position.y = -0.005;
    scene.add(grid);
    gridRef.current = grid;

    const axes = buildStudioAxes();
    scene.add(axes);
    axesRef.current = axes;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const setPointerNdc = (e: PointerEvent): void => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickInspectable = (): THREE.Object3D | null => {
      const ctrl = activeControllerRef.current;
      if (!ctrl) return null;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(ctrl.group.children, true);
      for (const hit of hits) {
        if (getPartInfo(hit.object)) return hit.object;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent): void => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent): void => {
      setPointerNdc(e);
      renderer.domElement.style.cursor = pickInspectable() ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent): void => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      setPointerNdc(e);
      const hitObj = pickInspectable();
      clearHighlight();
      if (!hitObj) {
        onSelectRef.current(null);
        return;
      }
      const info = getPartInfo(hitObj);
      if ((hitObj as THREE.Mesh).isMesh) {
        const mesh = hitObj as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && 'emissive' in mat) {
          highlightedRef.current = {
            mesh,
            prevColor: mat.emissive.getHex(),
            prevIntensity: mat.emissiveIntensity,
          };
          mat.emissive.setHex(0xfbbf24);
          mat.emissiveIntensity = 0.75;
        }
      }
      onSelectRef.current(info);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const rw = Math.max(entry.contentRect.width, 1);
      const rh = Math.max(entry.contentRect.height, 1);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    });
    resizeObserver.observe(host);

    let rafId = 0;
    const animate = (): void => {
      rafId = requestAnimationFrame(animate);
      controls.autoRotate = styleRef.current.autoRotate;
      controls.autoRotateSpeed = 1.4;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      clearHighlight();
      if (activeControllerRef.current) {
        scene.remove(activeControllerRef.current.group);
        activeControllerRef.current.dispose();
        activeControllerRef.current = null;
      }
      disposeObject3D(axes);
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
    };
  }, []);

  // Toggle grid & axes visibility cleanly without recreating renderer
  useEffect(() => {
    if (gridRef.current) gridRef.current.visible = style.showGrid;
    if (axesRef.current) axesRef.current.visible = style.showAxes;
  }, [style.showGrid, style.showAxes]);

  // Swap active 3D math scene whenever buildScene changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return undefined;
    clearHighlight();
    if (activeControllerRef.current) {
      scene.remove(activeControllerRef.current.group);
      activeControllerRef.current.dispose();
    }
    const next = buildScene();
    scene.add(next.group);
    activeControllerRef.current = next;
    return () => {
      clearHighlight();
      scene.remove(next.group);
      next.dispose();
      if (activeControllerRef.current === next) activeControllerRef.current = null;
    };
  }, [buildScene]);

  if (webglFailed) {
    return (
      <div
        data-testid="webgl-fallback"
        className="flex h-full w-full items-center justify-center bg-slate-950 text-center text-slate-300"
      >
        <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900/90 p-6">
          <p className="text-lg font-semibold text-cyan-300">3D WebGL Viewport Ready</p>
          <p className="mt-1 text-sm text-slate-400">
            WebGL is not active in this environment. All live formulas, controls, and geometry calculations remain active.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D Mathematics Viewport"
      className="h-full w-full bg-[radial-gradient(ellipse_at_center,_#111c33_0%,_#070b14_75%)]"
    />
  );
});
