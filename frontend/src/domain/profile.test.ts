import { describe, expect, it } from 'vitest';
import { completeBoss, EMPTY_PROGRESS, recordQuizAttempt } from './progress';
import { profileSummary } from './profile';
import type { LessonMeta, Section } from './types';

const NOW = new Date('2026-11-12T10:00:00.000Z');
const section = (id: string, number: number) => ({ id, number }) as Section;
const lesson = (id: string, sectionId: string, type: 'lesson' | 'boss', xp: number) =>
  ({ id, sectionId, type, xp, quizSize: type === 'boss' ? 0 : 2 }) as LessonMeta;

const sections = [section('a', 1), section('b', 2)];
const lessons = [
  lesson('1.01', 'a', 'lesson', 40),
  lesson('1.02', 'a', 'lesson', 60),
  lesson('1.B', 'a', 'boss', 200),
  lesson('2.01', 'b', 'lesson', 40),
];

describe('profileSummary', () => {
  it('is untouched with no progress, with zeros everywhere', () => {
    const summary = profileSummary(sections, lessons, EMPTY_PROGRESS);
    expect(summary.untouched).toBe(true);
    expect(summary.lessons).toEqual({ completed: 0, total: 4 });
    expect(summary.quizzes).toEqual({ passed: 0, total: 3 });
    expect(summary.averageScore).toBeNull();
    expect(summary.bosses).toEqual({ completed: 0, total: 1 });
    expect(summary.sections[0]?.xp).toEqual({ earned: 0, available: 300 });
    expect(summary.bossBadges).toEqual([
      { lesson: lessons[2], section: sections[0], completedAt: null },
    ]);
  });

  it('adds up a started course', () => {
    let progress = recordQuizAttempt(EMPTY_PROGRESS, '1.01', { correct: 2, total: 2 }, NOW);
    progress = recordQuizAttempt(progress, '1.02', { correct: 1, total: 2 }, NOW);
    progress = completeBoss(progress, '1.B', NOW);
    const summary = profileSummary(sections, lessons, progress);
    expect(summary.untouched).toBe(false);
    expect(summary.lessons).toEqual({ completed: 2, total: 4 });
    expect(summary.quizzes).toEqual({ passed: 1, total: 3 });
    expect(summary.averageScore).toBe(75);
    expect(summary.bosses).toEqual({ completed: 1, total: 1 });
    expect(summary.sections[0]).toMatchObject({
      lessons: { completed: 2, total: 3 },
      xp: { earned: 40 + 30 + 200, available: 300 },
    });
    expect(summary.sections[1]?.lessons).toEqual({ completed: 0, total: 1 });
    expect(summary.bossBadges[0]?.completedAt).toBe(NOW.toISOString());
  });
});
