import { useMemo } from 'react';
import { LESSON_INDEX } from '@/curriculum/lessonRegistry';
import { getGenerator } from '@/features/practice/generators';
import { topicStats, weakTopics } from '@/features/practice/validation';
import { useProgress, useSettings } from '@/store/stores';

export default function ProgressView() {
  const { attempts, completedLessons, lastLessonId } = useProgress();
  const navigate = useSettings((s) => s.navigate);
  const stats = useMemo(() => topicStats(attempts), [attempts]);
  const weak = useMemo(() => weakTopics(attempts), [attempts]);
  const correct = attempts.filter((a) => a.isCorrect).length;
  const lessonsTotal = LESSON_INDEX.length;

  return (
    <div className="max-w-4xl space-y-6">
      <h2 className="text-3xl font-bold">Your progress</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Lessons completed" value={`${completedLessons.length} / ${lessonsTotal}`} />
        <Stat label="Questions attempted" value={String(attempts.length)} />
        <Stat label="Overall accuracy" value={attempts.length ? `${Math.round((correct / attempts.length) * 100)}%` : 'â€”'} />
      </div>
      <progress className="h-3 w-full" value={completedLessons.length} max={lessonsTotal} aria-label="Lesson completion" />
      {lastLessonId && <button type="button" className="rounded border px-3 py-1.5" onClick={() => navigate({ view: 'learn', lessonId: lastLessonId })}>Resume: {LESSON_INDEX.find((l) => l.id === lastLessonId)?.title}</button>}

      <section aria-labelledby="weak">
        <h3 id="weak" className="mb-2 text-xl font-semibold">Weak topics & revision</h3>
        {weak.length === 0 ? <p className="text-sm">{attempts.length < 3 ? 'Answer a few practice questions and weak topics will appear here.' : 'No weak topics detected (needs â‰¥ 3 attempts and below 60% accuracy).'}</p> : (
          <ul className="space-y-2">
            {weak.map((w) => (
              <li key={w.generatorId} className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-400 p-3">
                <span><strong>{getGenerator(w.generatorId)?.label ?? w.generatorId}</strong> â€” {Math.round(w.accuracy * 100)}% over {w.attempts} attempts</span>
                <span className="flex gap-2">
                  <button type="button" className="rounded bg-indigo-600 px-3 py-1 text-sm text-white" onClick={() => navigate({ view: 'practice', generatorId: w.generatorId })}>Practise</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Recommendations are rule-based (accuracy thresholds), not machine learning.</p>
      </section>

      <section aria-labelledby="by-topic">
        <h3 id="by-topic" className="mb-2 text-xl font-semibold">By topic</h3>
        {stats.length === 0 ? <p className="text-sm">No attempts yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr><th className="py-1">Topic</th><th>Attempts</th><th>Correct</th><th>Accuracy</th></tr></thead>
            <tbody>{stats.map((s) => <tr key={s.generatorId} className="border-t border-slate-300 dark:border-slate-600"><td className="py-1">{getGenerator(s.generatorId)?.label ?? s.generatorId}</td><td>{s.attempts}</td><td>{s.correct}</td><td>{Math.round(s.accuracy * 100)}%</td></tr>)}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800"><p className="text-sm text-slate-600 dark:text-slate-300">{label}</p><p className="text-2xl font-bold">{value}</p></div>;
}

