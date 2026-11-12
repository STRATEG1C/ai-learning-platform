/**
 * Splitting a Markdown file into frontmatter and body, without a YAML parser.
 * This file must stay free of heavy imports: the app uses it at runtime (the `yaml` library
 * is only for the build step and `content:check`, see `frontmatter.ts`).
 */

export class FrontmatterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrontmatterError';
  }
}

/** Finds the frontmatter block. Handles a BOM and CRLF line ends. */
export function splitFrontmatter(source: string): { yaml: string; body: string } {
  const text = source.replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trimEnd() !== '---') {
    throw new FrontmatterError('Missing frontmatter: the file must start with a "---" line');
  }
  const end = lines.findIndex((line, index) => index > 0 && line.trimEnd() === '---');
  if (end === -1) {
    throw new FrontmatterError('Unclosed frontmatter: no closing "---" line found');
  }
  const body = lines
    .slice(end + 1)
    .join('\n')
    .replace(/^(?:[ \t]*\n)+/, '');
  return { yaml: lines.slice(1, end).join('\n'), body };
}

/** The Markdown body of a file, without its frontmatter. Doesn't parse the YAML. */
export function stripFrontmatter(source: string): string {
  return splitFrontmatter(source).body;
}
