import type { QuizOutcome } from '@/domain/progress';

export interface ResultMessage {
  /** i18n key under `lesson.quiz.outcome`. */
  key: string;
  values: Record<string, number>;
  /** An extra line, e.g. "This lesson is no longer completed". */
  noteKey?: string;
}

/** Chooses the message that tells the learner what their attempt changed (spec §4.1). */
export function resultMessage(
  result: { correct: number; total: number },
  outcome: QuizOutcome,
): ResultMessage {
  const { correct, total } = result;
  const { previous, xpBefore, xpAfter, maxXp } = outcome;
  const change = Math.abs(xpAfter - xpBefore);
  const wasPerfect = previous !== null && previous.correct === previous.total;

  if (correct === total) {
    return wasPerfect
      ? { key: 'stillPerfect', values: {} }
      : { key: 'perfect', values: { xp: change } };
  }
  if (!previous) {
    return { key: 'first', values: { xp: xpAfter, max: maxXp } };
  }
  // Compare the shares of correct answers: the number of questions may have changed.
  const now = correct * previous.total;
  const before = previous.correct * total;
  if (now === before) return { key: 'same', values: { correct, total } };
  if (now > before) return { key: 'better', values: { xp: change } };
  return {
    key: 'worse',
    values: {
      correct,
      total,
      previousCorrect: previous.correct,
      previousTotal: previous.total,
      xp: change,
    },
    ...(wasPerfect ? { noteKey: 'noLongerCompleted' } : {}),
  };
}
