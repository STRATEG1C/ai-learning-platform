import { z } from 'zod';

const kebab = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case');

export const BIOMES = ['meadow', 'mines', 'forge', 'village', 'sky', 'castle'] as const;

export const sectionMetaSchema = z
  .object({
    id: kebab,
    number: z.number().int().min(1),
    biome: z.enum(BIOMES),
    mapHeight: z.number().int().min(400).max(5000),
  })
  .strict();

export const lessonMetaSchema = z
  .object({
    id: z.string().regex(/^\d+\.(\d{2}|B)$/, 'must look like "1.03" or "1.B"'),
    slug: kebab,
    order: z.number().int().min(1).max(99),
    type: z.enum(['lesson', 'boss']),
    xp: z.number().int(),
    durationMin: z.number().int().min(5).max(180),
    map: z
      .object({ x: z.number().min(0).max(1000), y: z.number().min(0) })
      .strict()
      .optional(),
    status: z.enum(['draft', 'ready']).default('ready'),
  })
  .strict()
  .superRefine((lesson, ctx) => {
    const [min, max] = lesson.type === 'boss' ? [150, 300] : [30, 80];
    if (lesson.xp < min || lesson.xp > max) {
      ctx.addIssue({
        code: 'custom',
        path: ['xp'],
        message: `xp for a ${lesson.type} must be between ${min} and ${max}`,
      });
    }
  });

export const frontmatterSchema = z
  .object({
    title: z.string().min(1).max(80),
    summary: z.string().min(1).max(200),
  })
  .strict();

const quizQuestionSchema = z
  .object({
    question: z.string().min(1),
    options: z.array(z.string().min(1)).min(2).max(5),
    answer: z.number().int().min(0),
    explanation: z.string().optional(),
  })
  .strict()
  .superRefine((q, ctx) => {
    if (q.answer >= q.options.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['answer'],
        message: `answer ${q.answer} is not a valid index into ${q.options.length} options`,
      });
    }
  });

export const quizSchema = z.array(quizQuestionSchema).min(1).max(10);

export type SectionMetaFile = z.infer<typeof sectionMetaSchema>;
export type LessonMetaFile = z.infer<typeof lessonMetaSchema>;
export type Frontmatter = z.infer<typeof frontmatterSchema>;
export type QuizQuestion = z.infer<typeof quizSchema>[number];
