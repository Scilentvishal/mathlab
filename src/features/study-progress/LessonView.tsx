import { Suspense, useEffect, useState } from 'react';
import { RichText, Tex } from '@/components/Math';
import { Notice } from '@/components/Layout';
import { loadLesson } from '@/curriculum/lessonRegistry';
import type { Lesson, WorkedExample } from '@/curriculum/schema';
import { VISUALIZATIONS, VISUALIZATION_TITLES } from '@/modules/visualizations/registry';
import { useProgress, useSettings } from '@/store/stores';
import { translate } from '@/i18n/translations';
import { getGenerator } from '@/features/practice/generators';

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`s${n}`} className="mb-8">
      <h3 id={`s${n}`} className="mb-2 text-xl font-semibold"><span className="mr-2 text-indigo-600 dark:text-indigo-400">{n}.</span>{title}</h3>
      <div className="space-y-2 leading-relaxed">{children}</div>
    </section>
  );
}

const List = ({ items }: { items: readonly string[] }) => (
  <ul className="list-disc space-y-1 pl-6">{items.map((t, i) => <li key={i}><RichText text={t} /></li>)}</ul>
);

function Examples({ title, items }: { title: string; items: readonly WorkedExample[] }) {
  if (items.length === 0) return <p className="text-sm italic text-slate-600 dark:text-slate-300">{title}: not yet written for this lesson.</p>;
  return (
    <div>
      <h4 className="font-semibold">{title}</h4>
      {items.map((ex, i) => (
        <div key={i} className="my-2 rounded-lg border border-slate-300 p-3 dark:border-slate-600">
          <p className="font-medium"><RichText text={ex.problem} /></p>
          <ol className="mt-1 list-decimal space-y-1 pl-6">{ex.steps.map((s, j) => <li key={j}><RichText text={s} /></li>)}</ol>
          <p className="mt-1 font-semibold text-emerald-700 dark:text-emerald-400">Answer: <RichText text={ex.answer} /></p>
        </div>
      ))}
    </div>
  );
}

