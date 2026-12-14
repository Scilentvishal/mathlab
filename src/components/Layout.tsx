import type { ReactNode } from 'react';

export function Readout({ rows }: { readonly rows: readonly { label: ReactNode; value: ReactNode; tone?: 'ok' | 'warn' | undefined }[] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800">
      {rows.map((r, i) => (
        <div key={i} className="contents">
          <dt className="text-slate-600 dark:text-slate-300">{r.label}</dt>
          <dd className={`font-mono tabular-nums ${r.tone === 'warn' ? 'text-red-600 dark:text-red-400' : r.tone === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function VizLayout({ children, controls }: { readonly children: ReactNode; readonly controls: ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div>{children}</div>
      <div className="space-y-3">{controls}</div>
    </div>
  );
}

export function Notice({ children, tone = 'info' }: { readonly children: ReactNode; readonly tone?: 'info' | 'warn' }) {
  return (
    <p role={tone === 'warn' ? 'alert' : 'note'} className={`rounded-md border px-3 py-2 text-sm ${tone === 'warn' ? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100' : 'border-sky-300 bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-sky-100'}`}>
      {children}
    </p>
  );
}

