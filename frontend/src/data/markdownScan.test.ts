import { describe, expect, it } from 'vitest';
import { scanMarkdown } from './markdownScan';

describe('scanMarkdown', () => {
  it('finds ## headings and directives with line numbers', () => {
    const scan = scanMarkdown('# Title\n## One\n### Sub\n:::tip\nText\n:::\n## Two');
    expect(scan.headings).toEqual([
      { text: 'One', line: 2 },
      { text: 'Two', line: 7 },
    ]);
    expect(scan.directives).toEqual([{ name: 'tip', line: 4 }]);
  });

  it('ignores headings and directives inside code fences', () => {
    const scan = scanMarkdown('```bash\n## not a heading\n:::tip\n```\n## Real');
    expect(scan.headings).toEqual([{ text: 'Real', line: 5 }]);
    expect(scan.directives).toEqual([]);
  });

  it('finds fences without a language', () => {
    const scan = scanMarkdown('```\ncode\n```\ntext\n```python\nx\n```\n```\ny\n```');
    expect(scan.fencesWithoutLanguage).toEqual([1, 8]);
  });

  it('does not close a fence on a line that has a language', () => {
    const scan = scanMarkdown('```python\n```js\n## inside\n```\n## after');
    expect(scan.headings).toEqual([{ text: 'after', line: 5 }]);
  });
});
