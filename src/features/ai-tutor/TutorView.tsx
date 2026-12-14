import { useState } from 'react';
import { Notice } from '@/components/Layout';
import { DEFAULT_TUTOR, type TutorReply } from './tutor';
import { useSettings } from '@/store/stores';

export default function TutorView() {
  const { classLevel, route, navigate } = useSettings();
  const [q, setQ] = useState('');
  const [reply, setReply] = useState<TutorReply | null>(null);
  const [busy, setBusy] = useState(false);

  const ask = async (): Promise<void> => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      setReply(await DEFAULT_TUTOR.ask({ classLevel, studentLevel: 'intermediate', ...(route.lessonId ? { lessonId: route.lessonId } : {}), ...(route.chapterId ? { chapterId: route.chapterId } : {}) }, q));
    } finally { setBusy(false); }
  };

  return (
    <div className="max-w-3xl space-y-3">
      <h2 className="text-3xl font-bold">Tutor</h2>
      <Notice tone="warn"><strong>No AI is connected.</strong> This panel is a {DEFAULT_TUTOR.label}: it searches MathLab's curated lessons and theorems. It does not generate answers. A generative AI tutor needs a secure backend (planned; see docs/ARCHITECTURE.md) — API keys are never stored in this app.</Notice>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void ask(); }}>
        <label htmlFor="tq" className="sr-only">Your question</label>
        <input id="tq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. how do I know if a triangle is right-angled?" className="min-w-0 flex-1 rounded border bg-white px-3 py-2 dark:bg-slate-900" />
        <button type="submit" disabled={busy} className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">Search lessons</button>
      </form>
      {reply && (
        <div role="status" className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-slate-600 dark:text-slate-300">Source: curated offline search (not AI)</p>
          <p>{reply.text}</p>
          <ul className="space-y-1">{reply.links.map((l) => (
            <li key={`${l.kind}-${l.id}`}>
              <button type="button" className="text-left underline" onClick={() => navigate(l.lessonId ? { view: 'learn', lessonId: l.lessonId } : l.kind === 'chapter' ? { view: 'learn', chapterId: l.id } : { view: 'theorems' })}>{l.title}</button>
              <span className="ml-2 text-xs text-slate-600 dark:text-slate-300">{l.subtitle}</span>
            </li>))}</ul>
        </div>
      )}
    </div>
  );
}
