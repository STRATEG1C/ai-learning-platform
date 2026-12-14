import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { parseFrontmatter } from '../src/data/frontmatter.ts';
import { extractQuizBlocks, parseQuiz } from '../src/data/quiz.ts';

const SUFFIX = '.md?frontmatter';
const LESSON_FILE = /[\\/]lessons[\\/][^\\/]+[\\/][^\\/]+\.md$/;

/** The number of questions in a lesson's quiz block (0 when there is none, e.g. a boss level). */
export function quizSizeOf(body: string): number {
  const [block] = extractQuizBlocks(body);
  return block ? parseQuiz(block.source).length : 0;
}

/** Handles `import x from './file.md?frontmatter'`: returns only the parsed frontmatter as JSON. */
export function frontmatterPlugin(): Plugin {
  return {
    name: 'engineer-journey:frontmatter',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith(SUFFIX)) return null;
      const path = id.slice(0, -'?frontmatter'.length);
      this.addWatchFile(path);
      try {
        const { data, body } = parseFrontmatter(readFileSync(path, 'utf8'));
        // Lesson files also get `quizSize`, so the app can tell when a quiz has changed (spec §4.6).
        const result =
          LESSON_FILE.test(path) && typeof data === 'object' && data !== null
            ? { ...data, quizSize: quizSizeOf(body) }
            : data;
        return `export default ${JSON.stringify(result)};`;
      } catch (error) {
        throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  };
}
