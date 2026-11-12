import type { Root } from 'mdast';
import { visit } from 'unist-util-visit';

const FILE_LINE = /^\s*(?:#|\/\/|--)\s*file:\s*(\S+)\s*$/;

/**
 * For every fenced code block: moves a first line like `# file: main.py` into `data-filename`
 * (and removes it from the code), and stores the language in `data-language`.
 * `quiz` blocks are left untouched.
 */
export function remarkCodeMeta() {
  return (tree: Root) => {
    visit(tree, 'code', (node) => {
      if (node.lang === 'quiz') return;
      const properties: Record<string, string> = {};
      if (node.lang) properties['data-language'] = node.lang;
      const newline = node.value.indexOf('\n');
      const firstLine = newline === -1 ? node.value : node.value.slice(0, newline);
      const match = FILE_LINE.exec(firstLine);
      if (match?.[1]) {
        properties['data-filename'] = match[1];
        node.value = newline === -1 ? '' : node.value.slice(newline + 1);
      }
      if (Object.keys(properties).length > 0) {
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, ...properties } };
      }
    });
  };
}
