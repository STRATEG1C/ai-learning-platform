import { describe, expect, it } from 'vitest';
import type { QuizOutcome } from '@/domain/progress';
import { resultMessage } from './resultMessage';

const outcome = (o: Partial<QuizOutcome>): QuizOutcome => ({
  xpBefore: 0,
  xpAfter: 0,
  maxXp: 50,
  previous: null,
  completed: false,
  becameCompleted: false,
  ...o,
});

describe('resultMessage', () => {
  it('perfect on a first attempt shows the XP gained', () => {
    expect(
      resultMessage({ correct: 3, total: 3 }, outcome({ xpAfter: 50, completed: true })),
    ).toEqual({
      key: 'perfect',
      values: { xp: 50 },
    });
  });

  it('perfect after a partial result shows the real difference', () => {
    const o = outcome({ xpBefore: 33, xpAfter: 50, previous: { correct: 2, total: 3 } });
    expect(resultMessage({ correct: 3, total: 3 }, o).values).toEqual({ xp: 17 });
  });

  it('perfect again says "still perfect"', () => {
    const o = outcome({ xpBefore: 50, xpAfter: 50, previous: { correct: 3, total: 3 } });
    expect(resultMessage({ correct: 3, total: 3 }, o).key).toBe('stillPerfect');
  });

  it('not perfect on a first attempt shows XP earned of the maximum', () => {
    expect(resultMessage({ correct: 2, total: 3 }, outcome({ xpAfter: 33 }))).toEqual({
      key: 'first',
      values: { xp: 33, max: 50 },
    });
  });

  it('a better result shows the gain', () => {
    const o = outcome({ xpBefore: 17, xpAfter: 33, previous: { correct: 1, total: 3 } });
    expect(resultMessage({ correct: 2, total: 3 }, o)).toEqual({
      key: 'better',
      values: { xp: 16 },
    });
  });

  it('the same result is reported as such', () => {
    const o = outcome({ xpBefore: 33, xpAfter: 33, previous: { correct: 2, total: 3 } });
    expect(resultMessage({ correct: 2, total: 3 }, o)).toEqual({
      key: 'same',
      values: { correct: 2, total: 3 },
    });
  });

  it('a worse result shows the loss, and a note when it was completed before', () => {
    const o = outcome({ xpBefore: 50, xpAfter: 17, previous: { correct: 3, total: 3 } });
    expect(resultMessage({ correct: 1, total: 3 }, o)).toEqual({
      key: 'worse',
      values: { correct: 1, total: 3, previousCorrect: 3, previousTotal: 3, xp: 33 },
      noteKey: 'noLongerCompleted',
    });
  });

  it('a worse result has no note when it was not completed before', () => {
    const o = outcome({ xpBefore: 33, xpAfter: 17, previous: { correct: 2, total: 3 } });
    expect(resultMessage({ correct: 1, total: 3 }, o).noteKey).toBeUndefined();
  });
});
