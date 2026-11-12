import { parse } from 'yaml';
import { quizSchema, type QuizQuestion } from './schemas.ts';

/** Finds ```quiz fenced blocks. `line` is the 1-based line of the opening fence. */
export function extractQuizBlocks(body: string): Array<{ line: number; source: string }> {
  const blocks: Array<{ line: number; source: string }> = [];
  const lines = body.split(/\r?\n/);
  let open: { line: number; lines: string[] } | null = null;
  lines.forEach((text, index) => {
    if (open) {
      if (text.trimEnd() === '```') {
        blocks.push({ line: open.line, source: open.lines.join('\n') });
        open = null;
      } else {
        open.lines.push(text);
      }
    } else if (text.trimEnd() === '```quiz') {
      open = { line: index + 1, lines: [] };
    }
  });
  return blocks;
}

/** Parses and validates the YAML of a quiz block. Throws on invalid YAML or schema errors. */
export function parseQuiz(source: string): QuizQuestion[] {
  const data: unknown = parse(source);
  const result = quizSchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      result.error.issues.map((i) => `${i.path.join('.') || '(quiz)'}: ${i.message}`).join('; '),
    );
  }
  return result.data;
}
