# MathLab Project Status, Verification & Known Limitations

Last updated: **2026-12-15**

## 1. Implemented & Verified Modules

| Area | Status | Details |
| --- | --- | --- |
| **MathLab 3D Studio (`src/studio/`)** | **Verified** | Full-screen Three.js WebGL 3D studio (dark backdrop, OrbitControls, camera presets, raycast click-to-inspect 3D parts, X-Ray opacity, wireframe, internal mathematical anatomy, PNG screenshot export) |
| **9 Interactive 3D Solids (`solidsScene.ts`)** | **Verified (5 unit tests + UI tests)** | Cube, Cuboid, Cylinder, Cone, Sphere, Hemisphere, Frustum, Square Pyramid, Triangular Prism — featuring isometric 3D net unfolding, part explosion, live horizontal cross-section slicer with area/perimeter readout, and internal height/radius/slant/diagonal rods |
| **7 Advanced 3D Labs (`advancedScenes.ts`)** | **Verified** | Conic Sections 3D Slicer (Circle/Ellipse/Parabola/Hyperbola), 3D Vectors & Cross Product, 3×3 Matrix Volume Morph, 3D Function Surfaces & Tangent Plane, 360° Solid of Revolution + Disks, 3D Pythagoras Liquid Volume Tanks, and 3D Trig Wave Helix |
| **Pure TS Core Math Engine (`src/core/`)** | **Verified (64 unit tests across 7 suites)** | `solids3d`, `math3d`, `geometry`, `algebra`, `statistics`, `probability`, `calculus`, `trigonometry`, `sequences`, and `equationSolver` |
| **Engineering Standards** | **Verified** | `engineering-standards check` passes cleanly (`core`, `frontend`, `testing`, `profile:typescript`, `profile:react`) |
| **Web Production Build** | **Verified** | `npm run build` compiles with strict TypeScript and bundles Three.js + self-hosted KaTeX fonts offline |
| **Offline Windows Single-File `.exe`** | **Compiled** | Built via `npm run tauri:build:offline` at `src-tauri/target/release/bundle/nsis/MathLab_0.1.0_x64-setup.exe` (bundles app + WebView2 offline runtime; no Node/Python/Rust required on target PC) |

## 2. Known Limitations & Notes

1. **Windows Installer Runtime Testing**:
   - The NSIS `.exe` installer was compiled natively on this Windows 64-bit host (`MathLab_0.1.0_x64-setup.exe`), while interactive end-user install/uninstall wizard testing on a separate clean Windows 10/11 target PC should be performed before commercial distribution (or via `.github/workflows/windows-release.yml` smoke test).
   - Authenticode code signing is configured in `src-tauri/tauri.conf.json` and `.github/workflows/windows-release.yml` for future commercial distribution once a certificate thumbprint/PFX secret is supplied.
2. **Legacy 2D/Curriculum Modules**:
   - The pure-TS curriculum, solver, and practice generator modules (`src/curriculum/`, `src/core/solver/`, `src/features/practice/`) remain in the repository and continue to pass all unit tests, while the active app entry (`src/app/App.tsx`) launches directly into **MathLab 3D Studio** per user direction.
3. **WebGL Automated Tests**:
   - Unit and UI integration tests run in Vitest + jsdom (which uses `ThreeViewport`'s graceful WebGL fallback); visual WebGL rendering should be verified interactively in the browser (`http://localhost:5173/`) or inside the compiled Tauri desktop window.
