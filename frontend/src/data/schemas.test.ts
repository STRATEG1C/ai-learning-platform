import { describe, expect, it } from 'vitest';
import { frontmatterSchema, lessonMetaSchema, quizSchema, courseMetaSchema } from './schemas';

const course = {
  id: 'python-basics',
  number: 1,
  biome: 'meadow',
  category: 'languages',
  mapHeight: 1400,
  world: { x: 400, y: 1100, r: 240 },
};
const lesson = {
  id: '1.03',
  slug: 'strings',
  order: 3,
  type: 'lesson',
  xp: 50,
  durationMin: 35,
};
const question = { question: 'Q?', options: ['a', 'b', 'c'], answer: 1 };

describe('schemas', () => {
  it('accepts valid examples', () => {
    expect(courseMetaSchema.safeParse(course).success).toBe(true);
    expect(lessonMetaSchema.parse(lesson).status).toBe('ready');
    expect(frontmatterSchema.safeParse({ title: 'T', summary: 'S' }).success).toBe(true);
    expect(quizSchema.safeParse([question]).success).toBe(true);
  });

  it('rejects unknown fields', () => {
    expect(courseMetaSchema.safeParse({ ...course, mapHeigth: 1 }).success).toBe(false);
    const groups = (icon: string) => [{ id: 'start', icon, lessons: ['setup'] }];
    expect(courseMetaSchema.safeParse({ ...course, groups: groups('rocket') }).success).toBe(true);
    expect(courseMetaSchema.safeParse({ ...course, groups: groups('unicorn') }).success).toBe(
      false,
    );
    expect(lessonMetaSchema.safeParse({ ...lesson, duration: 3 }).success).toBe(false);
    expect(frontmatterSchema.safeParse({ title: 'T', summary: 'S', tags: [] }).success).toBe(false);
    expect(quizSchema.safeParse([{ ...question, hint: 'x' }]).success).toBe(false);
  });

  it('checks XP range by type', () => {
    expect(lessonMetaSchema.safeParse({ ...lesson, xp: 29 }).success).toBe(false);
    expect(lessonMetaSchema.safeParse({ ...lesson, xp: 81 }).success).toBe(false);
    expect(lessonMetaSchema.safeParse({ ...lesson, type: 'boss', xp: 80 }).success).toBe(false);
    expect(lessonMetaSchema.safeParse({ ...lesson, type: 'boss', xp: 200 }).success).toBe(true);
    expect(lessonMetaSchema.safeParse({ ...lesson, type: 'boss', xp: 301 }).success).toBe(false);
  });

  it('validates ids, slugs, durations and the map height', () => {
    expect(
      lessonMetaSchema.safeParse({ ...lesson, id: '1.B', type: 'boss', xp: 200 }).success,
    ).toBe(true);
    expect(lessonMetaSchema.safeParse({ ...lesson, id: '1.3' }).success).toBe(false);
    expect(lessonMetaSchema.safeParse({ ...lesson, slug: 'Bad Slug' }).success).toBe(false);
    expect(lessonMetaSchema.safeParse({ ...lesson, durationMin: 4 }).success).toBe(false);
    expect(lessonMetaSchema.safeParse({ ...lesson, map: { x: 100, y: 300 } }).success).toBe(false);
    expect(lessonMetaSchema.parse(lesson).optional).toBe(false);
    expect(courseMetaSchema.safeParse({ ...course, mapHeight: 399 }).success).toBe(false);
    expect(courseMetaSchema.safeParse({ ...course, biome: 'ocean' }).success).toBe(false);
    expect(courseMetaSchema.safeParse({ ...course, category: 'Misc Stuff' }).success).toBe(false);
    expect(courseMetaSchema.safeParse({ ...course, icon: 'dolphin' }).success).toBe(true);
    expect(courseMetaSchema.safeParse({ ...course, icon: 'whale' }).success).toBe(false);
  });

  it('rejects a quiz answer outside the options', () => {
    const result = quizSchema.safeParse([{ ...question, answer: 3 }]);
    expect(result.success).toBe(false);
    expect(quizSchema.safeParse([{ ...question, answer: -1 }]).success).toBe(false);
  });

  it('limits quiz size and option counts', () => {
    expect(quizSchema.safeParse([]).success).toBe(false);
    expect(quizSchema.safeParse(Array(11).fill(question)).success).toBe(false);
    expect(quizSchema.safeParse([{ ...question, options: ['only'] }]).success).toBe(false);
    expect(quizSchema.safeParse([{ ...question, options: ['a', ''] }]).success).toBe(false);
  });

  it('limits frontmatter lengths', () => {
    expect(frontmatterSchema.safeParse({ title: '', summary: 'S' }).success).toBe(false);
    expect(frontmatterSchema.safeParse({ title: 'x'.repeat(81), summary: 'S' }).success).toBe(
      false,
    );
    expect(frontmatterSchema.safeParse({ title: 'T', summary: 'x'.repeat(201) }).success).toBe(
      false,
    );
  });
});
