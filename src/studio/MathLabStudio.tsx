import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeSolidMetrics,
  DEFAULT_SOLID_PARAMS,
  type FormulaMetric,
  type SolidId,
  type SolidParams,
} from '@/core/mathematics/solids3d';
import {
  classifyConic,
  det3,
  revolutionVolume,
  surfaceGradient,
  vec3AngleDeg,
  vec3Cross,
  vec3Dot,
  vec3Mag,
  type Mat3,
} from '@/core/mathematics/math3d';
import { CLASS_LEVELS, type ClassLevel } from '@/curriculum/schema';
import { detectPlatform } from '@/services/platform';
import { ThreeViewport, type ThreeViewportHandle } from './ThreeViewport';
import { LabSidebar } from './LabSidebar';
import { InspectorPanel, type StudioState } from './InspectorPanel';
import { FormulaHud } from './FormulaHud';
import { LAB_CATALOG, type InspectedPart, type LabId, type ViewStyle } from './types';
import { createSolidScene } from './scenes/solidsScene';
import {
  createConicsScene,
  createMatrixScene,
  createPythagoras3DScene,
  createRevolutionScene,
  createSurfaceScene,
  createTrigHelixScene,
  createVectorsScene,
} from './scenes/advancedScenes';

const INITIAL_STATE: StudioState = {
  activeLab: 'cone',
  solidParams: DEFAULT_SOLID_PARAMS,
  unfold: 0,
  unfoldAnimating: false,
  explode: 0,
  sliceEnabled: false,
  style: {
    xray: 0.72,
    wireframe: false,
    showAxes: true,
    showGrid: true,
    showInternal: true,
    autoRotate: false,
  },
  conics: { coneAngleDeg: 30, planeTiltDeg: 28, offset: 1.2 },
  vectors: { a: { x: 2.2, y: 1.4, z: 0.6 }, b: { x: 0.4, y: 0.2, z: 2.2 } },
  matrix: [1.4, 0.5, 0, 0, 1.2, 0, 0, 0, 1.1],
  surface: { surfaceId: 'paraboloid', px: 1.0, py: 0.8 },
  revolution: { curveId: 'sqrt', sweepDeg: 360, showDisks: false },
  pythagoras3d: { a: 3, b: 4, gammaDeg: 90, pour: 0.5 },
  trigHelix: { angleDeg: 135, turns: 2 },
};

const isSolidId = (id: LabId): id is SolidId => id in DEFAULT_SOLID_PARAMS;

