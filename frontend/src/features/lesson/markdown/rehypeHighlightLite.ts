import type { Element, Root } from 'hast';
import { toString } from 'hast-util-to-string';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import go from 'highlight.js/lib/languages/go';
import ini from 'highlight.js/lib/languages/ini';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import shell from 'highlight.js/lib/languages/shell';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import { createLowlight } from 'lowlight';
import { visit } from 'unist-util-visit';

/**
 * Only the grammars the lessons use. `createLowlight()` starts empty, so nothing else is bundled
 * (lowlight is `sideEffects: false`, which lets the unused `common` set be dropped).
 */
const lowlight = createLowlight({
  python,
  sql,
  bash,
  shell,
  json,
  javascript,
  typescript,
  xml,
  css,
  yaml,
  dockerfile,
  ini,
  go,
});
lowlight.registerAlias({
  typescript: ['tsx'],
  javascript: ['jsx'],
  xml: ['html'],
  ini: ['toml', 'env'],
  bash: ['sh', 'shell', 'zsh'],
  go: ['golang'],
});

/** Blocks in these languages are plain text on purpose. */
const PLAIN_TEXT = new Set(['text', 'txt', 'plain', 'output']);

function languageOf(code: Element): string | undefined {
  const classes = code.properties.className;
  if (!Array.isArray(classes)) return undefined;
  for (const name of classes) {
    if (typeof name === 'string' && name.startsWith('language-')) return name.slice(9);
  }
  return undefined;
}

/** Highlights `pre > code` blocks with `lowlight`. Unknown languages and plain text stay as they are. */
export function rehypeHighlightLite() {
  return (tree: Root) => {
    visit(tree, 'element', (node, _index, parent) => {
      if (node.tagName !== 'code' || parent?.type !== 'element' || parent.tagName !== 'pre') return;
      const lang = languageOf(node);
      if (!lang || PLAIN_TEXT.has(lang) || !lowlight.registered(lang)) return;
      const result = lowlight.highlight(lang, toString(node));
      node.children = result.children as Element['children'];
      const classes = node.properties.className;
      node.properties.className = [...(Array.isArray(classes) ? classes : []), 'hljs'];
    });
  };
}
