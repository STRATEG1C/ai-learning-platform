import { describe, expect, it } from 'vitest';
import { makeCourse } from '@/features/map/geometry/testData';
import { coursesByCategory } from './categories';

describe('coursesByCategory', () => {
  it('groups courses in category order and keeps their order inside a group', () => {
    const tools = { ...makeCourse('git', 1000, 4), category: 'tools' as const };
    const mysql = { ...makeCourse('mysql', 1000, 3), category: 'databases' as const };
    const python = makeCourse('python', 1000, 1);
    const go = makeCourse('go', 1000, 2);
    const groups = coursesByCategory([python, go, mysql, tools]);
    expect(groups.map((g) => [g.category, g.courses.map((c) => c.id)])).toEqual([
      ['languages', ['python', 'go']],
      ['databases', ['mysql']],
      ['tools', ['git']],
    ]);
  });
});