export default function MathLabStudio() {
  const [state, setState] = useState<StudioState>(INITIAL_STATE);
  const [classFilter, setClassFilter] = useState<ClassLevel | 'all'>('all');
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [inspectedPart, setInspectedPart] = useState<InspectedPart | null>(null);

  const viewportRef = useRef<ThreeViewportHandle>(null);
  const unfoldDirRef = useRef<1 | -1>(1);
  const platform = detectPlatform();

  // Optional smooth Net Unfold animation (stops automatically at endpoints)
  useEffect(() => {
    if (!state.unfoldAnimating) return undefined;
    unfoldDirRef.current = state.unfold >= 0.98 ? -1 : 1;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let done = false;
      setState((prev) => {
        const next = Math.min(1, Math.max(0, prev.unfold + unfoldDirRef.current * dt * 0.55));
        if (next === 0 || next === 1) done = true;
        return { ...prev, unfold: next, unfoldAnimating: !done };
      });
      if (!done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state.unfoldAnimating, state.unfold]);

  const buildScene = useCallback(() => {
    const id = state.activeLab;
    if (isSolidId(id)) {
      return createSolidScene({
        id,
        params: state.solidParams[id],
        style: state.style,
        unfold: state.unfold,
        explode: state.explode,
        sliceEnabled: state.sliceEnabled,
      });
    }
    switch (id) {
      case 'conics':
        return createConicsScene({ ...state.conics, style: state.style });
      case 'vectors':
        return createVectorsScene({ ...state.vectors, style: state.style });
      case 'matrix':
        return createMatrixScene({ matrix: state.matrix, style: state.style });
      case 'surfaces':
        return createSurfaceScene({ ...state.surface, style: state.style });
      case 'revolution':
        return createRevolutionScene({ ...state.revolution, style: state.style });
      case 'pythagoras3d':
        return createPythagoras3DScene({ ...state.pythagoras3d, style: state.style });
      case 'trig-helix':
        return createTrigHelixScene({ ...state.trigHelix, style: state.style });
    }
  }, [state]);

  const hud = useMemo<{ title: string; badge?: string; metrics: readonly FormulaMetric[] }>(() => {
    const id = state.activeLab;
    if (isSolidId(id)) {
      const m = computeSolidMetrics(id, state.solidParams[id]);
      return {
        title: m.name,
        ...(state.sliceEnabled ? { badge: `Slice: ${m.slice.shapeName}` } : {}),
        metrics: m.formulas,
      };
    }
    switch (id) {
      case 'conics': {
        const c = classifyConic(state.conics.coneAngleDeg, state.conics.planeTiltDeg, state.conics.offset);
        return {
          title: 'Conic Sections',
          badge: c.label,
          metrics: [
            { label: 'Shape', latex: `\\text{${c.kind.toUpperCase()}}`, value: c.eccentricity, unit: 'e' },
            { label: 'Plane Tilt', latex: '\\beta', value: state.conics.planeTiltDeg, unit: '°' },
            { label: 'Cone Angle', latex: '\\alpha', value: state.conics.coneAngleDeg, unit: '°' },
          ],
        };
      }
      case 'vectors': {
        const { a, b } = state.vectors;
        const cross = vec3Cross(a, b);
        const ang = vec3AngleDeg(a, b) ?? 0;
        return {
          title: '3D Vectors',
          metrics: [
            { label: 'Dot Product', latex: '\\vec{a}\\cdot\\vec{b}', value: vec3Dot(a, b), unit: '' },
            { label: 'Cross Area', latex: '|\\vec{a}\\times\\vec{b}|', value: vec3Mag(cross), unit: 'u²' },
            { label: 'Angle θ', latex: '\\theta', value: ang, unit: '°' },
          ],
        };
      }
      case 'matrix': {
        const d = det3(state.matrix);
        return {
          title: '3×3 Matrix Transform',
          badge: d < 0 ? 'Inverted' : Math.abs(d) < 0.05 ? 'Collapsed' : 'Volume Scale',
          metrics: [
            { label: 'Determinant', latex: '\\det(M)', value: d, unit: '' },
            { label: 'New Volume', latex: 'V = |\\det(M)|', value: Math.abs(d), unit: 'u³' },
          ],
        };
      }
      case 'surfaces': {
        const g = surfaceGradient(state.surface.surfaceId, state.surface.px, state.surface.py);
        return {
          title: '3D Surface & Tangent Plane',
          metrics: [
            { label: 'Height z', latex: 'f(x_0, y_0)', value: g.z, unit: '' },
            { label: 'Slope ∂f/∂x', latex: 'f_x', value: g.fx, unit: '' },
            { label: 'Slope ∂f/∂y', latex: 'f_y', value: g.fy, unit: '' },
          ],
        };
      }
      case 'revolution': {
        const vol = revolutionVolume(state.revolution.curveId, 0.2, 4.0, state.revolution.sweepDeg);
        return {
          title: 'Solid of Revolution',
          metrics: [
            { label: 'Revolved Volume', latex: 'V = \\pi\\int [f(x)]^2 dx', value: vol, unit: 'u³' },
            { label: 'Sweep', latex: '\\phi', value: state.revolution.sweepDeg, unit: '°' },
          ],
        };
      }
      case 'pythagoras3d': {
        const { a, b, gammaDeg } = state.pythagoras3d;
        const c2 = a * a + b * b - 2 * a * b * Math.cos((gammaDeg * Math.PI) / 180);
        return {
          title: 'Pythagoras 3D',
          badge: gammaDeg === 90 ? 'Right: a² + b² = c²' : gammaDeg < 90 ? 'Acute: a² + b² > c²' : 'Obtuse: a² + b² < c²',
          metrics: [
            { label: 'a² + b²', latex: 'a^2 + b^2', value: a * a + b * b, unit: 'u²' },
            { label: 'c²', latex: 'c^2', value: c2, unit: 'u²' },
            { label: 'Side c', latex: 'c', value: Math.sqrt(c2), unit: 'u' },
          ],
        };
      }
      case 'trig-helix': {
        const rad = (state.trigHelix.angleDeg * Math.PI) / 180;
        return {
          title: '3D Trig Helix',
          metrics: [
            { label: 'sin θ', latex: '\\sin\\theta', value: Math.sin(rad), unit: '' },
            { label: 'cos θ', latex: '\\cos\\theta', value: Math.cos(rad), unit: '' },
            { label: 'sin²+cos²', latex: '\\sin^2\\theta+\\cos^2\\theta', value: 1, unit: '' },
          ],
        };
      }
    }
  }, [state]);

  const handleSelectLab = (id: LabId): void => {
    setInspectedPart(null);
    setState((prev) => ({ ...prev, activeLab: id, unfold: 0, unfoldAnimating: false, explode: 0 }));
  };

  const handleScreenshot = (): void => {
    const url = viewportRef.current?.captureScreenshot();
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `mathlab-3d-${state.activeLab}.png`;
    link.click();
  };

  const activeMeta = LAB_CATALOG.find((c) => c.id === state.activeLab);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* Top Studio Header Bar */}
      <header className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/95 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLeft((v) => !v)}
            aria-label="Toggle 3D Lab Browser"
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs hover:border-cyan-400"
          >
            {showLeft ? '◧ Labs' : '☰ Labs'}
          </button>
          <span className="text-base font-extrabold tracking-tight text-white">
            MathLab <span className="text-cyan-400">3D</span>
          </span>
          <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            {platform.label}
          </span>
        </div>

        {/* Class Filter Pills */}
        <div className="flex items-center gap-1" role="group" aria-label="Filter by class">
          <button
            type="button"
            onClick={() => setClassFilter('all')}
            className={`rounded-md px-2 py-1 text-xs font-medium ${classFilter === 'all' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}
          >
            All
          </button>
          {CLASS_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setClassFilter(lvl)}
              className={`rounded-md px-2 py-1 text-xs font-medium ${classFilter === lvl ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'}`}
            >
              C{lvl}
            </button>
          ))}
        </div>

        {/* Camera Presets & Studio View Toggles */}
        <div className="flex flex-wrap items-center gap-1">
          {(['iso', 'front', 'top', 'side'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => viewportRef.current?.setCameraPreset(preset)}
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] capitalize hover:border-cyan-400"
            >
              {preset}
            </button>
          ))}

          {(
            [
              ['showInternal', 'Anatomy'],
              ['showAxes', 'Axes'],
              ['showGrid', 'Grid'],
              ['wireframe', 'Wire'],
              ['autoRotate', 'Spin'],
            ] as const
          ).map(([key, label]) => {
            const active = state.style[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setState((p) => ({ ...p, style: { ...p.style, [key]: !active } }))}
                className={`rounded border px-2 py-1 text-[11px] ${
                  active ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleScreenshot}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-cyan-400"
          >
            PNG
          </button>

          <button
            type="button"
            onClick={() => setShowRight((v) => !v)}
            aria-label="Toggle 3D Inspector"
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs hover:border-cyan-400"
          >
            {showRight ? 'Inspect ◨' : 'Inspect'}
          </button>
        </div>
      </header>

      {/* Main 3D Studio Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {showLeft && (
          <LabSidebar activeLab={state.activeLab} classFilter={classFilter} onSelectLab={handleSelectLab} />
        )}

        <main id="main" className="relative min-w-0 flex-1">
          {/* Top-left floating lab title badge inside 3D canvas */}
          {activeMeta && (
            <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-xl border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 backdrop-blur-sm">
              <h1 className="text-sm font-bold text-white">{activeMeta.title}</h1>
              <p className="text-[11px] text-slate-400">Drag to orbit • Scroll to zoom • Click 3D part to inspect</p>
            </div>
          )}

          <ThreeViewport ref={viewportRef} buildScene={buildScene} style={state.style} onSelectPart={setInspectedPart} />

          {/* Bottom-center floating Live Formula HUD */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
            <FormulaHud title={hud.title} metrics={hud.metrics} badge={hud.badge} />
          </div>
        </main>

        {showRight && (
          <InspectorPanel
            state={state}
            inspectedPart={inspectedPart}
            onUpdateSolidParam={(id, patch) =>
              setState((p) => ({
                ...p,
                solidParams: { ...p.solidParams, [id]: { ...p.solidParams[id], ...patch } as SolidParams },
              }))
            }
            onSetUnfold={(unfold) => setState((p) => ({ ...p, unfold, unfoldAnimating: false }))}
            onToggleUnfoldAnim={() => setState((p) => ({ ...p, unfoldAnimating: !p.unfoldAnimating }))}
            onSetExplode={(explode) => setState((p) => ({ ...p, explode }))}
            onSetSliceEnabled={(sliceEnabled) => setState((p) => ({ ...p, sliceEnabled }))}
            onSetStyle={(patch: Partial<ViewStyle>) => setState((p) => ({ ...p, style: { ...p.style, ...patch } }))}
            onUpdateConics={(patch) => setState((p) => ({ ...p, conics: { ...p.conics, ...patch } }))}
            onUpdateVectors={(which, axis, v) =>
              setState((p) => ({
                ...p,
                vectors: { ...p.vectors, [which]: { ...p.vectors[which], [axis]: v } },
              }))
            }
            onSetMatrix={(matrix: Mat3) => setState((p) => ({ ...p, matrix }))}
            onUpdateSurface={(patch) => setState((p) => ({ ...p, surface: { ...p.surface, ...patch } }))}
            onUpdateRevolution={(patch) => setState((p) => ({ ...p, revolution: { ...p.revolution, ...patch } }))}
            onUpdatePythagoras3D={(patch) => setState((p) => ({ ...p, pythagoras3d: { ...p.pythagoras3d, ...patch } }))}
            onUpdateTrigHelix={(patch) => setState((p) => ({ ...p, trigHelix: { ...p.trigHelix, ...patch } }))}
          />
        )}
      </div>
    </div>
  );
}
