import { search, type SearchResult } from '@/features/search/search';

/** Everything an AI tutor would be told about the student's situation. */
export interface TutorContext {
  readonly classLevel: number;
  readonly chapterId?: string;
  readonly lessonId?: string;
  readonly theoremId?: string;
  /** Serialised visualization state, e.g. { a: 3, b: 4 }. */
  readonly visualizationState?: Readonly<Record<string, number | string>>;
  readonly studentLevel: 'beginner' | 'intermediate' | 'advanced';
}

export interface TutorReply {
  /** Honest provenance label shown in the UI. */
  readonly source: 'curated-offline-search' | 'generative-ai';
  readonly text: string;
  readonly links: readonly SearchResult[];
}

export interface TutorProvider {
  readonly id: string;
  readonly label: string;
  readonly isGenerative: boolean;
  ask(context: TutorContext, question: string, signal?: AbortSignal): Promise<TutorReply>;
}

/**
 * Offline "tutor": keyword search over curated lessons. NOT generative AI.
 * A generative provider would call a backend proxy (API keys stay server-side) and must
 * re-verify any numeric result with src/core/mathematics before showing it (see docs/ARCHITECTURE.md).
 */
export class OfflineSearchTutor implements TutorProvider {
  readonly id = 'offline-search';
  readonly label = 'Curated offline search (not AI)';
  readonly isGenerative = false;

  async ask(_context: TutorContext, question: string): Promise<TutorReply> {
    const links = search(question, 6);
    return {
      source: 'curated-offline-search',
      text: links.length
        ? 'These curated lessons and theorems match your question. Open one and try the interactive diagram, then use the hints in Practice.'
        : 'No curated lesson matched. Try different keywords (for example "tangent", "discriminant", "probability").',
      links,
    };
  }
}

export const DEFAULT_TUTOR: TutorProvider = new OfflineSearchTutor();
