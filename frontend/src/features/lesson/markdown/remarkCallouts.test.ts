import type { Paragraph, Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import { remarkCallouts } from './remarkCallouts';
import { runRemark } from './testHelpers';

const run = (markdown: string): Root => runRemark(markdown, remarkCallouts);

function textOf(node: Paragraph): string {
  return node.children.map((child) => ('value' in child ? child.value : '')).join('');
}

describe('remarkCallouts: container directives', () => {
  it.each([
    ['tip', 'aside'],
    ['warning', 'aside'],
    ['note', 'aside'],
    ['solution', 'details'],
  ])(':::%s becomes <%s> with a data attribute', (name, element) => {
    const tree = run(`:::${name}\nBody\n:::`);
    const node = tree.children[0];
    expect(node?.data).toEqual({
      hName: element,
      hProperties: { 'data-callout': name },
    });
  });

  it('unwraps an unknown directive into its children', () => {
    const tree = run(':::mystery\nInside text\n:::');
    expect(tree.children).toHaveLength(1);
    const [paragraph] = tree.children;
    expect(paragraph?.type).toBe('paragraph');
    expect(textOf(paragraph as Paragraph)).toBe('Inside text');
  });

  it('handles callouts inside unknown directives', () => {
    const tree = run('::::outer\n:::tip\nHi\n:::\n::::');
    expect(tree.children).toHaveLength(1);
    expect(tree.children[0]?.data).toMatchObject({ hName: 'aside' });
  });
});

describe('remarkCallouts: text and leaf directives stay plain text', () => {
  it.each([
    ['Meet at 10:30 today', 'Meet at 10:30 today'],
    ['Use the key:value form', 'Use the key:value form'],
    ['A :smile and :name[label]{a=b} here', 'A :smile and :name[label]{a=b} here'],
  ])('keeps "%s"', (input, expected) => {
    const tree = run(input);
    const [paragraph] = tree.children;
    expect(paragraph?.type).toBe('paragraph');
    expect(textOf(paragraph as Paragraph)).toBe(expected);
  });

  it('turns a leaf directive back into its text', () => {
    const tree = run('::this\n\nsee::this');
    expect(tree.children).toHaveLength(2);
    expect(textOf(tree.children[0] as Paragraph)).toBe('::this');
    expect(textOf(tree.children[1] as Paragraph)).toBe('see::this');
  });
});
