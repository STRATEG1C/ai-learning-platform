import type { LessonMeta, Section } from '@/domain/types';

export function makeSection(id: string, mapHeight: number, number = 1): Section {
  return {
    id,
    number,
    biome: 'meadow',
    mapHeight,
    title: id,
    summary: '',
    lessonIds: [],
    isFallback: false,
  };
}

export function makeLesson(
  sectionId: string,
  order: number,
  map?: { x: number; y: number },
): LessonMeta {
  return {
    id: `${sectionId}.${order}`,
    slug: `lesson-${order}`,
    sectionId,
    order,
    type: 'lesson',
    xp: 10,
    durationMin: 5,
    ...(map ? { map } : {}),
    status: 'ready',
    title: `Lesson ${order}`,
    summary: '',
    quizSize: 3,
    isFallback: false,
  };
}
