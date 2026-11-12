import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { parseFrontmatter } from '../src/data/frontmatter.ts';

const SUFFIX = '.md?frontmatter';

/** Handles `import x from './file.md?frontmatter'`: returns only the parsed frontmatter as JSON. */
export function frontmatterPlugin(): Plugin {
  return {
    name: 'python-journey:frontmatter',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith(SUFFIX)) return null;
      const path = id.slice(0, -'?frontmatter'.length);
      this.addWatchFile(path);
      try {
        const { data } = parseFrontmatter(readFileSync(path, 'utf8'));
        return `export default ${JSON.stringify(data)};`;
      } catch (error) {
        throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  };
}
