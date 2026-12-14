import { useMemo, useState } from 'react';
import { RichText, Tex } from '@/components/Math';
import { LESSON_INDEX, loadLesson } from '@/curriculum/lessonRegistry';
import { GENERATORS } from '@/features/practice/generators';
import { useProgress, useSettings } from '@/store/stores';
import { THEOREM_LIBRARY } from '@/modules/theorems/theoremLibrary';
import { useEffect } from 'react';
import type { Lesson } from '@/curriculum/schema';

interface Card { key: string; front: string; backLatex: string }

function Flashcards() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  useEffect(() => {
    let cancelled = false;
    Promise.all(LESSON_INDEX.map((l) => loadLesson(l.id))).then((ls) => { if (!cancelled) setLessons(ls); }, () => undefined);
    return () => { cancelled = true; };
  }, []);
  const cards = useMemo<Card[]>(() => [
    ...lessons.flatMap((l) => l.formulas.map((f, i) => ({ key: `${l.id}:${i}`, front: f.name, backLatex: f.latex }))),
    ...THEOREM_LIBRARY.map((t) => ({ key: `thm:${t.id}`, front: t.name, backLatex: t.formula })),
  ], [lessons]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[i % Math.max(cards.length, 1)];
  if (!card) return <p>Loading cards…</p>;
  const go = (d: number): void => { setFlipped(false); setI((x) => (x + d + cards.length) % cards.length); };
  return (
    <div className="max-w-xl">
      <button type="button" onClick={() => setFlipped((f) => !f)} aria-label={flipped ? 'Show front of card' : 'Show formula'} className="flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-indigo-400 p-6 text-center">
        {flipped ? <div className="overflow-x-auto text-2xl"><Tex latex={card.backLatex} display /></div> : <span className="text-2xl font-semibold">{card.front}</span>}
        <span className="mt-3 text-xs text-slate-600 dark:text-slate-300">{flipped ? 'Click to see the name' : 'Recall the formula, then click to reveal'}</span>
      </button>
      <div className="mt-3 flex justify-between"><button type="button" className="rounded border px-3 py-1" onClick={() => go(-1)}>← Previous</button><span className="text-sm">{(i % cards.length) + 1} / {cards.length}</span><button type="button" className="rounded border px-3 py-1" onClick={() => go(1)}>Next →</button></div>
    </div>
  );
}

function ReviewMistakes() {
  const attempts = useProgress((s) => s.attempts);
  const navigate = useSettings((s) => s.navigate);
  const wrong = useMemo(() => {
    const seen = new Set<string>();
    return [...attempts].reverse().filter((a) => !a.isCorrect && !seen.has(a.questionId) && seen.add(a.questionId)).slice(0, 10);
  }, [attempts]);
  const questions = useMemo(() => wrong.map((a) => {
    const [gid, seed, diff] = a.questionId.split(':');
    return GENERATORS.find((g) => g.id === gid)?.generate(Number(seed), Number(diff) as 1 | 2 | 3);
  }).filter((q): q is NonNullable<typeof q> => Boolean(q)), [wrong]);
  if (questions.length === 0) return <p>No incorrect answers to review. 🎉</p>;
  return (
    <ul className="max-w-3xl space-y-3">
      {questions.map((q) => (
        <li key={q.id} className="rounded-lg border border-slate-300 p-3 dark:border-slate-600">
          <p><RichText text={q.prompt} /></p>
          <ol className="mt-1 list-decimal pl-6 text-sm">{q.explanation.map((e, i) => <li key={i}><RichText text={e} /></li>)}</ol>
          <button type="button" className="mt-2 text-sm underline" onClick={() => navigate({ view: 'practice', generatorId: q.generatorId })}>Practise this topic</button>
        </li>
      ))}
    </ul>
  );
}

export default function StudyView() {
  const [tab, setTab] = useState<'saved' | 'flash' | 'mistakes'>('saved');
  const { bookmarks, notes, formulaCollection } = useProgress();
  const navigate = useSettings((s) => s.navigate);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  useEffect(() => { Promise.all(LESSON_INDEX.map((l) => loadLesson(l.id))).then(setLessons, () => undefined); }, []);
  const formulas = formulaCollection.flatMap((k) => {
    const [lid, idx] = k.split(':');
    const f = lessons.find((l) => l.id === lid)?.formulas[Number(idx)];
    return f ? [{ key: k, ...f }] : [];
  });
  return (
    <div>
      <h2 className="mb-3 text-3xl font-bold">Study tools</h2>
      <div role="tablist" className="mb-4 flex gap-2">
        {([['saved', 'Bookmarks, notes & formulas'], ['flash', 'Flashcards'], ['mistakes', 'Review mistakes']] as const).map(([t, l]) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded px-4 py-1.5 ${tab === t ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>{l}</button>
        ))}
      </div>
      {tab === 'flash' && <Flashcards />}
      {tab === 'mistakes' && <ReviewMistakes />}
      {tab === 'saved' && (
        <div className="max-w-3xl space-y-6">
          <section><h3 className="mb-2 text-xl font-semibold">Bookmarks</h3>
            {bookmarks.length === 0 ? <p className="text-sm">Use ☆ Bookmark on any lesson.</p> : <ul className="space-y-1">{bookmarks.map((b) => <li key={b}><button type="button" className="underline" onClick={() => navigate({ view: 'learn', lessonId: b })}>{LESSON_INDEX.find((l) => l.id === b)?.title ?? b}</button></li>)}</ul>}</section>
          <section><h3 className="mb-2 text-xl font-semibold">My formula collection</h3>
            {formulas.length === 0 ? <p className="text-sm">Use “+ Add to my formulas” inside a lesson.</p> : formulas.map((f) => <div key={f.key} className="mb-2 rounded bg-slate-100 p-2 dark:bg-slate-800"><p className="text-sm font-semibold">{f.name}</p><div className="overflow-x-auto"><Tex latex={f.latex} display /></div></div>)}</section>
          <section><h3 className="mb-2 text-xl font-semibold">Notes</h3>
            {notes.length === 0 ? <p className="text-sm">No notes yet.</p> : <ul className="space-y-1">{notes.map((n) => <li key={n.id} className="rounded bg-slate-100 p-2 dark:bg-slate-800"><span className="text-xs text-slate-600 dark:text-slate-300">{LESSON_INDEX.find((l) => l.id === n.lessonId)?.title}: </span>{n.text}</li>)}</ul>}</section>
        </div>
      )}
    </div>
  );
}
