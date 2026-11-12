import type { Root } from 'mdast';
import remarkDirective from 'remark-directive';
import remarkParse from 'remark-parse';
import { unified, type Plugin } from 'unified';
import { VFile } from 'vfile';

/** Parses Markdown with the plugin under test and returns the transformed mdast tree. */
export function runRemark(markdown: string, plugin: Plugin<[], Root>): Root {
  const processor = unified().use(remarkParse).use(remarkDirective).use(plugin);
  const file = new VFile(markdown);
  return processor.runSync(processor.parse(file), file) as Root;
}
