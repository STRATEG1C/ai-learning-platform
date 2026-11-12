import { describe, expect, it } from 'vitest';
import {
  completeBoss,
  courseProgress,
  currentLessonId,
  EMPTY_PROGRESS,
  lessonStatus,
  lessonStatuses,
  lessonXp,
  levelInfo,
  quizOutcome,
  recordQuizAttempt,
  sectionProgress,
  totalXp,
  type ProgressState,
} from './progress';
import type { LessonMeta, Section } from './types';

const NOW = new Date('2026-11-12T10:00:00.000Z');
const LATER = new Date('2026-11-13T10:00:00.000Z');

function lesson(id: string, sectionId: string, type: 'lesson' | 'boss' = 'lesson', xp = 50) {
  return {
    id,
    slug: id,
    sectionId,
    order: type === 'boss' ? 99 : Number(id.split('.')[1]),
    type,
    xp,
    durationMin: 10,
    status: 'ready',
    title: id,
    summary: '',
    isFallback: false,
  } satisfies LessonMeta;
}

const L1 = lesson('1.01', 'a');
const L2 = lesson('1.02', 'a');
const L3 = lesson('1.03', 'a');
const B1 = lesson('1.B', 'a', 'boss', 250);
const M1 = lesson('2.01', 'b');
const LESSONS = [L1, L2, L3, B1, M1];
const SECTION_A = { id: 'a' } as Section;

const withQuiz = (p: ProgressState, id: string, correct: number, total = 3) =>
  recordQuizAttempt(p, id, { correct, total }, NOW);

describe('recordQuizAttempt', () => {
  it('stores the result with the date', () => {
    const p = withQuiz(EMPTY_PROGRESS, '1.01', 2);
    expect(p.quiz['1.01']).toEqual({ correct: 2, total: 3, at: NOW.toISOString() });
  });

  it('always replaces the saved result, even with a lower score', () => {
    const perfect = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    const worse = recordQuizAttempt(perfect, '1.01', { correct: 1, total: 3 }, LATER);
    expect(worse.quiz['1.01']).toEqual({ correct: 1, total: 3, at: LATER.toISOString() });
  });

  it('does not mutate its input', () => {
    const before = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    const snapshot = JSON.stringify(before);
    recordQuizAttempt(before, '1.01', { correct: 0, total: 3 }, LATER);
    recordQuizAttempt(before, '1.02', { correct: 0, total: 3 }, LATER);
    expect(JSON.stringify(before)).toBe(snapshot);
    expect(EMPTY_PROGRESS).toEqual({ version: 1, quiz: {}, bosses: {} });
  });
});

describe('completeBoss', () => {
  it('records the completion date', () => {
    expect(completeBoss(EMPTY_PROGRESS, '1.B', NOW).bosses['1.B']).toEqual({
      completedAt: NOW.toISOString(),
    });
  });

  it('is a no-op the second time and keeps the first date', () => {
    const once = completeBoss(EMPTY_PROGRESS, '1.B', NOW);
    const twice = completeBoss(once, '1.B', LATER);
    expect(twice).toBe(once);
    expect(twice.bosses['1.B']?.completedAt).toBe(NOW.toISOString());
  });

  it('does not mutate its input', () => {
    completeBoss(EMPTY_PROGRESS, '1.B', NOW);
    expect(EMPTY_PROGRESS.bosses).toEqual({});
  });
});

describe('lessonStatus', () => {
  it('is new, in-progress or completed for a regular lesson', () => {
    expect(lessonStatus(L1, EMPTY_PROGRESS)).toBe('new');
    expect(lessonStatus(L1, withQuiz(EMPTY_PROGRESS, '1.01', 0))).toBe('in-progress');
    expect(lessonStatus(L1, withQuiz(EMPTY_PROGRESS, '1.01', 2))).toBe('in-progress');
    expect(lessonStatus(L1, withQuiz(EMPTY_PROGRESS, '1.01', 3))).toBe('completed');
  });

  it('turns a completed lesson back into in-progress after a worse retry', () => {
    const done = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    expect(lessonStatus(L1, done)).toBe('completed');
    expect(lessonStatus(L1, withQuiz(done, '1.01', 1))).toBe('in-progress');
  });

  it('is new or completed for a boss level', () => {
    expect(lessonStatus(B1, EMPTY_PROGRESS)).toBe('new');
    expect(lessonStatus(B1, completeBoss(EMPTY_PROGRESS, '1.B', NOW))).toBe('completed');
  });

  it('treats a result with total 0 as no result', () => {
    expect(lessonStatus(L1, withQuiz(EMPTY_PROGRESS, '1.01', 0, 0))).toBe('new');
  });

  it('builds a map for all lessons', () => {
    const p = completeBoss(withQuiz(EMPTY_PROGRESS, '1.01', 3), '1.B', NOW);
    expect([...lessonStatuses(LESSONS, p)]).toEqual([
      ['1.01', 'completed'],
      ['1.02', 'new'],
      ['1.03', 'new'],
      ['1.B', 'completed'],
      ['2.01', 'new'],
    ]);
  });
});

