import { useState } from 'react';
import type { ClassLevel } from '@/curriculum/schema';
import { LAB_CATALOG, LAB_CATEGORIES, type LabId } from './types';

interface LabSidebarProps {
  readonly activeLab: LabId;
  readonly classFilter: ClassLevel | 'all';
  readonly onSelectLab: (id: LabId) => void;
}

export function LabSidebar({ activeLab, classFilter, onSelectLab }: LabSidebarProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const items = LAB_CATALOG.filter((item) => {
    const matchClass = classFilter === 'all' || item.classLevels.includes(classFilter);
    const matchText = !q || item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q);
    return matchClass && matchText;
  });

  return (
    <aside
      aria-label="3D Labs"
      className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800/90 bg-slate-950/90 backdrop-blur-md"
    >
      <div className="border-b border-slate-800 p-2.5">
        <label htmlFor="lab-search" className="sr-only">Filter 3D labs</label>
        <input
          id="lab-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 3D models…"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400"
        />
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-2.5">
        {LAB_CATEGORIES.map((cat) => {
          const catItems = items.filter((it) => it.category === cat.id);
          if (catItems.length === 0) return null;
          return (
            <section key={cat.id}>
              <h2 className="mb-1.5 px-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {cat.label}
              </h2>
              <ul className="space-y-1">
                {catItems.map((it) => {
                  const selected = it.id === activeLab;
                  return (
                    <li key={it.id}>
                      <button
                        type="button"
                        aria-current={selected ? 'true' : undefined}
                        onClick={() => onSelectLab(it.id)}
                        className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                          selected
                            ? 'border-cyan-400/70 bg-cyan-500/15 text-white shadow-[0_0_16px_rgba(34,211,238,0.15)]'
                            : 'border-transparent bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs font-semibold">
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: it.accent }}
                            />
                            {it.title}
                          </span>
                          <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                            C{it.classLevels[0]}
                          </span>
                        </div>
                        <p className="mt-0.5 pl-4 text-[11px] text-slate-400">{it.subtitle}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {items.length === 0 && (
          <p className="px-2 py-4 text-xs text-slate-400">No 3D labs match this filter.</p>
        )}
      </div>
    </aside>
  );
}
