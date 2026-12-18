import { describe, expect, it } from 'vitest';
import { AVATAR_ITEMS, avatarLoadout, finishedCourses } from './avatar';
import { completeBoss, EMPTY_PROGRESS, recordQuizAttempt } from './progress';
import type { Course, LessonMeta } from './types';

const NOW = new Date('2026-12-18T10:00:00.000Z');
const course = (id: string) => ({ id }) as Course;
const lesson = (id: string, courseId: string, type: 'lesson' | 'boss' = 'lesson') =>
  ({ id, courseId, type, xp: 50, quizSize: type === 'boss' ? 0 : 2 }) as LessonMeta;

describe('avatarLoadout', () => {
  it('starts casual with nothing and a secret next item', () => {
    const loadout = avatarLoadout(0);
    expect(loadout.earned).toEqual([]);
    expect(loadout.equipped).toEqual({});
    expect(loadout.room).toEqual([]);
    expect(loadout.stage).toBe('casual');
    expect(loadout.next).toBe(AVATAR_ITEMS[0]);
  });

  it('gives one item per finished course, the newest of a slot is worn', () => {
    const loadout = avatarLoadout(10);
    expect(loadout.earned.map((item) => item.id)).toEqual(
      AVATAR_ITEMS.slice(0, 10).map((item) => item.id),
    );
    expect(loadout.equipped.held).toBe('laptop');
    expect(loadout.equipped.body).toBe('hoodie');
    expect(loadout.stage).toBe('office');
  });

  it('keeps every room item', () => {
    expect(avatarLoadout(10).room).toEqual(['plant', 'coffeeMachine', 'monitor']);
    expect(avatarLoadout(10).equipped).not.toHaveProperty('room');
  });

  it('stops at the last item', () => {
    const loadout = avatarLoadout(AVATAR_ITEMS.length + 5);
    expect(loadout.earned).toHaveLength(AVATAR_ITEMS.length);
    expect(loadout.next).toBeNull();
    expect(loadout.stage).toBe('cyber');
  });

  it('ignores a negative count', () => {
    expect(avatarLoadout(-1).earned).toEqual([]);
  });

  it('has unique ids and goes casual, office, cyber in order', () => {
    expect(new Set(AVATAR_ITEMS.map((item) => item.id)).size).toBe(AVATAR_ITEMS.length);
    const order = { casual: 0, office: 1, cyber: 2 };
    const stages = AVATAR_ITEMS.map((item) => order[item.stage]);
    expect(stages).toEqual([...stages].sort((a, b) => a - b));
  });
});

describe('finishedCourses', () => {
  const courses = [course('a'), course('b'), course('planned')];
  const lessons = [lesson('1.01', 'a'), lesson('1.B', 'a', 'boss'), lesson('2.01', 'b')];

  it('counts a course only when every lesson, the boss too, is completed', () => {
    let progress = recordQuizAttempt(EMPTY_PROGRESS, '1.01', { correct: 2, total: 2 }, NOW);
    progress = recordQuizAttempt(progress, '2.01', { correct: 2, total: 2 }, NOW);
    expect(finishedCourses(courses, lessons, progress)).toBe(1);
    progress = completeBoss(progress, '1.B', NOW);
    expect(finishedCourses(courses, lessons, progress)).toBe(2);
  });

  it('does not count a course with no lessons', () => {
    expect(finishedCourses([course('planned')], lessons, EMPTY_PROGRESS)).toBe(0);
  });
});
