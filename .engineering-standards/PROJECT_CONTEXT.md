# Project Context & Architecture Register — MathLab 3D Studio

> [!NOTE]
> Living architecture register for **MathLab 3D Studio** (Classes 8–12 interactive 3D mathematics visual lab).
> **AI Coding Agents**: Consult this document before implementing features. Update it whenever you add a module, reusable component, hook, store, or architectural decision.

---

## 1. Technology Stack
- **Frontend & 3D Graphics**: React 19, TypeScript (strict, zero `any`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Vite, Tailwind CSS v4, **Three.js (`three`)** + `OrbitControls` + KaTeX (`katex`).
- **Core Math & Validation**: Pure TypeScript math engines (`src/core/mathematics/**`), `mathjs` (tree-shaken subset in `equationSolver.ts`), Zod (`zod`).
- **Desktop**: Tauri 2 (`src-tauri/`) targeting Windows 10/11 64-bit (NSIS offline single-file `.exe`, lightweight `.exe`, `.msi`).
- **Testing**: Vitest, jsdom, React Testing Library (`@testing-library/react`).
- **Active Standards**: `core`, `frontend`, `testing`, `profile:typescript`, `profile:react`.

---

## 2. Directory Structure & Key Paths
```text
src/
├── app/                     # Root entry (App.tsx) lazy-loading MathLabStudio inside ErrorBoundary
├── studio/                  # Full-screen Anatomy-Lab-3D-style 3D Studio UI & Three.js scenes
│   ├── types.ts             # LabId, LAB_CATALOG (16 3D labs), ViewStyle, InspectedPart, CameraPreset
│   ├── threeUtils.ts        # Raycast part tagging, PBR shell materials, edges, 3D arrows/rods, disposal
│   ├── ThreeViewport.tsx    # WebGL Three.js viewport, OrbitControls, raycasting, clipping, PNG capture
│   ├── MathLabStudio.tsx    # Full-screen studio shell, top camera/view bar, live formula HUD
│   ├── LabSidebar.tsx       # Collapsible left 3D lab browser with class & text filters
│   ├── InspectorPanel.tsx   # Right frosted-glass sliders, Net Unfold, Explode, Slicer, X-Ray, Part Inspector
│   ├── FormulaHud.tsx       # Bottom floating live KaTeX formula HUD
│   ├── StudioSlider.tsx     # Dark studio range slider with monospace readout
│   └── scenes/
│       ├── solidsScene.ts   # 9 interactive 3D solids (unfolding nets, explode, slice, internal anatomy)
│       └── advancedScenes.ts# Conics 3D slicer, Vectors, Matrix 3x3 morph, Surfaces, Revolution, Pythagoras 3D, Trig Helix
├── components/              # Reusable UI primitives (Math, PlotFrame, Slider, Layout, ErrorBoundary)
├── core/                    # Pure TypeScript — NEVER imports React, Three.js, DOM, or Tauri
│   ├── errors.ts            # Structured MathError & domain guards
│   ├── mathematics/         # solids3d, math3d, geometry, algebra, statistics, probability, calculus, trigonometry, sequences
│   ├── solver/              # equationSolver.ts, format.ts
│   ├── storage/             # StorageAdapter interface, LocalStorageAdapter, MemoryStorageAdapter
│   └── visualization/       # viewport.ts (2D SVG math helper)
├── curriculum/              # Schema, board mappings, chapter inventory, lessons (kept modular & tested)
├── features/                # Practice generators, search, solver, study-progress modules
├── services/                # platform.ts (ONLY file aware of __TAURI_INTERNALS__)
└── store/                   # stores.ts (useSettings, useProgress)
src-tauri/                   # Tauri 2 Rust wrapper, capabilities, icons, NSIS/MSI/offline configs
tests/                       # setup.ts, app.test.tsx (3D Studio integration), benchmark.mjs
docs/                        # ARCHITECTURE, DEVELOPER_GUIDE, CONTENT_SCHEMAS, INSTALLATION_GUIDE, BENCHMARKS, STATUS
```

---

## 3. Key Architectural Decisions
1. **3D-First Studio Experience**: The primary application UI (`MathLabStudio`) opens directly into a full-screen Three.js WebGL dark studio with zero walls of textbook text — pairing live 3D manipulation (orbit, zoom, net unfolding, part explosion, cross-section slicing, X-ray opacity, click-to-inspect raycasting) with a compact floating KaTeX formula HUD.
2. **Strict Layering**: `src/core/mathematics/solids3d.ts` and `math3d.ts` stay 100% pure TypeScript with zero `three` or React imports, verified independently via Vitest unit tests.
3. **Graceful Headless/jsdom Fallback**: `ThreeViewport` catches `WebGLRenderer` creation failures cleanly so automated tests in jsdom run without requiring a GPU context.
4. **Memory-Safe GPU Disposal**: Every scene rebuild disposes old `BufferGeometry` and `Material` instances (`disposeObject3D`), and `ThreeViewport` cleans up `requestAnimationFrame` and `ResizeObserver` on unmount.
