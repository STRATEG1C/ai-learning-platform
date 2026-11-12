import { parse } from 'yaml';

export class FrontmatterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrontmatterError';
  }
}

/** Splits a Markdown file into its YAML frontmatter and body. Does not validate `data`. */
export function parseFrontmatter(source: string): { data: unknown; body: string } {
  const text = source.replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trimEnd() !== '---') {
    throw new FrontmatterError('Missing frontmatter: the file must start with a "---" line');
  }
  const end = lines.findIndex((line, index) => index > 0 && line.trimEnd() === '---');
  if (end === -1) {
    throw new FrontmatterError('Unclosed frontmatter: no closing "---" line found');
  }
  let data: unknown;
  try {
    data = parse(lines.slice(1, end).join('\n'));
  } catch (error) {
    throw new FrontmatterError(
      `Invalid YAML in frontmatter: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const body = lines
    .slice(end + 1)
    .join('\n')
    .replace(/^(?:[ \t]*\n)+/, '');
  return { data, body };
}
