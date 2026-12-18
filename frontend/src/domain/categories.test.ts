import { describe, expect, it } from 'vitest';
import { makeCourse } from '@/features/map/geometry/testData';
import { coursesByCategory } from './categories';
import type { Category } from './types';

const category = (id: string, number: number): Category => ({
  id,
  number,
  icon: 'code',
  title: id,
  isFallback: false,
});

describe('coursesByCategory', () => {
  it('groups courses in category order and keeps their order inside a group', () => {
    const categories = [category('languages', 1), category('databases', 2), category('tools', 3)];
    const python = makeCourse('python', 1000, 1);
    const go = makeCourse('go', 1000, 2);
    const mysql = { ...makeCourse('mysql', 1000, 3), category: 'databases' };
    const groups = coursesByCategory(categories, [python, mysql, go]);
    expect(groups.map((g) => [g.category.id, g.courses.map((c) => c.id)])).toEqual([
      ['languages', ['python', 'go']],
      ['databases', ['mysql']],
    ]);
  });
});
