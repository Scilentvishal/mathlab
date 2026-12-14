import { useEffect, useMemo, useRef, useState } from 'react';
import { RichText } from '@/components/Math';
import { Notice } from '@/components/Layout';
import { chaptersForClass } from '@/curriculum/chapters';
import { GENERATORS, getGenerator } from './generators';
import { recommendDifficulty, validateAnswer } from './validation';
import type { Difficulty, Question, ValidationResult } from './types';
import { useProgress, useSettings } from '@/store/stores';

function QuestionCard({ q, onResult }: { q: Question; onResult: (ok: boolean, hints: number) => void }) {
  const [response, setResponse] = useState('');
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, [q.id]);

  const submit = (): void => {
    if (response === '' ) { setResult({ isCorrect: false, feedback: 'Choose or type an answer first.' }); return; }
    const r = validateAnswer(q, response);
    setResult(r);
    if (!result?.isCorrect) onResult(r.isCorrect, hints);
  };
  const solved = result?.isCorrect === true;

  return (
    <div className="rounded-xl border border-slate-300 p-4 dark:border-slate-600">
      <p className="mb-1 text-xs uppercase tracking-wide text-slate-600 dark:text-slate-300">Difficulty {'★'.repeat(q.difficulty)}{'☆'.repeat(3 - q.difficulty)}</p>
      <p className="mb-3 text-lg"><RichText text={q.prompt} /></p>
      {q.kind === 'mcq' ? (
        <fieldset className="space-y-1"><legend className="sr-only">Choose one answer</legend>
          {q.options?.map((o, i) => <label key={i} className="flex items-center gap-2"><input type="radio" name={q.id} checked={response === String(i)} onChange={() => setResponse(String(i))} />{o}</label>)}
        </fieldset>
      ) : (
        <div>
          <label htmlFor="answer" className="sr-only">Your answer</label>
          <input id="answer" ref={inputRef} value={response} onChange={(e) => setResponse(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} inputMode="decimal" placeholder="Number or fraction, e.g. 12, -3.5, 3/4" className="w-full max-w-sm rounded border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={submit} disabled={solved} className="rounded bg-indigo-600 px-4 py-1.5 text-white disabled:opacity-50">Check answer</button>
        <button type="button" onClick={() => setHints((h) => Math.min(h + 1, q.hints.length))} disabled={hints >= q.hints.length || solved} className="rounded border px-3 py-1.5 disabled:opacity-50">Show hint ({hints}/{q.hints.length})</button>
        <button type="button" onClick={() => setShowSolution(true)} disabled={!result} className="rounded border px-3 py-1.5 disabled:opacity-50" title={result ? '' : 'Try an answer first'}>Show worked solution</button>
      </div>
      <ol className="mt-2 list-decimal pl-6 text-sm">{q.hints.slice(0, hints).map((h, i) => <li key={i}><RichText text={h} /></li>)}</ol>
      {result && <p role="status" className={`mt-2 font-semibold ${result.isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>{result.feedback}</p>}
      {showSolution && <ol className="mt-2 list-decimal rounded bg-slate-100 p-3 pl-8 text-sm dark:bg-slate-800">{q.explanation.map((e, i) => <li key={i}><RichText text={e} /></li>)}</ol>}
    </div>
  );
}

function TopicPractice({ initialGenerator }: { initialGenerator: string | undefined }) {
  const classLevel = useSettings((s) => s.classLevel);
  const { attempts, recordAttempt } = useProgress();
  const ids = useMemo(() => {
    const fromClass = new Set(chaptersForClass(classLevel).flatMap((c) => c.generatorIds));
    return GENERATORS.filter((g) => fromClass.has(g.id) || g.id === initialGenerator);
  }, [classLevel, initialGenerator]);
  const [genId, setGenId] = useState(initialGenerator ?? ids[0]?.id ?? GENERATORS[0]?.id ?? '');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e6));
  const [manual, setManual] = useState<Difficulty | 'auto'>('auto');
  const gen = getGenerator(genId);
  const difficulty = manual === 'auto' ? recommendDifficulty(attempts, genId) : manual;
  const question = useMemo(() => gen?.generate(seed, difficulty) ?? null, [gen, seed, difficulty]);

  return (
    <div className="max-w-3xl space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">Topic
          <select value={genId} onChange={(e) => setGenId(e.target.value)} className="ml-2 rounded border bg-white px-2 py-1 dark:bg-slate-800">
            {ids.map((g) => <option key={g.id} value={g.id}>{g.label} — {g.topic}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Difficulty
          <select value={manual} onChange={(e) => setManual(e.target.value === 'auto' ? 'auto' : (Number(e.target.value) as Difficulty))} className="ml-2 rounded border bg-white px-2 py-1 dark:bg-slate-800">
            <option value="auto">Adaptive (currently {difficulty})</option><option value={1}>1 – easy</option><option value={2}>2 – medium</option><option value={3}>3 – hard</option>
          </select>
        </label>
        <button type="button" className="rounded border px-3 py-1" onClick={() => setSeed(Math.floor(Math.random() * 1e6))}>Next question</button>
      </div>
      {question && <QuestionCard key={question.id} q={question} onResult={(ok, h) => recordAttempt({ questionId: question.id, generatorId: question.generatorId, isCorrect: ok, hintsUsed: h, at: Date.now() })} />}
    </div>
  );
}

const EXAM_SECONDS = 15 * 60;
const EXAM_SIZE = 8;

function Exam() {
  const classLevel = useSettings((s) => s.classLevel);
  const { recordAttempt } = useProgress();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, boolean> | null>(null);
  const [left, setLeft] = useState(EXAM_SECONDS);
  const submitRef = useRef<() => void>(() => undefined);

  const start = (): void => {
    const pool = [...new Set(chaptersForClass(classLevel).flatMap((c) => c.generatorIds))];
    const base = Math.floor(Math.random() * 1e6);
    const qs = Array.from({ length: Math.min(EXAM_SIZE, Math.max(pool.length, 1) * 2) }, (_, i) => getGenerator(pool[i % pool.length] as string)?.generate(base + i, (1 + (i % 3)) as Difficulty)).filter((q): q is Question => Boolean(q));
    setQuestions(qs); setAnswers({}); setResults(null); setLeft(EXAM_SECONDS);
  };

  submitRef.current = () => {
    if (!questions || results) return;
    const r: Record<string, boolean> = {};
    questions.forEach((q) => {
      const ok = validateAnswer(q, answers[q.id] ?? '').isCorrect;
      r[q.id] = ok;
      recordAttempt({ questionId: q.id, generatorId: q.generatorId, isCorrect: ok, hintsUsed: 0, at: Date.now() });
    });
    setResults(r);
  };

  const running = questions !== null && results === null;
  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t); // cleanup: no leaked timers
  }, [running]);
  useEffect(() => { if (running && left <= 0) submitRef.current(); }, [left, running]);

  if (!questions) {
    return (
      <div className="max-w-xl space-y-3">
        <p>Timed exam for Class {classLevel}: {EXAM_SIZE} questions drawn from this class's chapters, {EXAM_SECONDS / 60} minutes. No hints during the exam; full solutions are available afterwards.</p>
        <button type="button" onClick={start} className="rounded bg-indigo-600 px-5 py-2 text-white">Start exam</button>
      </div>
    );
  }
  const score = results ? Object.values(results).filter(Boolean).length : 0;
  const mm = String(Math.max(0, Math.floor(left / 60))).padStart(2, '0');
  const ss = String(Math.max(0, left % 60)).padStart(2, '0');

  return (
    <div className="max-w-3xl space-y-3">
      {results ? <Notice>Score: <strong>{score} / {questions.length}</strong> ({Math.round((score / questions.length) * 100)}%). Results were saved to your history.</Notice>
        : <p role="timer" className="text-lg font-semibold tabular-nums" aria-live="off">Time left: {mm}:{ss}</p>}
      {questions.map((q, i) => (
        <div key={q.id} className={`rounded-lg border p-3 ${results ? (results[q.id] ? 'border-emerald-500' : 'border-red-500') : 'border-slate-300 dark:border-slate-600'}`}>
          <p className="mb-2"><strong>Q{i + 1}. </strong><RichText text={q.prompt} /></p>
          {q.kind === 'mcq' ? (
            <fieldset disabled={!!results} className="space-y-1"><legend className="sr-only">Options</legend>
              {q.options?.map((o, k) => <label key={k} className="flex items-center gap-2"><input type="radio" name={q.id} checked={answers[q.id] === String(k)} onChange={() => setAnswers((a) => ({ ...a, [q.id]: String(k) }))} />{o}</label>)}
            </fieldset>
          ) : (
            <input aria-label={`Answer to question ${i + 1}`} disabled={!!results} value={answers[q.id] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} className="rounded border px-2 py-1 dark:bg-slate-900" />
          )}
          {results && <ol className="mt-2 list-decimal pl-6 text-sm">{q.explanation.map((e, k) => <li key={k}><RichText text={e} /></li>)}</ol>}
        </div>
      ))}
      {results ? <button type="button" onClick={() => setQuestions(null)} className="rounded border px-4 py-2">New exam</button>
        : <button type="button" onClick={() => submitRef.current()} className="rounded bg-indigo-600 px-5 py-2 text-white">Submit exam</button>}
    </div>
  );
}

export default function PracticeView() {
  const route = useSettings((s) => s.route);
  const [tab, setTab] = useState<'topic' | 'exam'>('topic');
  return (
    <div>
      <h2 className="mb-3 text-3xl font-bold">Practice</h2>
      <div className="mb-4 flex gap-2" role="tablist">
        {(['topic', 'exam'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`rounded px-4 py-1.5 ${tab === t ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>{t === 'topic' ? 'Topic practice' : 'Timed exam'}</button>)}
      </div>
      {tab === 'topic' ? <TopicPractice key={route.generatorId ?? 'none'} initialGenerator={route.generatorId} /> : <Exam />}
    </div>
  );
}
