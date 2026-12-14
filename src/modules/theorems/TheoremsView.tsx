import { useState } from 'react';
import { RichText, Tex } from '@/components/Math';
import { THEOREM_LIBRARY } from '@/modules/theorems/theoremLibrary';
import { useSettings } from '@/store/stores';

type Area = 'all' | 'geometry' | 'algebra' | 'probability' | 'calculus' | 'trigonometry';

export default function TheoremsView() {
  const [area, setArea] = useState<Area>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const navigate = useSettings((s) => s.navigate);
  const items = THEOREM_LIBRARY.filter((t) => area === 'all' || t.area === area);

  return (
    <div>
      <h2 className="mb-1 text-3xl font-bold">Theorem library</h2>
      <p className="mb-4 max-w-3xl text-sm text-slate-700 dark:text-slate-300">
        {THEOREM_LIBRARY.length} theorems with statements, conditions and proof ideas. Entries with an <em>Open full lesson</em> button include an interactive diagram and a complete proof; the others are reference summaries.
      </p>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by area">
        {(['all', 'geometry', 'algebra', 'trigonometry', 'calculus', 'probability'] as const).map((a) => (
          <button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(a)} className={`rounded-full px-3 py-1 text-sm capitalize ${area === a ? 'bg-indigo-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>{a}</button>
        ))}
      </div>
      <ul className="space-y-2">
        {items.map((t) => (
          <li key={t.id} className="rounded-lg border border-slate-300 dark:border-slate-600">
            <h3>
              <button type="button" aria-expanded={openId === t.id} onClick={() => setOpenId(openId === t.id ? null : t.id)} className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold">
                <span>{t.name}</span>
                <span className="text-xs font-normal text-slate-600 dark:text-slate-300">{t.area} · Class {t.classLevels.join(', ')} {openId === t.id ? '▲' : '▼'}</span>
              </button>
            </h3>
            {openId === t.id && (
              <div className="space-y-2 border-t border-slate-300 px-4 py-3 dark:border-slate-600">
                <p><strong>Statement. </strong>{t.statement}</p>
                <div className="overflow-x-auto rounded bg-slate-100 p-2 dark:bg-slate-800"><Tex latex={t.formula} display /></div>
                <div><strong>Conditions</strong><ul className="list-disc pl-6">{t.conditions.map((c) => <li key={c}>{c}</li>)}</ul></div>
                <p><strong>Proof idea. </strong><RichText text={t.proofIdea} /></p>
                <p><strong>Application. </strong>{t.application}</p>
                {t.lessonId
                  ? <button type="button" className="rounded bg-indigo-600 px-3 py-1.5 text-sm text-white" onClick={() => navigate({ view: 'learn', lessonId: t.lessonId as string })}>Open full lesson with interactive diagram</button>
                  : <p className="text-xs italic text-slate-600 dark:text-slate-300">Interactive diagram and full proof for this theorem are not yet implemented.</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
