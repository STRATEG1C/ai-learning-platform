import { describe, expect, it } from 'vitest';
import { extractFencedBlocks, isBlockKind, parseBlock } from './blocks';

describe('isBlockKind', () => {
  it('knows the block languages and nothing else', () => {
    expect(isBlockKind('timeline')).toBe(true);
    expect(isBlockKind('check')).toBe(true);
    expect(isBlockKind('go')).toBe(false);
    expect(isBlockKind('toString')).toBe(false);
    expect(isBlockKind(undefined)).toBe(false);
  });
});

describe('extractFencedBlocks', () => {
  it('finds blocks of one language with their fence line', () => {
    const body = 'text\n```facts\n- a\n```\n```go\nx\n```\n```facts\n- b\n```';
    expect(extractFencedBlocks(body, 'facts')).toEqual([
      { line: 2, source: '- a' },
      { line: 8, source: '- b' },
    ]);
  });
});

describe('parseBlock', () => {
  it('reads years as numbers or text', () => {
    const data = parseBlock('timeline', '- when: 2009\n  title: A\n- when: Mar 2012\n  title: B');
    expect(data.map((e) => e.when)).toEqual([2009, 'Mar 2012']);
  });

  it('rejects unknown icons and keys', () => {
    expect(() =>
      parseBlock('flow', '- icon: nope\n  title: A\n- icon: code\n  title: B'),
    ).toThrow();
    expect(() =>
      parseBlock('facts', '- value: 1\n  label: A\n  extra: x\n- value: 2\n  label: B'),
    ).toThrow();
  });

  it('checks the answer of a quick check', () => {
    expect(() => parseBlock('check', 'question: Q\noptions: [a, b]\nanswer: 5')).toThrow(/answer/);
  });

  it('rejects broken YAML and a wrong biome', () => {
    expect(() => parseBlock('tabs', 'label: [oops')).toThrow();
    expect(() => parseBlock('scene', 'biome: moon\ncaption: C')).toThrow();
  });
});
