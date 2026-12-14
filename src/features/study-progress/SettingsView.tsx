import { useState } from 'react';
import { Notice } from '@/components/Layout';
import { BOARDS } from '@/curriculum/boards/boards';
import { LANGUAGES } from '@/curriculum/schema';
import { TRANSLATION_COVERAGE, translate } from '@/i18n/translations';
import { detectPlatform } from '@/services/platform';
import { useProgress, useSettings } from '@/store/stores';

export default function SettingsView() {
  const { theme, setTheme, language, setLanguage, boardId, setBoard } = useSettings();
  const resetProgress = useProgress((s) => s.reset);
  const [confirm, setConfirm] = useState(false);
  const platform = detectPlatform();

  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-3xl font-bold">Settings</h2>
      <section className="space-y-2">
        <label className="flex items-center gap-3">{translate(language, 'common.theme')}
          <select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark')} className="rounded border bg-white px-2 py-1 dark:bg-slate-800">
            <option value="light">{translate(language, 'common.light')}</option><option value="dark">{translate(language, 'common.dark')}</option>
          </select></label>
        <label className="flex items-center gap-3">{translate(language, 'common.language')}
          <select value={language} onChange={(e) => setLanguage(e.target.value as (typeof LANGUAGES)[number])} className="rounded border bg-white px-2 py-1 dark:bg-slate-800">
            {LANGUAGES.map((l) => <option key={l} value={l}>{TRANSLATION_COVERAGE[l].label}</option>)}</select></label>
        <label className="flex items-center gap-3">{translate(language, 'common.board')}
          <select value={boardId} onChange={(e) => setBoard(e.target.value)} className="rounded border bg-white px-2 py-1 dark:bg-slate-800">
            {BOARDS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      </section>
      <section>
        <h3 className="mb-1 text-xl font-semibold">Translation status</h3>
        <table className="w-full text-left text-sm"><thead><tr><th>Language</th><th>Interface</th><th>Lessons</th></tr></thead>
          <tbody>{LANGUAGES.map((l) => <tr key={l} className="border-t border-slate-300 dark:border-slate-600"><td className="py-1">{TRANSLATION_COVERAGE[l].label}</td><td>{TRANSLATION_COVERAGE[l].ui}</td><td>{TRANSLATION_COVERAGE[l].lessons}</td></tr>)}</tbody></table>
        <p className="mt-1 text-xs">Hindi and Marathi interface labels are machine-assisted drafts and should be reviewed by a native speaker before release.</p>
      </section>
      <section>
        <h3 className="mb-1 text-xl font-semibold">About this edition</h3>
        <p className="text-sm">Edition: <strong>{platform.label}</strong>. Progress is stored locally on this device{platform.kind === 'desktop' ? ' (no network needed)' : ' in your browser'}.</p>
      </section>
      <section>
        <h3 className="mb-1 text-xl font-semibold">Your data</h3>
        {confirm ? (
          <Notice tone="warn">This permanently deletes your progress, notes and bookmarks on this device.
            <button type="button" className="ml-3 rounded bg-red-600 px-3 py-1 text-white" onClick={() => { resetProgress(); setConfirm(false); }}>Yes, delete</button>
            <button type="button" className="ml-2 rounded border px-3 py-1" onClick={() => setConfirm(false)}>Cancel</button></Notice>
        ) : <button type="button" className="rounded border border-red-500 px-3 py-1 text-red-700 dark:text-red-400" onClick={() => setConfirm(true)}>Reset all progress…</button>}
      </section>
    </div>
  );
}
