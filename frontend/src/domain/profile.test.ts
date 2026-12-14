import { describe, expect, it } from 'vitest';
import { completeBoss, EMPTY_PROGRESS, recordQuizAttempt } from './progress';
import { profileSummary } from './profile';
import type { LessonMeta, Course } from './types';

const NOW = new Date('2026-11-12T10:00:00.000Z');
const course = (id: string, number: number) => ({ id, number }) as Course;
const lesson = (id: string, courseId: string, type: 'lesson' | 'boss', xp: number) =>
  ({ id, courseId, type, xp, quizSize: type === 'boss' ? 0 : 2 }) as LessonMeta;

const courses = [course('a', 1), course('b', 2)];
const lessons = [
  lesson('1.01', 'a', 'lesson', 40),
  lesson('1.02', 'a', 'lesson', 60),
  lesson('1.B', 'a', 'boss', 200),
  lesson('2.01', 'b', 'lesson', 40),
];

describe('profileSummary', () => {
  it('is untouched with no progress, with zeros everywhere', () => {
    const summary = profileSummary(courses, lessons, EMPTY_PROGRESS);
    expect(summary.untouched).toBe(true);
    expect(summary.lessons).toEqual({ completed: 0, total: 4 });
    expect(summary.quizzes).toEqual({ passed: 0, total: 3 });
    expect(summary.averageScore).toBeNull();
    expect(summary.bosses).toEqual({ completed: 0, total: 1 });
    expect(summary.courses[0]?.xp).toEqual({ earned: 0, available: 300 });
    expect(summary.bossBadges).toEqual([
      { lesson: lessons[2], course: courses[0], completedAt: null },
    ]);
  });

  it('adds up a started course', () => {
    let progress = recordQuizAttempt(EMPTY_PROGRESS, '1.01', { correct: 2, total: 2 }, NOW);
    progress = recordQuizAttempt(progress, '1.02', { correct: 1, total: 2 }, NOW);
    progress = completeBoss(progress, '1.B', NOW);
    const summary = profileSummary(courses, lessons, progress);
    expect(summary.untouched).toBe(false);
    expect(summary.lessons).toEqual({ completed: 2, total: 4 });
    expect(summary.quizzes).toEqual({ passed: 1, total: 3 });
    expect(summary.averageScore).toBe(75);
    expect(summary.bosses).toEqual({ completed: 1, total: 1 });
    expect(summary.courses[0]).toMatchObject({
      lessons: { completed: 2, total: 3 },
      xp: { earned: 40 + 30 + 200, available: 300 },
    });
    expect(summary.courses[1]?.lessons).toEqual({ completed: 0, total: 1 });
    expect(summary.bossBadges[0]?.completedAt).toBe(NOW.toISOString());
  });
});
