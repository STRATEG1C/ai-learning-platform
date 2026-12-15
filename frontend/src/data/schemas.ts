// `zod/mini` keeps the runtime bundle small (spec §2). It has no default error messages:
// `content:check` loads the English ones (see contentCheck.ts) for readable reports.
import * as z from 'zod/mini';
import { COURSE_ICON_NAMES, GROUP_ICON_NAMES } from '../domain/types.ts';

const kebab = z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case'));

export const BIOMES = [
  'meadow',
  'forest',
  'mines',
  'forge',
  'village',
  'sky',
  'castle',
  'prairie',
] as const;

/** The world map is a fixed box of these units; zones are placed in it by hand. */
export const WORLD_WIDTH = 4000;
export const WORLD_HEIGHT = 2200;

export const courseMetaSchema = z.strictObject({
  id: kebab,
  number: z.int().check(z.minimum(1)),
  biome: z.enum(BIOMES),
  /** Shown instead of the biome's icon. */
  icon: z.optional(z.enum(COURSE_ICON_NAMES)),
  /** Id of the category (content/categories) the course is listed under. */
  category: kebab,
  mapHeight: z.int().check(z.minimum(400), z.maximum(5000)),
  /** A planned course has no lessons yet: it shows as a locked zone. */
  status: z._default(z.enum(['available', 'planned']), 'available'),
  world: z.strictObject({
    x: z.number().check(z.minimum(0), z.maximum(WORLD_WIDTH)),
    y: z.number().check(z.minimum(0), z.maximum(WORLD_HEIGHT)),
    r: z.number().check(z.minimum(80), z.maximum(600)),
  }),
  /**
   * Courses to complete before this one opens. An entry that is a list is met by any one of its
   * courses: `["mysql-basics", ["python-intermediate", "golang-intermediate"]]`.
   */
  requires: z._default(z.array(z.union([kebab, z.array(kebab).check(z.minLength(2))])), []),
  /** Headings in the course's table of contents. Lessons are listed by slug; the boss is never in a group. */
  groups: z.optional(
    z.array(
      z.strictObject({
        id: kebab,
        icon: z.optional(z.enum(GROUP_ICON_NAMES)),
        lessons: z.array(kebab).check(z.minLength(1)),
      }),
    ),
  ),
});

/** content/categories/NN-id/category.json: a heading of the course list. */
export const categoryMetaSchema = z.strictObject({
  id: kebab,
  number: z.int().check(z.minimum(1)),
  icon: z.enum(GROUP_ICON_NAMES),
});

export const lessonMetaSchema = z
  .strictObject({
    id: z.string().check(z.regex(/^\d+\.(\d{2}|B)$/, 'must look like "1.03" or "1.B"')),
    slug: kebab,
    order: z.int().check(z.minimum(1), z.maximum(99)),
    type: z.enum(['lesson', 'boss']),
    xp: z.int(),
    durationMin: z.int().check(z.minimum(5), z.maximum(180)),
    /** Extra material: always open, and the lessons after it don't wait for it. Not for a boss. */
    optional: z._default(z.boolean(), false),
    status: z._default(z.enum(['draft', 'ready']), 'ready'),
  })
  .check(
    z.superRefine((lesson, ctx) => {
      const [min, max] = lesson.type === 'boss' ? [150, 300] : [30, 80];
      if (lesson.xp < min || lesson.xp > max) {
        ctx.addIssue({
          code: 'custom',
          path: ['xp'],
          message: `xp for a ${lesson.type} must be between ${min} and ${max}`,
        });
      }
    }),
  );

export const frontmatterSchema = z.strictObject({
  title: z.string().check(z.minLength(1), z.maxLength(80)),
  summary: z.string().check(z.minLength(1), z.maxLength(200)),
});

/** A category's locale file only names it. */
export const categoryFrontmatterSchema = z.strictObject({
  title: z.string().check(z.minLength(1), z.maxLength(60)),
});

/** A course's locale file also names its groups (ids from course.json). */
export const courseFrontmatterSchema = z.extend(frontmatterSchema, {
  groups: z.optional(z.record(kebab, z.string().check(z.minLength(1), z.maxLength(60)))),
});

/** What the build step puts in a lesson's frontmatter: authored fields plus the computed `quizSize`. */
export const indexedFrontmatterSchema = z.extend(frontmatterSchema, {
  quizSize: z.optional(z.int().check(z.minimum(0))),
});

export const quizQuestionSchema = z
  .strictObject({
    question: z.string().check(z.minLength(1)),
    options: z.array(z.string().check(z.minLength(1))).check(z.minLength(2), z.maxLength(5)),
    answer: z.int().check(z.minimum(0)),
    explanation: z.optional(z.string()),
  })
  .check(
    z.superRefine((q, ctx) => {
      if (q.answer >= q.options.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['answer'],
          message: `answer ${q.answer} is not a valid index into ${q.options.length} options`,
        });
      }
    }),
  );

export const quizSchema = z.array(quizQuestionSchema).check(z.minLength(1), z.maxLength(10));

export type CategoryMetaFile = z.infer<typeof categoryMetaSchema>;
export type CourseMetaFile = z.infer<typeof courseMetaSchema>;
export type LessonMetaFile = z.infer<typeof lessonMetaSchema>;
export type Frontmatter = z.infer<typeof indexedFrontmatterSchema>;
export type CourseFrontmatter = z.infer<typeof courseFrontmatterSchema>;
export type QuizQuestion = z.infer<typeof quizSchema>[number];
