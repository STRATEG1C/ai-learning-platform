import { describe, expect, it } from 'vitest';
import { extractQuizBlocks, parseQuiz } from './quiz';

describe('extractQuizBlocks', () => {
  it('finds blocks with the line of the opening fence', () => {
    const body = [
      'text',
      '',
      '```quiz',
      '- question: Q',
      '  options: [a, b]',
      '  answer: 0',
      '```',
      'more',
      '```quiz',
      'x',
      '```',
    ].join('\n');
    const blocks = extractQuizBlocks(body);
    expect(blocks.map((b) => b.line)).toEqual([3, 9]);
    expect(blocks[0]?.source).toBe('- question: Q\n  options: [a, b]\n  answer: 0');
  });

  it('ignores other languages', () => {
    expect(extractQuizBlocks('```python\nprint(1)\n```')).toEqual([]);
  });
});

describe('parseQuiz', () => {
  it('returns validated questions', () => {
    const quiz = parseQuiz('- question: Q\n  options: [a, b]\n  answer: 1\n  explanation: Why');
    expect(quiz).toEqual([{ question: 'Q', options: ['a', 'b'], answer: 1, explanation: 'Why' }]);
  });

  it('throws on invalid YAML', () => {
    expect(() => parseQuiz('- question: [unclosed')).toThrow();
  });

  it('throws on schema errors', () => {
    expect(() => parseQuiz('- question: Q\n  options: [a, b]\n  answer: 7')).toThrow(/answer/);
  });
});
