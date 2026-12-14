import type { Element, Root } from 'hast';
import { describe, expect, it } from 'vitest';
import { rehypeHighlightLite } from './rehypeHighlightLite';

function codeBlock(lang: string, text: string): Root {
  const code: Element = {
    type: 'element',
    tagName: 'code',
    properties: { className: [`language-${lang}`] },
    children: [{ type: 'text', value: text }],
  };
  return {
    type: 'root',
    children: [{ type: 'element', tagName: 'pre', properties: {}, children: [code] }],
  };
}

function run(lang: string, text: string): { html: string; code: Element } {
  const tree = codeBlock(lang, text);
  rehypeHighlightLite()(tree);
  const pre = tree.children[0] as Element;
  const code = pre.children[0] as Element;
  return { html: JSON.stringify(code.children), code };
}

describe('rehypeHighlightLite', () => {
  it('highlights Python with hljs-keyword spans', () => {
    const { html, code } = run('python', 'def f():\n    return 1\n');
    expect(html).toContain('hljs-keyword');
    expect(code.properties.className).toContain('hljs');
  });

  it('highlights Go, also written as golang', () => {
    for (const lang of ['go', 'golang']) {
      const { html } = run(lang, 'package main\n\nfunc main() {}\n');
      expect(html).toContain('hljs-keyword');
    }
  });

  it('understands aliases', () => {
    const { html } = run('sh', 'if true; then echo hi; fi');
    expect(html).toContain('hljs-keyword');
  });

  it('leaves unknown languages and quiz blocks unchanged', () => {
    for (const lang of ['klingon', 'quiz']) {
      const { code } = run(lang, 'def f(): pass');
      expect(code.children).toEqual([{ type: 'text', value: 'def f(): pass' }]);
      expect(code.properties.className).not.toContain('hljs');
    }
  });

  it('does not highlight plain-text names', () => {
    for (const lang of ['text', 'txt', 'plain', 'output']) {
      const { code } = run(lang, 'def f(): pass');
      expect(code.children).toEqual([{ type: 'text', value: 'def f(): pass' }]);
    }
  });
});
