import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { ChapterSchema, LessonSchema, TheoremReferenceSchema } from './schema';
import { LESSON_INDEX, lessonIds, loadLesson } from './lessonRegistry';
import { GENERATORS } from '@/features/practice/generators';
import { THEOREM_LIBRARY } from '@/modules/theorems/theoremLibrary';

describe('curriculum data integrity', () => {
  it('chapters validate, ids unique, and all five classes are populated', () => {
    CHAPTERS.forEach((c) => ChapterSchema.parse(c));
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
    [8, 9, 10, 11, 12].forEach((lvl) => expect(CHAPTERS.filter((c) => c.classLevel === lvl).length).toBeGreaterThanOrEqual(13));
  });
  it('chapter counts match the brief', () => {
    const n = (l: number): number => CHAPTERS.filter((c) => c.classLevel === l).length;
    expect([n(8), n(9), n(10), n(11), n(12)]).toEqual([15, 13, 15, 17, 13]);
  });
  it('every chapter/lesson reference resolves', async () => {
    const gen = new Set(GENERATORS.map((g) => g.id));
    CHAPTERS.forEach((c) => {
      c.generatorIds.forEach((g) => expect(gen.has(g), `${c.id} → ${g}`).toBe(true));
      c.lessonIds.forEach((l) => expect(lessonIds()).toContain(l));
    });
    for (const id of lessonIds()) {
      const lesson = LessonSchema.parse(await loadLesson(id));
      expect(lesson.id).toBe(id);
      lesson.generatorIds.forEach((g) => expect(gen.has(g), `${id} → ${g}`).toBe(true));
      lesson.chapterIds.forEach((cid) => expect(CHAPTERS.some((c) => c.id === cid), `${id} → ${cid}`).toBe(true));
      expect(LESSON_INDEX.find((e) => e.id === id)?.completeness).toBe(lesson.completeness);
    }
  });
  it("'complete' lessons have every one of the 19 sections populated", async () => {
    for (const e of LESSON_INDEX.filter((x) => x.completeness === 'complete')) {
      const l = await loadLesson(e.id);
      expect(l.introduction && l.whyLearn && l.conceptualExplanation && l.definition).toBeTruthy();
      expect(l.learningObjectives.length).toBeGreaterThan(0);
      expect(l.prerequisites.length).toBeGreaterThan(0);
      expect(l.formulas.length).toBeGreaterThan(0);
      expect(l.derivation.length).toBeGreaterThan(0);
      expect(l.proof?.steps.length).toBeGreaterThan(0);
      expect(l.visualization).toBeDefined();
      expect(l.realWorldApplications.length).toBeGreaterThan(0);
      expect(l.industryApplications.length).toBeGreaterThan(0);
      expect(l.examples.beginner.length && l.examples.intermediate.length && l.examples.advanced.length).toBeGreaterThan(0);
      expect(l.commonMistakes.length).toBeGreaterThan(0);
      expect(l.generatorIds.length).toBeGreaterThan(0);
      expect(l.summary.length).toBeGreaterThan(0);
    }
  });
});

describe('theorem library', () => {
  it('covers every theorem named in the brief', () => {
    THEOREM_LIBRARY.forEach((t) => TheoremReferenceSchema.parse(t));
    const ids = THEOREM_LIBRARY.map((t) => t.id);
    ['pythagoras', 'pythagoras-converse', 'bpt', 'bpt-converse', 'similarity', 'congruence', 'midpoint', 'angle-sum', 'exterior-angle',
      'tangent-radius', 'chord-properties', 'intersecting-chords', 'remainder', 'factor', 'binomial', 'bayes', 'rolle', 'mvt', 'ftc']
      .forEach((id) => expect(ids).toContain(id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
