# MathLab Developer Guide

This guide explains how to extend MathLab cleanly without modifying unrelated modules.

## 1. Adding a New Educational Board

1. Open `src/curriculum/boards/boards.ts` and add a `Board` entry to `BOARDS`:
   ```ts
   { id: 'icse', name: 'ICSE', mappingStatus: 'unverified' }
   ```
2. Once verified against an official published syllabus document, set `mappingStatus: 'verified'`, populate `syllabusSource`, and update each chapter's `boardMappings` in `src/curriculum/chapters.ts`.

## 2. Adding a New Chapter

1. Open `src/curriculum/chapters.ts` and add a tuple `[title, strand, lessonIds?, generatorIds?]` under the appropriate class level (`8`–`12`) in `INVENTORY`.
2. Run `npm test` — `src/curriculum/curriculum.test.ts` automatically validates schema conformance, unique IDs, and referential integrity.

## 3. Adding a New 19-Part Lesson

1. Create a file in `src/curriculum/content/<topic>.ts` exporting a `Lesson` object conforming to `LessonSchema` (`src/curriculum/schema.ts`).
2. Use `$…$` for inline KaTeX and `String.raw` for display formulas in `formulas`.
3. Set `completeness: 'complete'` **only** if all 19 sections (including beginner, intermediate, and advanced examples, proof/derivation, applications, and generators) are populated; otherwise use `'reference'`.
4. Register the lazy loader and index entry in `src/curriculum/lessonRegistry.ts` (`LOADERS` and `LESSON_INDEX`).
5. Link the lesson ID from the relevant chapter(s) in `src/curriculum/chapters.ts`.
6. Run `npm test` to validate the lesson against `LessonSchema`.

## 4. Adding a Theorem to the Theorem Library

1. Append a `TheoremReference` entry to `THEOREM_LIBRARY` in `src/modules/theorems/theoremLibrary.ts`.
2. If a full interactive lesson exists for the theorem, set `lessonId` so the UI renders an *Open full lesson* button.

## 5. Adding an Interactive 2D Visualization

1. Create `src/modules/visualizations/<Name>Viz.tsx` using `PlotFrame`, `Slider`, `Readout`, and `VizLayout`.
2. Compute all mathematics via `src/core/mathematics/` — never duplicate formulas inside React components.
3. Add the new ID to `VisualizationIdSchema` in `src/curriculum/schema.ts`.
4. Register a `lazy(() => import('./<Name>Viz'))` entry in `src/modules/visualizations/registry.ts`.

## 6. Adding a Practice Question Generator

1. Add a `make(id, label, topic, build)` entry to `GENERATORS` in `src/features/practice/generators.ts`.
2. Always use the provided seeded `rng` (never `Math.random()`) so questions are 100% reproducible.
3. Add an independent cross-check test in `src/features/practice/practice.test.ts` verifying generated answers across seeds and difficulties.
4. Reference the generator ID in `chapters.ts` and any matching lessons.

## 7. Pre-PR Verification Checklist

```bash
npm run typecheck
npm test
npm run standards:check
npm run build
```

Update `.engineering-standards/PROJECT_CONTEXT.md` whenever you add a reusable component, store, adapter, or architectural decision, and update `docs/STATUS.md` when completing new lessons or features.