export function LessonView({ lessonId }: { lessonId: string }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lang = useSettings((s) => s.language);
  const navigate = useSettings((s) => s.navigate);
  const progress = useProgress();

  useEffect(() => {
    let cancelled = false;
    setLesson(null);
    setError(null);
    loadLesson(lessonId).then((l) => { if (!cancelled) { setLesson(l); progress.setLastLesson(lessonId); } }, (e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load lesson'); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  if (error) return <Notice tone="warn">{error}</Notice>;
  if (!lesson) return <p role="status">Loading lesson…</p>;

  const Viz = lesson.visualization ? VISUALIZATIONS[lesson.visualization] : null;
  const done = progress.completedLessons.includes(lesson.id);
  const marked = progress.bookmarks.includes(lesson.id);
  const notes = progress.notes.filter((n) => n.lessonId === lesson.id);

  return (
    <article>
      <header className="mb-4">
        <h2 className="text-3xl font-bold">{lesson.title}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded bg-slate-200 px-2 py-0.5 dark:bg-slate-700">Class {lesson.classLevels.join(', ')}</span>
          <span className={`rounded px-2 py-0.5 ${lesson.completeness === 'complete' ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'}`}>
            {lesson.completeness === 'complete' ? 'Full 19-part lesson' : 'Reference lesson (some sections still being written)'}
          </span>
          <span className="rounded bg-slate-200 px-2 py-0.5 dark:bg-slate-700">Available in: {lesson.languagesAvailable.join(', ').toUpperCase()}</span>
          <button type="button" onClick={() => progress.toggleBookmark(lesson.id)} aria-pressed={marked} className="rounded border px-2 py-0.5">{marked ? `★ ${translate(lang, 'learn.bookmarked')}` : `☆ ${translate(lang, 'learn.bookmark')}`}</button>
          <button type="button" onClick={() => progress.toggleCompleted(lesson.id)} aria-pressed={done} className="rounded border px-2 py-0.5">{done ? `✓ ${translate(lang, 'learn.completed')}` : translate(lang, 'learn.markComplete')}</button>
        </div>
        {lang !== 'en' && <Notice>{translate(lang, 'i18n.contentNotice')}</Notice>}
      </header>

      <Section n={1} title="Introduction"><p><RichText text={lesson.introduction} /></p></Section>
      <Section n={2} title="Learning objectives"><List items={lesson.learningObjectives} /></Section>
      <Section n={3} title="Why learn this?"><p><RichText text={lesson.whyLearn} /></p></Section>
      <Section n={4} title="Prerequisite knowledge">{lesson.prerequisites.length ? <List items={lesson.prerequisites} /> : <p className="italic">Not yet listed.</p>}</Section>
      <Section n={5} title="Conceptual explanation"><p><RichText text={lesson.conceptualExplanation} /></p></Section>

      {Viz && lesson.visualization && (
        <section aria-labelledby="viz" className="mb-8 rounded-xl border-2 border-indigo-300 p-4 dark:border-indigo-700">
          <h3 id="viz" className="mb-3 text-xl font-semibold"><span className="mr-2 text-indigo-600 dark:text-indigo-400">10.</span>Interactive: {VISUALIZATION_TITLES[lesson.visualization]}</h3>
          <Suspense fallback={<p role="status">Loading visualization…</p>}><Viz /></Suspense>
        </section>
      )}

      <Section n={6} title="Mathematical definition"><p><RichText text={lesson.definition} /></p></Section>
      <Section n={7} title="Formulas and variables">
        {lesson.formulas.map((f, i) => (
          <div key={i} className="rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
            <p className="text-sm font-semibold">{f.name}</p>
            <div className="overflow-x-auto py-1 text-lg"><Tex latex={f.latex} display /></div>
            {f.variables.length > 0 && <ul className="text-sm">{f.variables.map((v, j) => <li key={j}><Tex latex={v.symbol} /> — <RichText text={v.meaning} /></li>)}</ul>}
            <button type="button" className="mt-1 text-xs underline" onClick={() => progress.toggleFormula(`${lesson.id}:${i}`)}>
              {progress.formulaCollection.includes(`${lesson.id}:${i}`) ? '− Remove from my formulas' : '+ Add to my formulas'}
            </button>
          </div>
        ))}
      </Section>
      <Section n={8} title="Step-by-step derivation">{lesson.derivation.length ? <ol className="list-decimal space-y-1 pl-6">{lesson.derivation.map((d, i) => <li key={i}><RichText text={d} /></li>)}</ol> : <p className="italic">Not applicable.</p>}</Section>
      <Section n={9} title="Mathematical proof">
        {lesson.proof ? (
          <>
            <p><strong>Statement. </strong><RichText text={lesson.proof.statement} /></p>
            <p className="font-semibold">Assumptions</p><List items={lesson.proof.assumptions} />
            <p className="font-semibold">Proof</p>
            <ol className="list-decimal space-y-1 pl-6">{lesson.proof.steps.map((s, i) => <li key={i}><RichText text={s} /></li>)}</ol>
            {lesson.proof.alternativeProofs.length > 0 && <><p className="font-semibold">Alternative proofs</p><List items={lesson.proof.alternativeProofs} /></>}
            <Notice>{lesson.proof.visualNote}</Notice>
          </>
        ) : <p className="italic">No proof is attached to this lesson (it is definitional or computational).</p>}
      </Section>
      <Section n={11} title="Real-world applications">{lesson.realWorldApplications.map((a, i) => <p key={i}><strong>{a.field}: </strong><RichText text={a.description} />{a.source && <em> (source: {a.source})</em>}</p>)}</Section>
      <Section n={12} title="Industry applications">{lesson.industryApplications.map((a, i) => <p key={i}><strong>{a.field}: </strong><RichText text={a.description} />{a.source && <em> (source: {a.source})</em>}</p>)}
        <p className="text-xs italic text-slate-600 dark:text-slate-300">These describe general, widely documented uses of the mathematics. Specific citations are still being added.</p></Section>
      <Section n={13} title="Solved examples">
        <Examples title="13. Beginner" items={lesson.examples.beginner} />
        <Examples title="14. Intermediate" items={lesson.examples.intermediate} />
        <Examples title="15. Advanced" items={lesson.examples.advanced} />
      </Section>
      <Section n={16} title="Common mistakes"><List items={lesson.commonMistakes} /></Section>
      <Section n={17} title="Practice problems">
        <p>Auto-generated questions with hints and instant checking:</p>
        <div className="flex flex-wrap gap-2">
          {lesson.generatorIds.map((g) => (
            <button key={g} type="button" className="rounded bg-indigo-600 px-3 py-1.5 text-sm text-white hover:bg-indigo-700" onClick={() => navigate({ view: 'practice', generatorId: g })}>
              Practise: {getGenerator(g)?.label ?? g}
            </button>
          ))}
        </div>
      </Section>
      <Section n={18} title="Chapter assessment">
        <p>Take a timed mixed assessment from the Practice section ("Timed exam") for your class.</p>
        <button type="button" className="rounded border px-3 py-1.5 text-sm" onClick={() => navigate({ view: 'practice' })}>Go to practice</button>
      </Section>
      <Section n={19} title="Summary and revision notes"><List items={lesson.summary} /></Section>

      <section aria-labelledby="notes" className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800">
        <h3 id="notes" className="mb-2 text-lg font-semibold">My notes</h3>
        <NoteEditor lessonId={lesson.id} />
        <ul className="mt-2 space-y-1">{notes.map((n) => <li key={n.id} className="flex justify-between gap-2 rounded bg-white p-2 dark:bg-slate-900"><span>{n.text}</span><button type="button" aria-label="Delete note" className="text-red-600" onClick={() => progress.removeNote(n.id)}>✕</button></li>)}</ul>
      </section>
    </article>
  );
}

function NoteEditor({ lessonId }: { lessonId: string }) {
  const [text, setText] = useState('');
  const add = useProgress((s) => s.addNote);
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { add(lessonId, text.trim().slice(0, 1000)); setText(''); } }}>
      <label className="sr-only" htmlFor="note-input">New note</label>
      <input id="note-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a note…" className="w-full rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900" />
      <button type="submit" className="rounded bg-indigo-600 px-3 py-1 text-white">Add</button>
    </form>
  );
}
