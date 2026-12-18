import { parse } from 'yaml';
import * as z from 'zod/mini';
import { BIOMES, quizQuestionSchema } from './schemas.ts';

/**
 * Interactive and visual blocks a lesson can use, written as fenced blocks with a YAML body,
 * like the quiz: ```timeline, ```facts, ```flow, ```tabs, ```check and ```scene (spec §3.6).
 */
export const BLOCK_ICON_NAMES = [
  'book',
  'calendar',
  'cloud',
  'code',
  'cpu',
  'file',
  'flag',
  'gauge',
  'globe',
  'laptop',
  'layers',
  'package',
  'rocket',
  'server',
  'shield',
  'sparkles',
  'terminal',
  'timer',
  'users',
  'wrench',
  'zap',
] as const;
export type BlockIcon = (typeof BLOCK_ICON_NAMES)[number];

const text = z.string().check(z.minLength(1));
/** YAML reads `2009` as a number; years and figures may be either. */
const label = z.union([text, z.number()]);
const icon = z.enum(BLOCK_ICON_NAMES);

export const timelineSchema = z
  .array(
    z.strictObject({ when: label, title: text, text: z.optional(text), icon: z.optional(icon) }),
  )
  .check(z.minLength(2), z.maxLength(12));

export const factsSchema = z
  .array(z.strictObject({ value: label, label: text, icon: z.optional(icon) }))
  .check(z.minLength(2), z.maxLength(6));

export const flowSchema = z
  .array(z.strictObject({ icon, title: text, text: z.optional(text) }))
  .check(z.minLength(2), z.maxLength(6));

export const tabsSchema = z.strictObject({
  /** The accessible name of the tab list, e.g. "Compare Go with". */
  label: text,
  tabs: z.array(z.strictObject({ title: text, body: text })).check(z.minLength(2), z.maxLength(6)),
});

export const checkSchema = quizQuestionSchema;

export const sceneSchema = z.strictObject({
  biome: z.enum(BIOMES),
  /** Shown under the picture and read by screen readers. */
  caption: text,
});

export const BLOCK_SCHEMAS = {
  timeline: timelineSchema,
  facts: factsSchema,
  flow: flowSchema,
  tabs: tabsSchema,
  check: checkSchema,
  scene: sceneSchema,
};

export type BlockKind = keyof typeof BLOCK_SCHEMAS;
export type BlockData = { [K in BlockKind]: z.infer<(typeof BLOCK_SCHEMAS)[K]> };
export const BLOCK_KINDS = Object.keys(BLOCK_SCHEMAS) as BlockKind[];

export function isBlockKind(language: string | undefined): language is BlockKind {
  return language !== undefined && Object.hasOwn(BLOCK_SCHEMAS, language);
}

/** Finds the fenced blocks of one language. `line` is the 1-based line of the opening fence. */
export function extractFencedBlocks(
  body: string,
  language: string,
): Array<{ line: number; source: string }> {
  const blocks: Array<{ line: number; source: string }> = [];
  const lines = body.split(/\r?\n/);
  let open: { line: number; lines: string[] } | null = null;
  lines.forEach((line, index) => {
    if (open) {
      if (line.trimEnd() === '```') {
        blocks.push({ line: open.line, source: open.lines.join('\n') });
        open = null;
      } else {
        open.lines.push(line);
      }
    } else if (line.trimEnd() === '```' + language) {
      open = { line: index + 1, lines: [] };
    }
  });
  return blocks;
}

/** Parses and validates the YAML of a block. Throws on invalid YAML or schema errors. */
export function parseBlock<K extends BlockKind>(kind: K, source: string): BlockData[K] {
  const data: unknown = parse(source);
  const result = BLOCK_SCHEMAS[kind].safeParse(data);
  if (!result.success) {
    throw new Error(
      result.error.issues.map((i) => `${i.path.join('.') || `(${kind})`}: ${i.message}`).join('; '),
    );
  }
  return result.data as BlockData[K];
}
