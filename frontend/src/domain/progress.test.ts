import { describe, expect, it } from 'vitest';
import {
  completeBoss,
  overallProgress,
  currentLessonId,
  EMPTY_PROGRESS,
  lessonStatus,
  quizChanged,
  quizzesPassed,
  averageQuizScore,
  bossesCompleted,
  courseXp,
  isUntouched,
  lastCourseId,
  lessonLocks,
  lessonStatuses,
  lessonXp,
  levelInfo,
  quizOutcome,
  recordQuizAttempt,
  renameLessonIds,
  courseProgress,
  courseRequirements,
  missingRequirements,
  totalXp,
  type ProgressState,
} from './progress';
import type { LessonMeta, Course } from './types';

const NOW = new Date('2026-11-12T10:00:00.000Z');
const LATER = new Date('2026-11-13T10:00:00.000Z');

function lesson(id: string, courseId: string, type: 'lesson' | 'boss' = 'lesson', xp = 50) {
  return {
    id,
    slug: id,
    courseId,
    order: type === 'boss' ? 99 : Number(id.split('.')[1]),
    type,
    xp,
    durationMin: 10,
    optional: false,
    status: 'ready',
    title: id,
    summary: '',
    quizSize: type === 'boss' ? 0 : 3,
    isFallback: false,
  } satisfies LessonMeta;
}

