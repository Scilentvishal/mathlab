import { Tex } from '@/components/Math';
import { computeSolidMetrics, type SolidId, type SolidParams } from '@/core/mathematics/solids3d';
import type { Mat3, RevolutionCurveId, SurfaceId, Vec3 } from '@/core/mathematics/math3d';
import { StudioSlider } from './StudioSlider';
import type { InspectedPart, LabId, ViewStyle } from './types';

export interface StudioState {
  readonly activeLab: LabId;
  readonly solidParams: Record<SolidId, SolidParams>;
  readonly unfold: number;
  readonly unfoldAnimating: boolean;
  readonly explode: number;
  readonly sliceEnabled: boolean;
  readonly style: ViewStyle;
  readonly conics: { coneAngleDeg: number; planeTiltDeg: number; offset: number };
  readonly vectors: { a: Vec3; b: Vec3 };
  readonly matrix: Mat3;
  readonly surface: { surfaceId: SurfaceId; px: number; py: number };
  readonly revolution: { curveId: RevolutionCurveId; sweepDeg: number; showDisks: boolean };
  readonly pythagoras3d: { a: number; b: number; gammaDeg: number; pour: number };
  readonly trigHelix: { angleDeg: number; turns: number };
}

interface InspectorPanelProps {
  readonly state: StudioState;
  readonly inspectedPart: InspectedPart | null;
  readonly onUpdateSolidParam: (id: SolidId, patch: Partial<SolidParams>) => void;
  readonly onSetUnfold: (v: number) => void;
  readonly onToggleUnfoldAnim: () => void;
  readonly onSetExplode: (v: number) => void;
  readonly onSetSliceEnabled: (v: boolean) => void;
  readonly onSetStyle: (patch: Partial<ViewStyle>) => void;
  readonly onUpdateConics: (patch: Partial<StudioState['conics']>) => void;
  readonly onUpdateVectors: (which: 'a' | 'b', axis: 'x' | 'y' | 'z', v: number) => void;
  readonly onSetMatrix: (m: Mat3) => void;
  readonly onUpdateSurface: (patch: Partial<StudioState['surface']>) => void;
  readonly onUpdateRevolution: (patch: Partial<StudioState['revolution']>) => void;
  readonly onUpdatePythagoras3D: (patch: Partial<StudioState['pythagoras3d']>) => void;
  readonly onUpdateTrigHelix: (patch: Partial<StudioState['trigHelix']>) => void;
}

const SOLID_SLIDER_LABELS: Record<SolidId, { a: string; b?: string; c?: string }> = {
  cube: { a: 'Side a' },
  cuboid: { a: 'Length l', b: 'Width w', c: 'Height h' },
  cylinder: { a: 'Radius r', b: 'Height h' },
  cone: { a: 'Radius r', b: 'Height h' },
  sphere: { a: 'Radius r' },
  hemisphere: { a: 'Radius r' },
  frustum: { a: 'Bottom Radius R', b: 'Height h', c: 'Top Radius r' },
  pyramid: { a: 'Base Side b', b: 'Height h' },
  prism: { a: 'Base b', b: 'Tri Height ht', c: 'Length L' },
};

const MATRIX_PRESETS: readonly { label: string; m: Mat3 }[] = [
  { label: 'Identity', m: [1, 0, 0, 0, 1, 0, 0, 0, 1] },
  { label: 'Scale 2×', m: [2, 0, 0, 0, 1.5, 0, 0, 0, 1.2] },
  { label: 'Shear', m: [1, 0.8, 0, 0, 1, 0, 0, 0, 1] },
  { label: 'Rotate 45°', m: [0.71, 0, 0.71, 0, 1, 0, -0.71, 0, 0.71] },
  { label: 'Flat (det=0)', m: [1, 0, 0, 0, 0, 0, 0, 0, 1] },
  { label: 'Mirror (det<0)', m: [-1, 0, 0, 0, 1, 0, 0, 0, 1] },
];

