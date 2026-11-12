import type { Code, Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import { remarkCodeMeta } from './remarkCodeMeta';
import { runRemark } from './testHelpers';

function firstCode(markdown: string): Code {
  const tree: Root = runRemark(markdown, remarkCodeMeta);
  const node = tree.children[0];
  if (node?.type !== 'code') throw new Error('expected a code node');
  return node;
}

const properties = (node: Code) => node.data?.hProperties;

describe('remarkCodeMeta', () => {
  it.each([
    ['python', '# file: main.py', 'main.py'],
    ['ts', '// file: src/app.ts', 'src/app.ts'],
    ['sql', '-- file: schema.sql', 'schema.sql'],
  ])('extracts a filename line in %s', (lang, line, filename) => {
    const node = firstCode(`\`\`\`${lang}\n${line}\nbody()\n\`\`\``);
    expect(node.value).toBe('body()');
    expect(properties(node)).toEqual({ 'data-language': lang, 'data-filename': filename });
  });

  it('keeps an ordinary first-line comment', () => {
    const node = firstCode('```python\n# prints a greeting\nprint("hi")\n```');
    expect(node.value).toBe('# prints a greeting\nprint("hi")');
    expect(properties(node)).toEqual({ 'data-language': 'python' });
  });

  it('only looks at the first line', () => {
    const node = firstCode('```python\nx = 1\n# file: main.py\n```');
    expect(node.value).toBe('x = 1\n# file: main.py');
    expect(properties(node)).toEqual({ 'data-language': 'python' });
  });

  it('handles a block that is only a filename line', () => {
    const node = firstCode('```python\n# file: empty.py\n```');
    expect(node.value).toBe('');
    expect(properties(node)).toMatchObject({ 'data-filename': 'empty.py' });
  });

  it('leaves blocks without a language alone', () => {
    const node = firstCode('```\nplain\n```');
    expect(node.value).toBe('plain');
    expect(node.data).toBeUndefined();
  });

  it('leaves quiz blocks untouched', () => {
    const node = firstCode('```quiz\n# file: x.py\n- question: Q\n```');
    expect(node.value).toBe('# file: x.py\n- question: Q');
    expect(node.data).toBeUndefined();
  });
});