const L1 = lesson('1.01', 'a');
const L2 = lesson('1.02', 'a');
const L3 = lesson('1.03', 'a');
const B1 = lesson('1.B', 'a', 'boss', 250);
const M1 = lesson('2.01', 'b');
const LESSONS = [L1, L2, L3, B1, M1];
const COURSE_A = { id: 'a' } as Course;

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

  it('is in-progress, never completed, when the quiz size changed', () => {
    // A perfect 3 of 3 was saved, and then a question was added (quizSize 4) or removed (2).
    const perfect = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    expect(lessonStatus({ ...L1, quizSize: 4 }, perfect)).toBe('in-progress');
    expect(lessonStatus({ ...L1, quizSize: 2 }, perfect)).toBe('in-progress');
    // A fresh perfect attempt at the new size completes it again.
    expect(lessonStatus({ ...L1, quizSize: 4 }, withQuiz(EMPTY_PROGRESS, '1.01', 4, 4))).toBe(
      'completed',
    );
  });

  it('keeps XP on the saved correct / total when the quiz size changed', () => {
    expect(lessonXp({ ...L1, quizSize: 4 }, withQuiz(EMPTY_PROGRESS, '1.01', 3))).toBe(50);
    expect(lessonXp({ ...L1, quizSize: 4 }, withQuiz(EMPTY_PROGRESS, '1.01', 3, 3))).toBe(50);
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

describe('quizChanged', () => {
  const perfect = withQuiz(EMPTY_PROGRESS, '1.01', 3);

  it('is false when the saved total matches the quiz size, or nothing is saved', () => {
    expect(quizChanged(L1, perfect)).toBe(false);
    expect(quizChanged(L1, EMPTY_PROGRESS)).toBe(false);
  });

  it('is true when a question was added or removed since the saved attempt', () => {
    expect(quizChanged({ ...L1, quizSize: 4 }, perfect)).toBe(true);
    expect(quizChanged({ ...L1, quizSize: 2 }, perfect)).toBe(true);
  });

  it('is false for boss levels and for invalid records', () => {
    expect(quizChanged(B1, completeBoss(EMPTY_PROGRESS, '1.B', NOW))).toBe(false);
    expect(quizChanged(L1, withQuiz(EMPTY_PROGRESS, '1.01', 0, 0))).toBe(false);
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

  it('moves on after any result, even a low score', () => {
    expect(currentLessonId(LESSONS, withQuiz(EMPTY_PROGRESS, '1.01', 0))).toBe('1.02');
  });

  it('comes back to a lesson that is not completed once every lesson has a result', () => {
    let p = EMPTY_PROGRESS;
    for (const l of [L1, L3, M1]) p = withQuiz(p, l.id, 3);
    p = completeBoss(withQuiz(p, '1.02', 1), '1.B', NOW);
    expect(currentLessonId(LESSONS, p)).toBe('1.02');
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

  it('skips an optional lesson until the required ones are done', () => {
    const extra = { ...L2, optional: true };
    const lessons = [L1, extra, L3];
    expect(currentLessonId(lessons, withQuiz(EMPTY_PROGRESS, '1.01', 3))).toBe('1.03');
    const done = withQuiz(withQuiz(EMPTY_PROGRESS, '1.01', 3), '1.03', 3);
    expect(currentLessonId(lessons, done)).toBe('1.02');
  });
});

describe('lastCourseId', () => {
  it('is null without progress', () => {
    expect(lastCourseId(LESSONS, EMPTY_PROGRESS)).toBeNull();
  });

  it('is the course of the latest quiz attempt or boss level', () => {
    let p = withQuiz(EMPTY_PROGRESS, '2.01', 1);
    p = recordQuizAttempt(p, '1.02', { correct: 3, total: 3 }, LATER);
    expect(lastCourseId(LESSONS, p)).toBe('a');
    p = completeBoss(withQuiz(EMPTY_PROGRESS, '1.01', 3), '1.B', LATER);
    p = recordQuizAttempt(p, '2.01', { correct: 1, total: 3 }, new Date('2026-11-14T10:00:00Z'));
    expect(lastCourseId(LESSONS, p)).toBe('b');
  });

  it('ignores records of lessons that no longer exist', () => {
    const p = recordQuizAttempt(
      withQuiz(EMPTY_PROGRESS, '1.01', 3),
      '9.99',
      { correct: 1, total: 3 },
      LATER,
    );
    expect(lastCourseId(LESSONS, p)).toBe('a');
  });
});

describe('lessonLocks', () => {
  const ids = (locks: Map<string, LessonMeta>) =>
    Object.fromEntries([...locks].map(([id, before]) => [id, before.id]));

  it('locks each lesson until the one before it is completed', () => {
    expect(ids(lessonLocks(LESSONS, EMPTY_PROGRESS))).toEqual({
      '1.02': '1.01',
      '1.03': '1.02',
      '1.B': '1.03',
    });
  });

  it('opens the next lesson once the previous one is completed', () => {
    const p = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    expect(ids(lessonLocks(LESSONS, p))).toEqual({ '1.03': '1.02', '1.B': '1.03' });
  });

  it('opens the next lesson after any result, even with no right answers', () => {
    const p = withQuiz(EMPTY_PROGRESS, '1.01', 0);
    expect(ids(lessonLocks(LESSONS, p))).toEqual({ '1.03': '1.02', '1.B': '1.03' });
  });

  it('never locks the first lesson of a course', () => {
    expect(lessonLocks(LESSONS, EMPTY_PROGRESS).has('2.01')).toBe(false);
  });

  it('leaves a lesson with progress open', () => {
    const p = withQuiz(EMPTY_PROGRESS, '1.03', 1);
    expect(lessonLocks(LESSONS, p).has('1.03')).toBe(false);
  });

  it('never locks an optional lesson, and the next lesson does not wait for it', () => {
    const extra = { ...L2, optional: true };
    const locks = ids(lessonLocks([L1, extra, L3, B1], withQuiz(EMPTY_PROGRESS, '1.01', 3)));
    expect(locks).toEqual({ '1.B': '1.03' });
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

describe('overallProgress and courseProgress', () => {
  const p = withQuiz(withQuiz(EMPTY_PROGRESS, '1.01', 3), '1.02', 2);

  it('counts completed lessons across all courses', () => {
    expect(overallProgress(LESSONS, p)).toEqual({ completed: 1, total: 5 });
    expect(overallProgress([], p)).toEqual({ completed: 0, total: 0 });
  });

  it('counts completed lessons in one course', () => {
    expect(courseProgress(COURSE_A, LESSONS, p)).toEqual({ completed: 1, total: 4 });
    expect(courseProgress({ id: 'b' } as Course, LESSONS, p)).toEqual({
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
      becameCompleted: false,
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
      becameCompleted: false,
    });
  });

  it('says when an attempt made the lesson completed, and not for a repeated pass', () => {
    const first = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    expect(quizOutcome(L1, EMPTY_PROGRESS, first)).toMatchObject({
      completed: true,
      becameCompleted: true,
    });
    expect(quizOutcome(L1, first, withQuiz(first, '1.01', 3))).toMatchObject({
      completed: true,
      becameCompleted: false,
    });
    // Completed again after a worse retry counts as becoming completed.
    const worse = withQuiz(first, '1.01', 1);
    expect(quizOutcome(L1, worse, withQuiz(worse, '1.01', 3)).becameCompleted).toBe(true);
  });

  it('ignores an invalid earlier record', () => {
    const before = withQuiz(EMPTY_PROGRESS, '1.01', 0, 0);
    expect(quizOutcome(L1, before, withQuiz(before, '1.01', 3)).previous).toBeNull();
  });
});

describe('profile statistics', () => {
  const COURSE_B = { id: 'b' } as Course;

  it('counts passed quizzes out of the regular lessons only', () => {
    expect(quizzesPassed(LESSONS, EMPTY_PROGRESS)).toEqual({ passed: 0, total: 4 });
    let p = withQuiz(EMPTY_PROGRESS, '1.01', 3);
    p = withQuiz(p, '1.02', 2);
    p = completeBoss(p, '1.B', NOW);
    expect(quizzesPassed(LESSONS, p)).toEqual({ passed: 1, total: 4 });
  });

  it('averages the latest scores of lessons with an attempt, rounded', () => {
    expect(averageQuizScore(LESSONS, EMPTY_PROGRESS)).toBeNull();
    let p = withQuiz(EMPTY_PROGRESS, '1.01', 3); // 100%
    p = withQuiz(p, '1.02', 1); // 33.3%
    expect(averageQuizScore(LESSONS, p)).toBe(67); // (1 + 0.333) / 2
    expect(averageQuizScore(LESSONS, withQuiz(EMPTY_PROGRESS, '1.01', 0))).toBe(0);
  });

  it('ignores bosses, unknown lessons and invalid records in the average', () => {
    let p = completeBoss(EMPTY_PROGRESS, '1.B', NOW);
    p = withQuiz(p, 'gone', 3);
    p = withQuiz(p, '1.01', 0, 0);
    expect(averageQuizScore(LESSONS, p)).toBeNull();
  });

  it('counts completed boss levels', () => {
    expect(bossesCompleted(LESSONS, EMPTY_PROGRESS)).toEqual({ completed: 0, total: 1 });
    expect(bossesCompleted(LESSONS, completeBoss(EMPTY_PROGRESS, '1.B', NOW))).toEqual({
      completed: 1,
      total: 1,
    });
    expect(bossesCompleted([L1], EMPTY_PROGRESS)).toEqual({ completed: 0, total: 0 });
  });

  it('adds up earned and available XP of one course', () => {
    // Course a: three lessons of 50 XP and a boss of 250 XP.
    expect(courseXp(COURSE_A, LESSONS, EMPTY_PROGRESS)).toEqual({ earned: 0, available: 400 });
    let p = withQuiz(EMPTY_PROGRESS, '1.01', 3); // 50
    p = withQuiz(p, '1.02', 1); // 17
    p = completeBoss(p, '1.B', NOW); // 250
    p = withQuiz(p, '2.01', 3); // another course
    expect(courseXp(COURSE_A, LESSONS, p)).toEqual({ earned: 317, available: 400 });
    expect(courseXp(COURSE_B, LESSONS, p)).toEqual({ earned: 50, available: 50 });
  });

  it('knows when nothing was started', () => {
    expect(isUntouched(LESSONS, EMPTY_PROGRESS)).toBe(true);
    expect(isUntouched(LESSONS, withQuiz(EMPTY_PROGRESS, '1.02', 0))).toBe(false);
    expect(isUntouched(LESSONS, completeBoss(EMPTY_PROGRESS, '1.B', NOW))).toBe(false);
    expect(isUntouched(LESSONS, withQuiz(EMPTY_PROGRESS, 'gone', 3))).toBe(true);
  });
});

describe('course requirements', () => {
  const a = { id: 'a', requires: [] as string[][] } as Course;
  const b = { id: 'b', requires: [['a']] } as Course;
  const planned = { id: 'p', requires: [] as string[][] } as Course;
  const c = { id: 'c', requires: [['b'], ['p']] } as Course;
  const either = { id: 'e', requires: [['p', 'a']] } as Course;
  const courses = [a, b, planned, c, either];
  const allOfA = completeBoss(
    withQuiz(withQuiz(withQuiz(EMPTY_PROGRESS, '1.01', 3), '1.02', 3), '1.03', 3),
    '1.B',
    NOW,
  );

  it('is empty for a course without requirements', () => {
    expect(missingRequirements(a, courses, LESSONS, EMPTY_PROGRESS)).toEqual([]);
  });

  it('lists a required course until all its lessons are completed', () => {
    expect(missingRequirements(b, courses, LESSONS, withQuiz(EMPTY_PROGRESS, '1.01', 3))).toEqual([
      [a],
    ]);
    expect(missingRequirements(b, courses, LESSONS, allOfA)).toEqual([]);
  });

  it('counts a required course once every lesson has a result, whatever the score', () => {
    const lowScores = completeBoss(
      withQuiz(withQuiz(withQuiz(EMPTY_PROGRESS, '1.01', 0), '1.02', 1), '1.03', 2),
      '1.B',
      NOW,
    );
    expect(missingRequirements(b, courses, LESSONS, lowScores)).toEqual([]);
  });

  it('never counts a course without lessons as completed', () => {
    const everything = withQuiz(allOfA, '2.01', 3);
    expect(missingRequirements(c, courses, LESSONS, everything)).toEqual([[planned]]);
  });

  it('meets a choice with any one of its courses', () => {
    expect(missingRequirements(either, courses, LESSONS, EMPTY_PROGRESS)).toEqual([[planned, a]]);
    expect(missingRequirements(either, courses, LESSONS, allOfA)).toEqual([]);
  });

  it('lists every requirement with whether it is met', () => {
    expect(courseRequirements(c, courses, LESSONS, allOfA)).toEqual([
      { courses: [b], met: false },
      { courses: [planned], met: false },
    ]);
    expect(courseRequirements(either, courses, LESSONS, allOfA)).toEqual([
      { courses: [planned, a], met: true },
    ]);
  });
});

const renamedAt = '2026-11-12T12:00:00.000Z';

describe('renameLessonIds', () => {
  it('moves records to their new ids and leaves the others', () => {
    const progress = {
      version: 1 as const,
      quiz: {
        '1.01': { correct: 1, total: 3, at: renamedAt },
        '3.14': { correct: 2, total: 3, at: renamedAt },
      },
      bosses: { '3.B': { completedAt: renamedAt } },
    };
    const result = renameLessonIds(progress, { '3.14': '10.01' });
    expect(result.quiz).toEqual({
      '1.01': { correct: 1, total: 3, at: renamedAt },
      '10.01': { correct: 2, total: 3, at: renamedAt },
    });
    expect(result.bosses).toEqual(progress.bosses);
  });

  it('keeps a result already saved under the new id', () => {
    const progress = {
      version: 1 as const,
      quiz: {
        '3.14': { correct: 1, total: 3, at: renamedAt },
        '10.01': { correct: 3, total: 3, at: renamedAt },
      },
      bosses: {},
    };
    expect(renameLessonIds(progress, { '3.14': '10.01' }).quiz).toEqual({
      '10.01': { correct: 3, total: 3, at: renamedAt },
    });
  });
});
