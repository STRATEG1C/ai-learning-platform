import { describe, expect, it } from 'vitest';
import type { LessonMeta, LessonStatus, Section } from '@/domain/types';
import { defaultOpenSectionId, openSectionIds, visibleLessons } from './listModel';

const section = (id: string, number: number): Section => ({
  id,
  number,
  biome: 'meadow',
  mapHeight: 1000,
  title: id,
  summary: '',
  lessonIds: [],
  isFallback: false,
});
const lesson = (id: string, sectionId: string): LessonMeta => ({
  id,
  slug: id,
  sectionId,
  order: 1,
  type: 'lesson',
  xp: 10,
  durationMin: 10,
  status: 'ready',
  title: id,
  summary: '',
  quizSize: 3,
  isFallback: false,
});

const sections = [section('a', 1), section('b', 2), section('c', 3)];

describe('defaultOpenSectionId', () => {
  it('is the section of the current lesson', () => {
    expect(defaultOpenSectionId(sections, lesson('2.01', 'b'))).toBe('b');
  });
  it('is the first section when everything is done', () => {
    expect(defaultOpenSectionId(sections, null)).toBe('a');
  });
  it('is null without sections', () => {
    expect(defaultOpenSectionId([], null)).toBeNull();
  });
});

describe('openSectionIds', () => {
  it('opens only the default section when nothing is saved', () => {
    expect([...openSectionIds(null, sections, lesson('2.01', 'b'))]).toEqual(['b']);
  });
  it('uses the saved list, even an empty one', () => {
    expect([...openSectionIds(['a', 'c'], sections, lesson('2.01', 'b'))]).toEqual(['a', 'c']);
    expect(openSectionIds([], sections, lesson('2.01', 'b')).size).toBe(0);
  });
  it('drops saved ids of sections that no longer exist', () => {
    expect([...openSectionIds(['gone', 'a'], sections, null)]).toEqual(['a']);
  });
});

describe('visibleLessons', () => {
  const lessons = [lesson('1.01', 'a'), lesson('1.02', 'a'), lesson('1.03', 'a')];
  const statuses = new Map<string, LessonStatus>([
    ['1.01', 'completed'],
    ['1.02', 'in-progress'],
    ['1.03', 'new'],
  ]);
  it('shows everything for "all"', () => {
    expect(visibleLessons(lessons, statuses, 'all')).toHaveLength(3);
  });
  it('hides completed lessons for "open"', () => {
    expect(visibleLessons(lessons, statuses, 'open').map((l) => l.id)).toEqual(['1.02', '1.03']);
  });
});
