import { MathError, MathErrorCode } from '@/core/errors';
import type { Attempt, Question, ValidationResult } from './types';

/** Accepts integers, decimals and simple fractions such as "3/4" or "-7/2". */
export function parseNumericInput(raw: string): number {
  const text = raw.trim().replace(/\s+/g, '');
  if (text === '') throw new MathError(MathErrorCode.INVALID_INPUT, 'Enter an answer.');
  const fraction = /^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/.exec(text);
  if (fraction) {
    const den = Number(fraction[2]);
    if (den === 0) throw new MathError(MathErrorCode.DIVISION_BY_ZERO, 'Denominator cannot be 0.');
    return Number(fraction[1]) / den;
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(text)) throw new MathError(MathErrorCode.PARSE, 'Enter a number such as 12, -3.5 or 3/4.');
  return Number(text);
}

/** Deterministic answer validation (no AI involved). */
export function validateAnswer(question: Question, response: string | number): ValidationResult {
  try {
    if (question.kind === 'mcq') {
      const ok = Number(response) === question.answer;
      return { isCorrect: ok, feedback: ok ? 'Correct!' : 'Not quite. Re-check the discriminant or definition, then try again.' };
    }
    if (question.kind === 'fill') {
      const ok = String(response).trim().toLowerCase() === String(question.answer).trim().toLowerCase();
      return { isCorrect: ok, feedback: ok ? 'Correct!' : 'Not quite.' };
    }
    const value = typeof response === 'number' ? response : parseNumericInput(response);
    const ok = Math.abs(value - Number(question.answer)) <= question.tolerance + 1e-9;
    return { isCorrect: ok, feedback: ok ? 'Correct!' : 'Not quite. Use a hint or review the steps.' };
  } catch (e) {
    return { isCorrect: false, feedback: e instanceof MathError ? e.message : 'Invalid answer.' };
  }
}

export interface TopicStat {
  readonly generatorId: string;
  readonly attempts: number;
  readonly correct: number;
  readonly accuracy: number;
}

export function topicStats(attempts: readonly Attempt[]): TopicStat[] {
  const map = new Map<string, { attempts: number; correct: number }>();
  attempts.forEach((a) => {
    const cur = map.get(a.generatorId) ?? { attempts: 0, correct: 0 };
    cur.attempts += 1;
    if (a.isCorrect) cur.correct += 1;
    map.set(a.generatorId, cur);
  });
  return [...map.entries()].map(([generatorId, s]) => ({ generatorId, ...s, accuracy: s.correct / s.attempts }));
}

/** Weak topics: at least `minAttempts` tries and accuracy below `threshold`. Weakest first. */
export function weakTopics(attempts: readonly Attempt[], minAttempts = 3, threshold = 0.6): TopicStat[] {
  return topicStats(attempts)
    .filter((s) => s.attempts >= minAttempts && s.accuracy < threshold)
    .sort((a, b) => a.accuracy - b.accuracy);
}

/** Next difficulty from recent performance on a generator: adaptive but bounded. */
export function recommendDifficulty(attempts: readonly Attempt[], generatorId: string): 1 | 2 | 3 {
  const recent = attempts.filter((a) => a.generatorId === generatorId).slice(-5);
  if (recent.length < 3) return 1;
  const acc = recent.filter((a) => a.isCorrect).length / recent.length;
  return acc >= 0.8 ? 3 : acc >= 0.5 ? 2 : 1;
}
