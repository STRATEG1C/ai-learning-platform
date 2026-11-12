import { parse } from 'yaml';
import { FrontmatterError, splitFrontmatter } from './frontmatterBlock.ts';

export { FrontmatterError };

/**
 * Splits a Markdown file into its YAML frontmatter and body. Does not validate `data`.
 * Parses the YAML, so only the build step and `content:check` use it. The app uses `stripFrontmatter`.
 */
export function parseFrontmatter(source: string): { data: unknown; body: string } {
  const { yaml, body } = splitFrontmatter(source);
  let data: unknown;
  try {
    data = parse(yaml);
  } catch (error) {
    throw new FrontmatterError(
      `Invalid YAML in frontmatter: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return { data, body };
}
