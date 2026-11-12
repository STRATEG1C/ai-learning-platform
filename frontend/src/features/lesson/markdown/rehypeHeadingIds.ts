import type { Root } from 'hast';
import { toString } from 'hast-util-to-string';
import { visit } from 'unist-util-visit';
import { createSlugger } from './slugify';

/** Gives every `h2` and `h3` an `id` made from its text. */
export function rehypeHeadingIds() {
  return (tree: Root) => {
    const slug = createSlugger();
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'h2' && node.tagName !== 'h3') return;
      node.properties = { ...node.properties, id: slug(toString(node)) };
    });
  };
}
