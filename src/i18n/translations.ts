import type { Language } from '@/curriculum/schema';

export type TranslationKey =
  | 'app.tagline' | 'nav.learn' | 'nav.theorems' | 'nav.solver' | 'nav.practice' | 'nav.progress' | 'nav.study' | 'nav.tutor' | 'nav.settings'
  | 'common.class' | 'common.board' | 'common.search' | 'common.language' | 'common.theme' | 'common.light' | 'common.dark'
  | 'learn.chapters' | 'learn.noLesson' | 'learn.markComplete' | 'learn.completed' | 'learn.bookmark' | 'learn.bookmarked'
  | 'solver.title' | 'solver.solve' | 'practice.check' | 'practice.hint' | 'practice.next' | 'i18n.contentNotice';

type Dictionary = Record<TranslationKey, string>;

const en: Dictionary = {
  'app.tagline': 'Understand what mathematics is, why it matters and how it is used.',
  'nav.learn': 'Learn', 'nav.theorems': 'Theorems', 'nav.solver': 'Solver', 'nav.practice': 'Practice', 'nav.progress': 'Progress',
  'nav.study': 'Study tools', 'nav.tutor': 'Tutor', 'nav.settings': 'Settings',
  'common.class': 'Class', 'common.board': 'Board', 'common.search': 'Search topics, theorems, formulas…', 'common.language': 'Language',
  'common.theme': 'Theme', 'common.light': 'Light', 'common.dark': 'Dark',
  'learn.chapters': 'Chapters', 'learn.noLesson': 'No interactive lesson is available for this chapter yet. You can still practise it if exercises exist.',
  'learn.markComplete': 'Mark as completed', 'learn.completed': 'Completed', 'learn.bookmark': 'Bookmark', 'learn.bookmarked': 'Bookmarked',
  'solver.title': 'Step-by-step equation solver', 'solver.solve': 'Solve',
  'practice.check': 'Check answer', 'practice.hint': 'Show hint', 'practice.next': 'Next question',
  'i18n.contentNotice': 'Lesson content is currently available in English only.',
};

const hi: Dictionary = {
  'app.tagline': 'समझें कि गणित क्या है, क्यों ज़रूरी है और कहाँ काम आता है।',
  'nav.learn': 'सीखें', 'nav.theorems': 'प्रमेय', 'nav.solver': 'हल करें', 'nav.practice': 'अभ्यास', 'nav.progress': 'प्रगति',
  'nav.study': 'अध्ययन उपकरण', 'nav.tutor': 'ट्यूटर', 'nav.settings': 'सेटिंग्स',
  'common.class': 'कक्षा', 'common.board': 'बोर्ड', 'common.search': 'विषय, प्रमेय, सूत्र खोजें…', 'common.language': 'भाषा',
  'common.theme': 'थीम', 'common.light': 'हल्का', 'common.dark': 'गहरा',
  'learn.chapters': 'अध्याय', 'learn.noLesson': 'इस अध्याय के लिए अभी इंटरैक्टिव पाठ उपलब्ध नहीं है।',
  'learn.markComplete': 'पूर्ण चिह्नित करें', 'learn.completed': 'पूर्ण', 'learn.bookmark': 'बुकमार्क', 'learn.bookmarked': 'बुकमार्क किया',
  'solver.title': 'चरण-दर-चरण समीकरण हल', 'solver.solve': 'हल करें',
  'practice.check': 'उत्तर जाँचें', 'practice.hint': 'संकेत दिखाएँ', 'practice.next': 'अगला प्रश्न',
  'i18n.contentNotice': 'पाठ सामग्री अभी केवल अंग्रेज़ी में उपलब्ध है।',
};

const mr: Dictionary = {
  'app.tagline': 'गणित म्हणजे काय, ते का महत्त्वाचे आहे आणि कुठे वापरले जाते ते समजून घ्या.',
  'nav.learn': 'शिका', 'nav.theorems': 'प्रमेये', 'nav.solver': 'सोडवा', 'nav.practice': 'सराव', 'nav.progress': 'प्रगती',
  'nav.study': 'अभ्यास साधने', 'nav.tutor': 'ट्यूटर', 'nav.settings': 'सेटिंग्ज',
  'common.class': 'इयत्ता', 'common.board': 'मंडळ', 'common.search': 'विषय, प्रमेये, सूत्रे शोधा…', 'common.language': 'भाषा',
  'common.theme': 'थीम', 'common.light': 'फिकट', 'common.dark': 'गडद',
  'learn.chapters': 'पाठ', 'learn.noLesson': 'या पाठासाठी अद्याप परस्परसंवादी धडा उपलब्ध नाही.',
  'learn.markComplete': 'पूर्ण म्हणून चिन्हांकित करा', 'learn.completed': 'पूर्ण', 'learn.bookmark': 'बुकमार्क', 'learn.bookmarked': 'बुकमार्क केले',
  'solver.title': 'टप्प्याटप्प्याने समीकरण सोडवा', 'solver.solve': 'सोडवा',
  'practice.check': 'उत्तर तपासा', 'practice.hint': 'सूचना दाखवा', 'practice.next': 'पुढील प्रश्न',
  'i18n.contentNotice': 'धड्यांचा मजकूर सध्या फक्त इंग्रजीत उपलब्ध आहे.',
};

export const DICTIONARIES: Record<Language, Dictionary> = { en, hi, mr };

/** Which parts of the product are translated, shown in Settings. Keep in sync with reality. */
export const TRANSLATION_COVERAGE: Record<Language, { label: string; ui: 'complete' | 'partial'; lessons: 'none' | 'complete' }> = {
  en: { label: 'English', ui: 'complete', lessons: 'complete' },
  hi: { label: 'हिन्दी (Hindi)', ui: 'partial', lessons: 'none' },
  mr: { label: 'मराठी (Marathi)', ui: 'partial', lessons: 'none' },
};

export function translate(lang: Language, key: TranslationKey): string {
  return DICTIONARIES[lang][key] ?? DICTIONARIES.en[key];
}
