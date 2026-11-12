import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { frontmatterPlugin, quizSizeOf } from './frontmatterPlugin.ts';

const QUESTION = '- question: Q?\n  options: ["a", "b"]\n  answer: 0';
const root = mkdtempSync(join(tmpdir(), 'pj-frontmatter-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(relative: string, text: string): string {
  const path = join(root, relative);
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, text);
  return path;
}

/** Runs the plugin's `load` hook on a file, like Vite does for `file.md?frontmatter`. */
function load(path: string): unknown {
  const plugin = frontmatterPlugin();
  const hook = plugin.load;
  const run = typeof hook === 'function' ? hook : hook?.handler;
  const context = { addWatchFile: () => undefined };
  const code = run?.call(context as never, `${path}?frontmatter`, undefined) as string;
  return JSON.parse(code.replace(/^export default /, '').replace(/;$/, ''));
}

describe('quizSizeOf', () => {
  it('counts the questions of the quiz block', () => {
    expect(quizSizeOf(`## Quiz\n\`\`\`quiz\n${QUESTION}\n${QUESTION}\n\`\`\`\n`)).toBe(2);
  });

  it('is 0 without a quiz block (boss levels)', () => {
    expect(quizSizeOf('## Boss\nNo quiz here')).toBe(0);
  });
});

describe('frontmatterPlugin', () => {
  it('adds quizSize to lesson files', () => {
    const path = write(
      'sections/01-a/lessons/01-x/en.md',
      `---\ntitle: T\nsummary: S\n---\n\`\`\`quiz\n${QUESTION}\n\`\`\`\n`,
    );
    expect(load(path)).toEqual({ title: 'T', summary: 'S', quizSize: 1 });
  });

  it('gives a boss level quizSize 0', () => {
    const path = write('sections/01-a/lessons/99-b/en.md', '---\ntitle: T\nsummary: S\n---\nBoss');
    expect(load(path)).toEqual({ title: 'T', summary: 'S', quizSize: 0 });
  });

  it('leaves section files alone', () => {
    const path = write('sections/01-a/en.md', '---\ntitle: T\nsummary: S\n---\nIntro');
    expect(load(path)).toEqual({ title: 'T', summary: 'S' });
  });

  it('throws with the file path when the quiz is invalid', () => {
    const path = write(
      'sections/01-a/lessons/02-y/en.md',
      '---\ntitle: T\nsummary: S\n---\n```quiz\n- question: Q?\n```\n',
    );
    expect(() => load(path)).toThrow(path);
  });
});
