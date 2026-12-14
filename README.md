# MathLab — Interactive Mathematics Learning Software

**MathLab** is an offline-capable, interactive mathematics learning platform for **Classes 8 to 12**. Its goal is to help students understand *what* mathematics is, *why* they are learning a concept, *how* formulas and theorems are derived, and *where* mathematics is used in the real world — rather than rote memorization.

Both the **Web edition** (Vercel-ready React + Vite) and the **Windows Desktop edition** (Tauri 2 NSIS/MSI installer) share a single TypeScript codebase.

## Highlights

- **Pure TypeScript Mathematics Engine (`src/core/mathematics/`)**: Geometry, algebra, trigonometry, calculus, statistics, probability, and sequences — verified against known textbook reference values.
- **Step-by-Step Equation Solver (`src/core/solver/`)**: Solves linear and quadratic equations in one variable with rule names, reasons, interactive graph, progressive hints, intermediate-step equivalence checking, and substitution verification. Never fabricates answers for unsupported equations.
- **8 Interactive 2D Visualizations (`src/modules/visualizations/`)**: Pythagoras & Converse (draggable vertex + angle slider), Quadratic Parabola Explorer, Unit Circle & Sine/Cosine Waves, Calculus Secant/Tangent/Riemann Sums, Probability Simulator (seeded), Bayes' Theorem Natural Frequencies, Statistics Histogram, and AP/GP Convergence Explorer.
- **Curriculum & Theorem Library**: 73-chapter inventory across Classes 8–12 (CBSE/NCERT and Maharashtra State Board adapters), 2 complete 19-part lessons (`Pythagoras Theorem`, `Quadratic Equations`), 7 reference lessons, and a 23-entry Theorem Library.
- **Practice & Timed Exams (`src/features/practice/`)**: 16 deterministic programmatic question generators with adaptive difficulty, progressive hints, worked solutions, timed class exams, mistake review, and weak-topic identification.
- **Study Management & i18n**: Local persistence for bookmarks, notes, formula collection, flashcards, completed lessons, light/dark mode, and English/Hindi/Marathi UI support.

## Quick Start (Web)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Typecheck and build production web bundle (`dist/`) |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Run all Vitest unit and UI integration tests |
| `npm run standards:check` | Verify `engineering-standards` compliance |
| `npm run bench` | Run core engine & bundle size benchmarks |
| `npm run tauri:dev` | Run Windows desktop app in development (requires Rust) |
| `npm run tauri:build` | Build lightweight Windows NSIS `.exe` and `.msi` installers |
| `npm run tauri:build:offline` | Build offline Windows NSIS `.exe` bundling WebView2 |

## Deployment

- **Vercel (Web)**: `vercel.json` is preconfigured for Vite SPA routing (`npm run build` → `dist/`).
- **Windows Desktop (Tauri 2)**: Automated via `.github/workflows/windows-release.yml` on `windows-latest`, or built locally with Rust + MSVC Build Tools. See [docs/INSTALLATION_GUIDE.md](./docs/INSTALLATION_GUIDE.md).

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [Developer Guide (adding chapters, lessons, theorems, generators)](./docs/DEVELOPER_GUIDE.md)
- [Mathematical Content Schemas](./docs/CONTENT_SCHEMAS.md)
- [User & Build Installation Guide](./docs/INSTALLATION_GUIDE.md)
- [Performance Benchmark Report](./docs/BENCHMARKS.md)
- [Project Status, Verification & Known Limitations](./docs/STATUS.md)
- [Living Architecture Register](./.engineering-standards/PROJECT_CONTEXT.md)
