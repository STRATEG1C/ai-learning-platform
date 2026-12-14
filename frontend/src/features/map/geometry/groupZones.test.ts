import { describe, expect, it } from 'vitest';
import type { Course, LessonMeta } from '@/domain/types';
import { computeLayout, type MapPoint } from './layout';
import { makeCourse, makeLesson } from './testData';

function inside(polygon: MapPoint[], p: MapPoint): boolean {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i] as MapPoint;
    const b = polygon[j] as MapPoint;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      result = !result;
    }
  }
  return result;
}

/** A course of `count` lessons split into groups of the given sizes. */
function grouped(count: number, sizes: number[]): { course: Course; lessons: LessonMeta[] } {
  const lessons = Array.from({ length: count }, (_, i) => makeLesson('c', i + 1));
  let next = 0;
  const groups = sizes.map((size, g) => {
    const ids = lessons.slice(next, next + size).map((l) => l.id);
    next += size;
    return { id: `g${g}`, title: `Group ${g}`, icon: 'book' as const, lessonIds: ids };
  });
  return { course: { ...makeCourse('c', 2400), groups }, lessons };
}

function check(sizes: number[]) {
  const count = sizes.reduce((sum, size) => sum + size, 0);
  const { course, lessons } = grouped(count, sizes);
  const { positions, regions } = computeLayout([course], lessons, { banners: false });
  const region = regions[0];
  expect(region?.dividers).toHaveLength(sizes.length - 1);
  expect(region?.zones).toHaveLength(sizes.length - 1);

  let start = 0;
  sizes.forEach((size, g) => {
    for (const lesson of lessons.slice(start, start + size)) {
      const p = positions.get(lesson.id) as MapPoint;
      // Inside the areas of the groups up to its own, outside the later ones.
      region?.zones.forEach((zone, z) => {
        expect(inside(zone, p), `${lesson.id} in zone ${z + 1} (group ${g})`).toBe(z + 1 <= g);
      });
      // Clear of every divider.
      for (const line of region?.dividers ?? []) {
        const near = Math.min(...line.map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
        expect(near, `${lesson.id} near a divider`).toBeGreaterThan(30);
      }
    }
    start += size;
  });

  for (const line of region?.dividers ?? []) {
    for (const end of [line[0], line[line.length - 1]] as MapPoint[]) {
      const onEdge =
        Math.abs(end.x) < 1e-6 ||
        Math.abs(end.x - 1000) < 1e-6 ||
        Math.abs(end.y) < 1e-6 ||
        Math.abs(end.y - 2400) < 1e-6;
      expect(onEdge).toBe(true);
    }
  }
}

describe('group zones', () => {
  it('has no dividers for a course without groups', () => {
    const lessons = Array.from({ length: 12 }, (_, i) => makeLesson('c', i + 1));
    const { regions } = computeLayout([makeCourse('c', 2400)], lessons);
    expect(regions[0]?.dividers).toEqual([]);
    expect(regions[0]?.zones).toEqual([]);
  });

  it('keeps every lesson in its own group, wherever two groups meet (on a run or in a turn)', () => {
    for (let first = 1; first < 16; first++) check([first, 16 - first]);
  });

  it('splits a course into several groups', () => {
    check([3, 7, 6, 4, 4, 2]);
  });

  it('gives the same shapes every time', () => {
    const { course, lessons } = grouped(16, [5, 6, 5]);
    expect(computeLayout([course], lessons)).toEqual(computeLayout([course], lessons));
  });
});
