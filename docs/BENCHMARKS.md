# MathLab Performance Benchmark Report

Measured on **2026-12-15** using `npm run bench` (`tests/benchmark.mjs`) on Windows 64-bit with Node.js `v24.21.0`.

## 1. Core Mathematics Engine & Features

| Operation | Iterations | Total (ms) | Per Op (µs) |
| --- | ---: | ---: | ---: |
| Pythagoras hypotenuse | 50,000 | 4.82 | 0.10 |
| Quadratic solver (numeric) | 50,000 | 26.88 | 0.54 |
| Simpson integration (`n = 200`) | 2,000 | 9.22 | 4.61 |
| Dice simulation (1,000 rolls) | 500 | 9.92 | 19.84 |
| Step-by-step equation solver (quadratic) | 500 | 119.35 | 238.69 |
| Practice generator (all 16 topics) | 100 | 4.40 | 43.96 |
| Global search query | 5,000 | 106.42 | 21.28 |

All interactive calculations complete in well under 1 millisecond, enabling smooth slider/drag updates without animation loops or worker overhead.

## 2. Production Web/Desktop Asset Bundle (`dist/assets/`)

| Asset Group | Uncompressed Size | Notes |
| --- | ---: | --- |
| Initial entry JS (`index-*.js`) | 333.02 KB (~105 KB gzip) | React, Zustand, app shell |
| Total lazy + entry JS | 1,015.89 KB | Views, 8 SVG visualizations, lessons, tree-shaken `mathjs` solver |
| Total CSS | 60.29 KB | Tailwind CSS + KaTeX stylesheet |
| Bundled KaTeX fonts | 1,047.80 KB | Self-hosted for 100% offline math rendering |

### Performance Optimizations Implemented
- **Code splitting**: All 8 views, all 8 interactive visualizations, and lesson files are dynamically imported on demand.
- **Tree-shaken `mathjs`**: `equationSolver.ts` imports only parser/evaluator/arithmetic factories, cutting `SolverView` from ~657 KB to ~323 KB uncompressed (~92.6 KB gzip).
- **Zero idle CPU**: No `requestAnimationFrame` loops; visualizations recompute purely on user input and clean up all timers (e.g. timed exam interval).
- **Lightweight SVG**: Custom `PlotFrame` + `viewport.ts` replaces multi-megabyte charting/3D engines.

## 3. Unverified Hardware Targets
The following runtime benchmarks have **not yet been measured** on physical hardware and remain open:
- Cold startup time and RAM footprint of the compiled Tauri 2 Windows `.exe` on a 4 GB RAM Windows 10/11 laptop with integrated graphics.
- Browser Lighthouse / Web Vitals profiling in a live Chrome instance.
