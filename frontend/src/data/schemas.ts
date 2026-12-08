// `zod/mini` keeps the runtime bundle small (spec §2). It has no default error messages:
// `content:check` loads the English ones (see contentCheck.ts) for readable reports.
import * as z from 'zod/mini';

const kebab = z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case'));

export const BIOMES = ['meadow', 'forest', 'mines', 'forge', 'village', 'sky', 'castle'] as const;

export const sectionMetaSchema = z.strictObject({
  id: kebab,
  number: z.int().check(z.minimum(1)),
  biome: z.enum(BIOMES),
  mapHeight: z.int().check(z.minimum(400), z.maximum(5000)),
});

export const lessonMetaSchema = z
  .strictObject({
    id: z.string().check(z.regex(/^\d+\.(\d{2}|B)$/, 'must look like "1.03" or "1.B"')),
    slug: kebab,
    order: z.int().check(z.minimum(1), z.maximum(99)),
    type: z.enum(['lesson', 'boss']),
    xp: z.int(),
    durationMin: z.int().check(z.minimum(5), z.maximum(180)),
    map: z.optional(
      z.strictObject({
        x: z.number().check(z.minimum(0), z.maximum(1000)),
        y: z.number().check(z.minimum(0)),
      }),
    ),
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

/** What the build step puts in a lesson's frontmatter: authored fields plus the computed `quizSize`. */
export const indexedFrontmatterSchema = z.extend(frontmatterSchema, {
  quizSize: z.optional(z.int().check(z.minimum(0))),
});

const quizQuestionSchema = z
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

export type SectionMetaFile = z.infer<typeof sectionMetaSchema>;
export type LessonMetaFile = z.infer<typeof lessonMetaSchema>;
export type Frontmatter = z.infer<typeof indexedFrontmatterSchema>;
export type QuizQuestion = z.infer<typeof quizSchema>[number];
