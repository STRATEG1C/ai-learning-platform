import { parse } from 'yaml';
import { extractFencedBlocks } from './blocks.ts';
import { quizSchema, type QuizQuestion } from './schemas.ts';

/** Finds ```quiz fenced blocks. `line` is the 1-based line of the opening fence. */
export function extractQuizBlocks(body: string): Array<{ line: number; source: string }> {
  return extractFencedBlocks(body, 'quiz');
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
