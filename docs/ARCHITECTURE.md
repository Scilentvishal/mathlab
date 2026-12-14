# MathLab Architecture

## 1. Guiding Principles

MathLab follows clean, modular, feature-based architecture governed by `engineering-standards` (`core`, `frontend`, `testing`, `profile:typescript`, `profile:react`):

- **Strict separation of concerns**: Mathematical logic (`src/core/**`) and curriculum data (`src/curriculum/**`) never import React, browser DOM APIs, or Tauri APIs.
- **Single shared codebase**: Web (Vercel) and Windows Desktop (Tauri 2) share 100% of the mathematics engine, curriculum, visualizations, practice system, and UI. Platform detection is isolated to `src/services/platform.ts`.
- **On-demand performance**: All 8 top-level views, all 8 interactive visualizations, and lesson bodies are lazy-loaded via dynamic `import()` so startup stays fast on 4 GB RAM integrated-graphics laptops.

## 2. Layer Diagram

```text
┌─────────────────────────────────────────────────────────────────┐
│ UI Layer (src/app, src/components, src/features/*View, modules) │
│   React 19 + Tailwind CSS + KaTeX + Accessible SVG PlotFrame    │
├─────────────────────────────────────────────────────────────────┤
│ State & Services (src/store, src/i18n, src/services/platform)   │
│   Zustand + StorageAdapter (LocalStorage today, SQLite/Cloud)   │
├─────────────────────────────────────────────────────────────────┤
│ Domain & Curriculum (src/curriculum, src/features/practice)     │
│   Zod schemas, lazy lesson registry, 16 deterministic generators│
├─────────────────────────────────────────────────────────────────┤
│ Core Engine (src/core/mathematics, solver, visualization)       │
│   Pure TypeScript — zero UI/platform dependencies               │
├──────────────────────────────┬──────────────────────────────────┤
│ Web Runtime (Vercel / SPA)   │ Desktop Runtime (Tauri 2 / Win)  │
└──────────────────────────────┴──────────────────────────────────┘
```

## 3. Mathematics Engine & Solver

- **Numeric modules (`src/core/mathematics/`)**: `geometry`, `algebra`, `statistics`, `probability`, `calculus`, `trigonometry`, `sequences`. Every function validates preconditions via `MathError` (`DOMAIN`, `DIVISION_BY_ZERO`, `INVALID_INPUT`, `UNSUPPORTED`, `PARSE`).
- **Step-by-step solver (`src/core/solver/equationSolver.ts`)**: Uses a tree-shaken `mathjs` parser to validate grammar, fits degree ≤ 2 polynomials via Lagrange interpolation + multi-point verification, produces named algebraic rules with rationales, and verifies roots by substitution into the original equation.
- **Why no Python/SymPy backend yet**: Browser-side TypeScript + `mathjs` covers Classes 8–12 linear/quadratic solving, numerical calculus, statistics, and seeded probability at sub-millisecond speed with zero runtime prerequisites for students.

## 4. Storage & Future Cloud Sync

All student state (completed lessons, bookmarks, notes, practice attempts, formula collection, settings) flows through `StorageAdapter` (`src/core/storage/storageAdapter.ts`). Currently `LocalStorageAdapter` persists locally (browser storage on web; WebView2 app data directory on Windows desktop). Introducing user accounts, SQLite, or cloud sync only requires implementing a new `StorageAdapter` (or sync decorator) without modifying UI or domain logic.

## 5. AI Tutor Architecture

`src/features/ai-tutor/tutor.ts` defines the `TutorProvider` interface accepting `TutorContext` (class level, chapter, lesson, theorem, visualization state, student level).

- **Current implementation**: `OfflineSearchTutor` (`isGenerative: false`), labelled clearly in the UI as *Curated offline search (not AI)*.
- **Future generative backend**: Implement `RemoteAiTutorProvider` calling a backend HTTPS endpoint (keeping API keys strictly server-side). Any numeric computation produced by an LLM must be validated through `src/core/mathematics/` before display.

## 6. Windows Desktop Packaging & Code Signing (Tauri 2)

- `src-tauri/tauri.conf.json` builds a dedicated Windows 10/11 64-bit desktop window loading the offline `dist/` assets with a strict CSP (`default-src 'self'`).
- **Installers**:
  - Lightweight NSIS `.exe` and WiX `.msi` (`npm run tauri:build`) using the silent WebView2 bootstrapper.
  - Offline NSIS `.exe` (`npm run tauri:build:offline` using `src-tauri/tauri.offline.conf.json`) embedding the WebView2 offline installer.
- **Code Signing**: Configured via `bundle.windows.certificateThumbprint`, `digestAlgorithm: "sha256"`, and DigiCert RFC 3161 timestamping (`http://timestamp.digicert.com`). In CI (`.github/workflows/windows-release.yml`), when `WINDOWS_CERT_BASE64` and `WINDOWS_CERT_PASSWORD` secrets are configured, the workflow imports the PFX certificate and signs installers automatically without ever disabling Windows Defender or SmartScreen.
