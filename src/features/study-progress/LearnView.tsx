import { useState } from 'react';
import { Notice } from '@/components/Layout';
import { BOARDS } from '@/curriculum/boards/boards';
import { chaptersForClass } from '@/curriculum/chapters';
import { LESSON_INDEX } from '@/curriculum/lessonRegistry';
import { LessonView } from '@/features/study-progress/LessonView';
import { getGenerator } from '@/features/practice/generators';
import { useProgress, useSettings } from '@/store/stores';
import { translate } from '@/i18n/translations';

export default function LearnView() {
  const { classLevel, boardId, route, navigate, language } = useSettings();
  const completed = useProgress((s) => s.completedLessons);
  const last = useProgress((s) => s.lastLessonId);
  const chapters = chaptersForClass(classLevel);
  const board = BOARDS.find((b) => b.id === boardId);
  const [selectedChapter, setSelectedChapter] = useState<string | null>(route.chapterId ?? null);
  const chapter = chapters.find((c) => c.id === selectedChapter) ?? null;
  const lessonId = route.lessonId ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav aria-label="Chapters" className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        <h2 className="mb-2 text-lg font-semibold">Class {classLevel} · {translate(language, 'learn.chapters')}</h2>
        {board?.mappingStatus === 'unverified' && (
          <p className="mb-2 rounded bg-amber-100 p-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            {board.name}: chapter list is an initial inventory, <strong>not yet verified</strong> against the official syllabus.
          </p>
        )}
        {last && !lessonId && (
          <button type="button" className="mb-2 w-full rounded border border-indigo-500 px-2 py-1 text-left text-sm" onClick={() => navigate({ view: 'learn', lessonId: last })}>
            ↩ Resume: {LESSON_INDEX.find((l) => l.id === last)?.title}
          </button>
        )}
        <ul className="space-y-1">
          {chapters.map((c) => {
            const hasLesson = c.lessonIds.length > 0;
            const isDone = hasLesson && c.lessonIds.every((l) => completed.includes(l));
            return (
              <li key={c.id}>
                <button type="button" aria-current={chapter?.id === c.id ? 'true' : undefined}
                  onClick={() => { setSelectedChapter(c.id); const first = c.lessonIds[0]; navigate(first ? { view: 'learn', lessonId: first, chapterId: c.id } : { view: 'learn', chapterId: c.id }); }}
                  className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm hover:bg-slate-200 dark:hover:bg-slate-700 ${chapter?.id === c.id ? 'bg-indigo-100 font-semibold dark:bg-indigo-900' : ''}`}>
                  <span>{c.title}</span>
                  <span aria-label={hasLesson ? (isDone ? 'completed' : 'lesson available') : 'no lesson yet'} className="text-xs">{isDone ? '✓' : hasLesson ? '●' : '○'}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">● interactive lesson · ○ not yet written · ✓ completed</p>
      </nav>

      <div className="min-w-0">
        {lessonId ? (
          <>
            {chapter && chapter.lessonIds.length > 1 && (
              <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Lessons in this chapter">
                {chapter.lessonIds.map((l) => (
                  <button key={l} type="button" role="tab" aria-selected={l === lessonId} onClick={() => navigate({ view: 'learn', lessonId: l, chapterId: chapter.id })}
                    className={`rounded px-3 py-1 text-sm ${l === lessonId ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>{LESSON_INDEX.find((x) => x.id === l)?.title ?? l}</button>
                ))}
              </div>
            )}
            <LessonView lessonId={lessonId} />
          </>
        ) : chapter ? (
          <div>
            <h2 className="mb-2 text-2xl font-bold">{chapter.title}</h2>
            <Notice>{translate(language, 'learn.noLesson')}</Notice>
            {chapter.generatorIds.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {chapter.generatorIds.map((g) => <button key={g} type="button" className="rounded bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => navigate({ view: 'practice', generatorId: g })}>Practise: {getGenerator(g)?.label}</button>)}
              </div>
            ) : <p className="mt-3 text-sm">No practice generators exist for this chapter yet. See docs/STATUS.md for what is planned.</p>}
          </div>
        ) : (
          <div>
            <h2 className="mb-2 text-3xl font-bold">Welcome to MathLab</h2>
            <p className="mb-4 max-w-2xl">{translate(language, 'app.tagline')} Choose a chapter, or jump into a fully developed lesson:</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {LESSON_INDEX.map((l) => (
                <button key={l.id} type="button" onClick={() => navigate({ view: 'learn', lessonId: l.id })} className="rounded-xl border border-slate-300 p-4 text-left hover:border-indigo-500 dark:border-slate-600">
                  <p className="font-semibold">{l.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">Class {l.classLevels.join(', ')} · {l.completeness === 'complete' ? 'full lesson' : 'reference lesson'}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
