export interface MarkdownScan {
  headings: Array<{ text: string; line: number }>;
  directives: Array<{ name: string; line: number }>;
  /** Line numbers of code fences opened without a language. */
  fencesWithoutLanguage: number[];
  /** Targets of Markdown links `[text](href)`, outside code. */
  links: Array<{ href: string; line: number }>;
}

/** Line-based scan that ignores everything inside fenced code blocks. */
export function scanMarkdown(body: string): MarkdownScan {
  const result: MarkdownScan = {
    headings: [],
    directives: [],
    fencesWithoutLanguage: [],
    links: [],
  };
  let fence: string | null = null;
  body.split(/\r?\n/).forEach((text, index) => {
    const line = index + 1;
    const fenceMatch = /^(`{3,})(.*)$/.exec(text);
    if (fence) {
      if (
        fenceMatch &&
        fenceMatch[1] &&
        fenceMatch[1].length >= fence.length &&
        !fenceMatch[2]?.trim()
      ) {
        fence = null;
      }
      return;
    }
    if (fenceMatch && fenceMatch[1]) {
      fence = fenceMatch[1];
      if (!fenceMatch[2]?.trim()) result.fencesWithoutLanguage.push(line);
      return;
    }
    const prose = text.replace(/(`+)[^`]*?\1/g, '');
    for (const link of prose.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      if (link[1]) result.links.push({ href: link[1], line });
    }
    const heading = /^##\s+(.+?)\s*#*\s*$/.exec(text);
    if (heading && heading[1]) {
      result.headings.push({ text: heading[1], line });
      return;
    }
    const directive = /^:::([A-Za-z][\w-]*)/.exec(text);
    if (directive && directive[1]) result.directives.push({ name: directive[1], line });
  });
  return result;
}
