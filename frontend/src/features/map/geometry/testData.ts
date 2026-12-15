import type { LessonMeta, Course } from '@/domain/types';

export function makeCourse(id: string, mapHeight: number, number = 1): Course {
  return {
    id,
    number,
    biome: 'meadow',
    icon: null,
    category: 'languages',
    mapHeight,
    status: 'available',
    requires: [],
    world: { x: 0, y: 0, r: 100 },
    groups: [],
    title: id,
    summary: '',
    lessonIds: [],
    isFallback: false,
  };
}

export function makeLesson(courseId: string, order: number, optional = false): LessonMeta {
  return {
    id: `${courseId}.${order}`,
    slug: `lesson-${order}`,
    courseId,
    order,
    type: 'lesson',
    xp: 10,
    durationMin: 5,
    optional,
    status: 'ready',
    title: `Lesson ${order}`,
    summary: '',
    quizSize: 3,
    isFallback: false,
  };
}
