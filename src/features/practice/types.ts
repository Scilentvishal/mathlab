export type Difficulty = 1 | 2 | 3;

export type QuestionKind = 'numeric' | 'mcq' | 'fill';

export interface Question {
  readonly id: string;
  readonly generatorId: string;
  readonly kind: QuestionKind;
  readonly difficulty: Difficulty;
  /** Prompt text; `$…$` marks KaTeX. */
  readonly prompt: string;
  /** Canonical answer: number for numeric, option index for mcq, number|string for fill. */
  readonly answer: number | string;
  /** Absolute tolerance for numeric answers. */
  readonly tolerance: number;
  readonly options?: readonly string[];
  /** Progressive hints; revealed one at a time. */
  readonly hints: readonly string[];
  /** Worked solution revealed only after an attempt. */
  readonly explanation: readonly string[];
}

export interface GeneratorMeta {
  readonly id: string;
  readonly label: string;
  readonly topic: string;
}

export interface QuestionGenerator extends GeneratorMeta {
  generate(seed: number, difficulty: Difficulty): Question;
}

export interface Attempt {
  readonly questionId: string;
  readonly generatorId: string;
  readonly isCorrect: boolean;
  readonly hintsUsed: number;
  readonly at: number;
}

export interface ValidationResult {
  readonly isCorrect: boolean;
  readonly feedback: string;
}
