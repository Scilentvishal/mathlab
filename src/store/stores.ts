import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { LocalStorageAdapter } from '@/core/storage/storageAdapter';
import type { Attempt } from '@/features/practice/types';
import { DEFAULT_BOARD_ID } from '@/curriculum/boards/boards';
import type { ClassLevel, Language } from '@/curriculum/schema';

const adapter = new LocalStorageAdapter();
const storage = createJSONStorage(() => ({
  getItem: (k) => adapter.get(k),
  setItem: (k, v) => adapter.set(k, v),
  removeItem: (k) => adapter.remove(k),
}));

export type View = 'learn' | 'theorems' | 'solver' | 'practice' | 'progress' | 'study' | 'tutor' | 'settings';
export type Theme = 'light' | 'dark';

export interface Route {
  readonly view: View;
  readonly lessonId?: string;
  readonly chapterId?: string;
  readonly generatorId?: string;
}

interface SettingsState {
  classLevel: ClassLevel;
  boardId: string;
  language: Language;
  theme: Theme;
  route: Route;
  setClassLevel(level: ClassLevel): void;
  setBoard(id: string): void;
  setLanguage(lang: Language): void;
  setTheme(theme: Theme): void;
  navigate(route: Route): void;
}

/** Settings + last position (so the app can resume where the student left off). */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      classLevel: 10,
      boardId: DEFAULT_BOARD_ID,
      language: 'en',
      theme: typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      route: { view: 'learn' },
      setClassLevel: (classLevel) => set({ classLevel }),
      setBoard: (boardId) => set({ boardId }),
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      navigate: (route) => set({ route }),
    }),
    { name: 'settings', storage },
  ),
);

export interface Note { readonly id: string; readonly lessonId: string; readonly text: string; readonly at: number }

interface ProgressState {
  completedLessons: string[];
  bookmarks: string[];
  notes: Note[];
  attempts: Attempt[];
  formulaCollection: string[]; // "lessonId:index"
  lastLessonId: string | null;
  toggleCompleted(id: string): void;
  toggleBookmark(id: string): void;
  addNote(lessonId: string, text: string): void;
  removeNote(id: string): void;
  recordAttempt(a: Attempt): void;
  toggleFormula(key: string): void;
  setLastLesson(id: string): void;
  reset(): void;
}

const toggle = (list: readonly string[], id: string): string[] => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const MAX_ATTEMPTS = 2000;

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      completedLessons: [], bookmarks: [], notes: [], attempts: [], formulaCollection: [], lastLessonId: null,
      toggleCompleted: (id) => set((s) => ({ completedLessons: toggle(s.completedLessons, id) })),
      toggleBookmark: (id) => set((s) => ({ bookmarks: toggle(s.bookmarks, id) })),
      addNote: (lessonId, text) => set((s) => ({ notes: [...s.notes, { id: `${Date.now()}-${s.notes.length}`, lessonId, text, at: Date.now() }] })),
      removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
      recordAttempt: (a) => set((s) => ({ attempts: [...s.attempts, a].slice(-MAX_ATTEMPTS) })),
      toggleFormula: (key) => set((s) => ({ formulaCollection: toggle(s.formulaCollection, key) })),
      setLastLesson: (id) => set({ lastLessonId: id }),
      reset: () => set({ completedLessons: [], bookmarks: [], notes: [], attempts: [], formulaCollection: [], lastLessonId: null }),
    }),
    { name: 'progress', storage },
  ),
);
