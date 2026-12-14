import { CHAPTERS } from '@/curriculum/chapters';
import { LESSON_INDEX } from '@/curriculum/lessonRegistry';
import { THEOREM_LIBRARY } from '@/modules/theorems/theoremLibrary';

export type SearchKind = 'chapter' | 'lesson' | 'theorem';

export interface SearchResult {
  readonly kind: SearchKind;
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly score: number;
  readonly lessonId?: string;
  readonly chapterId?: string;
}

interface Doc { kind: SearchKind; id: string; title: string; subtitle: string; text: string; lessonId?: string; chapterId?: string }

const DOCS: readonly Doc[] = [
  ...CHAPTERS.map((c): Doc => ({ kind: 'chapter', id: c.id, title: c.title, subtitle: `Class ${c.classLevel} chapter`, text: `${c.title} ${c.strand}`, chapterId: c.id, ...(c.lessonIds[0] ? { lessonId: c.lessonIds[0] } : {}) })),
  ...LESSON_INDEX.map((l): Doc => ({ kind: 'lesson', id: l.id, title: l.title, subtitle: `${l.kind === 'theorem' ? 'Theorem lesson' : 'Lesson'} · Class ${l.classLevels.join(', ')}`, text: `${l.title} ${l.keywords.join(' ')}`, lessonId: l.id })),
  ...THEOREM_LIBRARY.map((t): Doc => ({ kind: 'theorem', id: t.id, title: t.name, subtitle: 'Theorem', text: `${t.name} ${t.statement} ${t.application}`, ...(t.lessonId ? { lessonId: t.lessonId } : {}) })),
];

/** Case-insensitive token search; title hits are weighted higher. All tokens must match. */
export function search(query: string, limit = 12): SearchResult[] {
  const tokens = query.toLowerCase().split(/\s+/).filter((t) => t.length > 0);
  if (tokens.length === 0) return [];
  const out: SearchResult[] = [];
  for (const d of DOCS) {
    const title = d.title.toLowerCase();
    const text = d.text.toLowerCase();
    let score = 0;
    let all = true;
    for (const t of tokens) {
      if (title.includes(t)) score += title.startsWith(t) ? 6 : 4;
      else if (text.includes(t)) score += 1;
      else { all = false; break; }
    }
    if (all) out.push({ kind: d.kind, id: d.id, title: d.title, subtitle: d.subtitle, score, ...(d.lessonId ? { lessonId: d.lessonId } : {}), ...(d.chapterId ? { chapterId: d.chapterId } : {}) });
  }
  return out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
