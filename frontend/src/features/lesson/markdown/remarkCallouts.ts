import type { Parent, Root, RootContent } from 'mdast';
import type {} from 'mdast-util-directive';
import { SKIP, visit } from 'unist-util-visit';

const CALLOUTS = new Set(['tip', 'warning', 'note']);

/**
 * Turns container directives into elements:
 * `:::tip|warning|note` -> `<aside data-callout>`, `:::solution` -> `<details data-callout>`,
 * any other container -> its children. Text (`:name`) and leaf (`::name`) directives are plain
 * prose here ("10:30", "key:value"), so they go back to their original text.
 */
export function remarkCallouts() {
  return (tree: Root, file: { value?: unknown }) => {
    const source = typeof file.value === 'string' ? file.value : '';
    visit(tree, (node, index, parent) => {
      if (
        node.type !== 'containerDirective' &&
        node.type !== 'textDirective' &&
        node.type !== 'leafDirective'
      ) {
        return;
      }
      if (!parent || index === undefined) return;
      const siblings = (parent as Parent).children;

      if (node.type === 'containerDirective') {
        if (CALLOUTS.has(node.name)) {
          node.data = { hName: 'aside', hProperties: { 'data-callout': node.name } };
          return;
        }
        if (node.name === 'solution') {
          node.data = { hName: 'details', hProperties: { 'data-callout': 'solution' } };
          return;
        }
        siblings.splice(index, 1, ...(node.children as RootContent[]));
        return [SKIP, index];
      }

      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      const literal =
        start !== undefined && end !== undefined
          ? source.slice(start, end)
          : `${node.type === 'leafDirective' ? '::' : ':'}${node.name}`;
      if (node.type === 'leafDirective') {
        siblings.splice(index, 1, {
          type: 'paragraph',
          children: [{ type: 'text', value: literal }],
        });
      } else {
        siblings.splice(index, 1, { type: 'text', value: literal });
      }
      return [SKIP, index + 1];
    });
  };
}