const isSolid = (id: LabId): id is SolidId => id in SOLID_SLIDER_LABELS;

export function InspectorPanel(props: InspectorPanelProps) {
  const { state, inspectedPart } = props;
  const solidId = isSolid(state.activeLab) ? state.activeLab : null;
  const solidP = solidId ? state.solidParams[solidId] : null;
  const solidMetrics = solidId && solidP ? computeSolidMetrics(solidId, solidP) : null;
  const labels = solidId ? SOLID_SLIDER_LABELS[solidId] : null;

  return (
    <aside
      aria-label="3D Inspector Controls"
      className="flex h-full w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-slate-800/90 bg-slate-950/90 p-3.5 backdrop-blur-md"
    >
      {/* 1. Lab-Specific Dimensions & Controls */}
      <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
        <h2 className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">Parameters</h2>

        {solidId && solidP && labels && (
          <>
            <StudioSlider
              label={labels.a}
              value={solidP.a}
              min={solidId === 'frustum' ? Math.max(1.2, solidP.c + 0.3) : 0.8}
              max={5}
              step={0.1}
              unit=" u"
              onChange={(v) => props.onUpdateSolidParam(solidId, { a: v })}
            />
            {labels.b && (
              <StudioSlider
                label={labels.b}
                value={solidP.b}
                min={0.8}
                max={6}
                step={0.1}
                unit=" u"
                onChange={(v) => props.onUpdateSolidParam(solidId, { b: v })}
              />
            )}
            {labels.c && (
              <StudioSlider
                label={labels.c}
                value={solidP.c}
                min={0.5}
                max={solidId === 'frustum' ? Math.max(0.6, solidP.a - 0.3) : 6}
                step={0.1}
                unit=" u"
                onChange={(v) => props.onUpdateSolidParam(solidId, { c: v })}
              />
            )}
          </>
        )}

        {state.activeLab === 'conics' && (
          <>
            <StudioSlider
              label="Plane Tilt β"
              value={state.conics.planeTiltDeg}
              min={0}
              max={90}
              step={1}
              unit="°"
              onChange={(v) => props.onUpdateConics({ planeTiltDeg: v })}
            />
            <StudioSlider
              label="Plane Height"
              value={state.conics.offset}
              min={-2}
              max={2}
              step={0.05}
              onChange={(v) => props.onUpdateConics({ offset: v })}
            />
            <StudioSlider
              label="Cone Angle α"
              value={state.conics.coneAngleDeg}
              min={20}
              max={45}
              step={1}
              unit="°"
              onChange={(v) => props.onUpdateConics({ coneAngleDeg: v })}
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                { label: 'Circle', tilt: 0, off: 1.2 },
                { label: 'Ellipse', tilt: 32, off: 1.2 },
                { label: 'Parabola', tilt: 90 - state.conics.coneAngleDeg, off: 1.0 },
                { label: 'Hyperbola', tilt: 82, off: 0.7 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => props.onUpdateConics({ planeTiltDeg: p.tilt, offset: p.off })}
                  className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </>
        )}

        {state.activeLab === 'vectors' && (
          <div className="space-y-3">
            <p className="text-[11px] font-semibold text-cyan-300">Vector a (Cyan)</p>
            {(['x', 'y', 'z'] as const).map((ax) => (
              <StudioSlider
                key={`a-${ax}`}
                label={`a.${ax}`}
                value={state.vectors.a[ax]}
                min={-3}
                max={3}
                step={0.2}
                onChange={(v) => props.onUpdateVectors('a', ax, v)}
              />
            ))}
            <p className="text-[11px] font-semibold text-emerald-300">Vector b (Green)</p>
            {(['x', 'y', 'z'] as const).map((ax) => (
              <StudioSlider
                key={`b-${ax}`}
                label={`b.${ax}`}
                value={state.vectors.b[ax]}
                min={-3}
                max={3}
                step={0.2}
                onChange={(v) => props.onUpdateVectors('b', ax, v)}
              />
            ))}
          </div>
        )}

        {state.activeLab === 'matrix' && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {MATRIX_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => props.onSetMatrix(p.m)}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] hover:border-cyan-400"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <StudioSlider
              label="Scale X (m₀₀)"
              value={state.matrix[0]}
              min={-2}
              max={2.5}
              step={0.1}
              onChange={(v) => {
                const next = [...state.matrix] as [number, number, number, number, number, number, number, number, number];
                next[0] = v;
                props.onSetMatrix(next);
              }}
            />
            <StudioSlider
              label="Shear XY (m₀₁)"
              value={state.matrix[1]}
              min={-1.5}
              max={1.5}
              step={0.1}
              onChange={(v) => {
                const next = [...state.matrix] as [number, number, number, number, number, number, number, number, number];
                next[1] = v;
                props.onSetMatrix(next);
              }}
            />
            <StudioSlider
              label="Scale Y (m₁₁)"
              value={state.matrix[4]}
              min={-2}
              max={2.5}
              step={0.1}
              onChange={(v) => {
                const next = [...state.matrix] as [number, number, number, number, number, number, number, number, number];
                next[4] = v;
                props.onSetMatrix(next);
              }}
            />
          </div>
        )}

        {state.activeLab === 'surfaces' && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {([['paraboloid', 'Paraboloid'], ['saddle', 'Saddle'], ['ripple', 'Ripple'], ['gaussian', 'Gaussian']] as const).map(([sid, lbl]) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() => props.onUpdateSurface({ surfaceId: sid })}
                  className={`rounded border px-2 py-1 text-[11px] ${state.surface.surfaceId === sid ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 bg-slate-800'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <StudioSlider label="Probe x₀" value={state.surface.px} min={-2.2} max={2.2} step={0.1} onChange={(v) => props.onUpdateSurface({ px: v })} />
            <StudioSlider label="Probe y₀" value={state.surface.py} min={-2.2} max={2.2} step={0.1} onChange={(v) => props.onUpdateSurface({ py: v })} />
          </>
        )}

        {state.activeLab === 'revolution' && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {([['sqrt', '√x'], ['parabola', '0.25x²+0.4'], ['sine', 'Wave'], ['cone-line', '0.45x']] as const).map(([cid, lbl]) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => props.onUpdateRevolution({ curveId: cid })}
                  className={`rounded border px-2 py-1 text-[11px] ${state.revolution.curveId === cid ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 bg-slate-800'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <StudioSlider label="Sweep Angle" value={state.revolution.sweepDeg} min={15} max={360} step={5} unit="°" onChange={(v) => props.onUpdateRevolution({ sweepDeg: v })} />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={state.revolution.showDisks} onChange={(e) => props.onUpdateRevolution({ showDisks: e.target.checked })} className="accent-cyan-400" />
              Show Riemann Integration Disks
            </label>
          </>
        )}

        {state.activeLab === 'pythagoras3d' && (
          <>
            <StudioSlider label="Leg a" value={state.pythagoras3d.a} min={1.5} max={5} step={0.5} onChange={(v) => props.onUpdatePythagoras3D({ a: v })} />
            <StudioSlider label="Leg b" value={state.pythagoras3d.b} min={1.5} max={5} step={0.5} onChange={(v) => props.onUpdatePythagoras3D({ b: v })} />
            <StudioSlider label="Angle γ" value={state.pythagoras3d.gammaDeg} min={45} max={135} step={1} unit="°" onChange={(v) => props.onUpdatePythagoras3D({ gammaDeg: v })} />
            <StudioSlider label="Pour Liquid (a²+b² → c²)" value={Math.round(state.pythagoras3d.pour * 100)} min={0} max={100} step={2} unit="%" onChange={(v) => props.onUpdatePythagoras3D({ pour: v / 100 })} />
          </>
        )}

        {state.activeLab === 'trig-helix' && (
          <>
            <StudioSlider label="Angle θ" value={state.trigHelix.angleDeg} min={0} max={state.trigHelix.turns * 360} step={5} unit="°" onChange={(v) => props.onUpdateTrigHelix({ angleDeg: v })} />
            <StudioSlider label="Wave Cycles" value={state.trigHelix.turns} min={1} max={3} step={1} onChange={(v) => props.onUpdateTrigHelix({ turns: v })} />
          </>
        )}
      </section>

      {/* 2. 3D Study Dissection Tools */}
      <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
        <h2 className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">3D Dissection & View</h2>

        {solidMetrics && (
          <>
            {solidMetrics.supportsUnfold && (
              <div className="space-y-1.5">
                <StudioSlider
                  label="Unfold 3D Net"
                  value={Math.round(state.unfold * 100)}
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(v) => props.onSetUnfold(v / 100)}
                />
                <button
                  type="button"
                  onClick={props.onToggleUnfoldAnim}
                  className="w-full rounded-lg border border-cyan-500/40 bg-cyan-500/15 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  {state.unfoldAnimating ? 'Pause Animation' : state.unfold > 0.5 ? 'Fold Back to 3D' : 'Animate Net Unfold'}
                </button>
              </div>
            )}

            <StudioSlider
              label="Explode Parts"
              value={Math.round(state.explode * 100)}
              min={0}
              max={100}
              step={2}
              unit="%"
              onChange={(v) => props.onSetExplode(v / 100)}
            />

            <div className="space-y-2 border-t border-slate-800 pt-2">
              <label className="flex cursor-pointer items-center justify-between text-xs font-medium text-slate-200">
                <span>Cross-Section Slicer</span>
                <input
                  type="checkbox"
                  checked={state.sliceEnabled}
                  onChange={(e) => props.onSetSliceEnabled(e.target.checked)}
                  className="accent-cyan-400"
                />
              </label>
              {state.sliceEnabled && solidP && (
                <>
                  <StudioSlider
                    label="Slice Height"
                    value={Math.round(solidP.sliceRatio * 100)}
                    min={5}
                    max={95}
                    step={1}
                    unit="%"
                    onChange={(v) => props.onUpdateSolidParam(solidMetrics.id, { sliceRatio: v / 100 })}
                  />
                  <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/40 p-2 text-xs">
                    <p className="font-semibold text-cyan-300">Cut Shape: {solidMetrics.slice.shapeName}</p>
                    <p className="font-mono text-[11px] text-slate-300">
                      Area = {solidMetrics.slice.area.toFixed(2)} u² · {solidMetrics.slice.dimensionNote}
                    </p>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        <StudioSlider
          label="X-Ray Opacity"
          value={Math.round(state.style.xray * 100)}
          min={15}
          max={100}
          step={5}
          unit="%"
          onChange={(v) => props.onSetStyle({ xray: v / 100 })}
        />

        {solidMetrics?.euler && (
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-2 text-[11px] text-slate-300">
            <span className="font-semibold text-emerald-300">Euler Check: </span>
            V({solidMetrics.euler.vertices}) − E({solidMetrics.euler.edges}) + F({solidMetrics.euler.faces}) = 2
          </div>
        )}
      </section>

      {/* 3. Click-to-Inspect 3D Part Card */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <h2 className="text-xs font-semibold tracking-wider text-amber-300 uppercase">3D Part Inspector</h2>
        {inspectedPart ? (
          <div className="mt-2 space-y-1.5">
            <p className="text-sm font-bold text-white">{inspectedPart.name}</p>
            <div className="rounded bg-slate-950 px-2 py-1 text-xs text-cyan-200">
              <Tex latex={inspectedPart.formula} />
            </div>
            <p className="font-mono text-xs text-amber-300">{inspectedPart.value}</p>
            <p className="text-xs text-slate-400">{inspectedPart.description}</p>
          </div>
        ) : (
          <p className="mt-1.5 text-xs text-slate-400">
            Click any face, base, edge, internal height/radius rod, or cross-section in the 3D model to inspect it.
          </p>
        )}
      </section>
    </aside>
  );
}