describe('currentLessonId', () => {
  it('is the first lesson when nothing is done', () => {
    expect(currentLessonId(LESSONS, EMPTY_PROGRESS)).toBe('1.01');
  });

  it('skips completed lessons, with gaps (1 and 3 completed → 2 is current)', () => {
    const p = withQuiz(withQuiz(EMPTY_PROGRESS, '1.01', 3), '1.03', 3);
    expect(currentLessonId(LESSONS, p)).toBe('1.02');
  });

  it('counts an in-progress lesson as current', () => {
    expect(currentLessonId(LESSONS, withQuiz(EMPTY_PROGRESS, '1.01', 2))).toBe('1.01');
  });

  it('is null when everything is done', () => {
    let p = EMPTY_PROGRESS;
    for (const l of [L1, L2, L3, M1]) p = withQuiz(p, l.id, 3);
    p = completeBoss(p, '1.B', NOW);
    expect(currentLessonId(LESSONS, p)).toBeNull();
  });

  it('is null for an empty course', () => {
    expect(currentLessonId([], EMPTY_PROGRESS)).toBeNull();
  });
});

describe('lessonXp and totalXp', () => {
  it('gives the full XP for a perfect quiz and none without one', () => {
    expect(lessonXp(L1, EMPTY_PROGRESS)).toBe(0);
    expect(lessonXp(L1, withQuiz(EMPTY_PROGRESS, '1.01', 3))).toBe(50);
  });

  it('rounds partial XP (1 of 3 of 50 → 17, 2 of 3 → 33)', () => {
    expect(lessonXp(L1, withQuiz(EMPTY_PROGRESS, '1.01', 1))).toBe(17);
    expect(lessonXp(L1, withQuiz(EMPTY_PROGRESS, '1.01', 2))).toBe(33);
  });

  it('follows the latest result, so XP can go down', () => {
    const perfect = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    expect(lessonXp(L1, withQuiz(perfect, '1.01', 1))).toBe(17);
  });

  it('ignores a result with total 0', () => {
    expect(lessonXp(L1, withQuiz(EMPTY_PROGRESS, '1.01', 0, 0))).toBe(0);
  });

  it('gives a boss its XP once completed', () => {
    expect(lessonXp(B1, EMPTY_PROGRESS)).toBe(0);
    expect(lessonXp(B1, completeBoss(EMPTY_PROGRESS, '1.B', NOW))).toBe(250);
  });

  it('sums XP and ignores ids that are not in the course', () => {
    let p = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    p = withQuiz(p, '1.02', 1);
    p = completeBoss(p, '1.B', NOW);
    p = withQuiz(p, '9.99', 3);
    p = completeBoss(p, '9.B', NOW);
    expect(totalXp(LESSONS, p)).toBe(50 + 17 + 250);
  });
});

describe('levelInfo', () => {
  it.each([
    [0, 1, 0, 100],
    [99, 1, 0, 100],
    [100, 2, 100, 400],
    [399, 2, 100, 400],
    [400, 3, 400, 900],
    [10_000, 11, 10_000, 12_100],
  ])('at %i XP', (xp, level, start, next) => {
    const info = levelInfo(xp);
    expect(info).toMatchObject({ level, levelStartXp: start, nextLevelXp: next });
  });

  it('gives the fraction through the level', () => {
    expect(levelInfo(0).fraction).toBe(0);
    expect(levelInfo(50).fraction).toBe(0.5);
    expect(levelInfo(250).fraction).toBe(0.5);
    expect(levelInfo(10_000).fraction).toBe(0);
    expect(levelInfo(399).fraction).toBeLessThan(1);
  });

  it('treats negative XP as 0', () => {
    expect(levelInfo(-5)).toMatchObject({ level: 1, fraction: 0 });
  });
});

describe('courseProgress and sectionProgress', () => {
  const p = withQuiz(withQuiz(EMPTY_PROGRESS, '1.01', 3), '1.02', 2);

  it('counts completed lessons in the whole course', () => {
    expect(courseProgress(LESSONS, p)).toEqual({ completed: 1, total: 5 });
    expect(courseProgress([], p)).toEqual({ completed: 0, total: 0 });
  });

  it('counts completed lessons in one section', () => {
    expect(sectionProgress(SECTION_A, LESSONS, p)).toEqual({ completed: 1, total: 4 });
    expect(sectionProgress({ id: 'b' } as Section, LESSONS, p)).toEqual({
      completed: 0,
      total: 1,
    });
  });
});

describe('quizOutcome', () => {
  it('describes a first attempt', () => {
    const after = withQuiz(EMPTY_PROGRESS, '1.01', 2);
    expect(quizOutcome(L1, EMPTY_PROGRESS, after)).toEqual({
      xpBefore: 0,
      xpAfter: 33,
      maxXp: 50,
      previous: null,
      completed: false,
    });
  });

  it('describes a worse retry of a completed lesson', () => {
    const before = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    const after = withQuiz(before, '1.01', 1);
    expect(quizOutcome(L1, before, after)).toEqual({
      xpBefore: 50,
      xpAfter: 17,
      maxXp: 50,
      previous: { correct: 3, total: 3 },
      completed: false,
    });
  });

  it('ignores an invalid earlier record', () => {
    const before = withQuiz(EMPTY_PROGRESS, '1.01', 0, 0);
    expect(quizOutcome(L1, before, withQuiz(before, '1.01', 3)).previous).toBeNull();
  });
});
