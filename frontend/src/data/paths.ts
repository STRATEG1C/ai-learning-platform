/** A locale file is `xx.md` or `xx-YY.md` (lowercase language code). */
const LOCALE_FILE = /^([a-z]{2,3}(?:-[A-Za-z]{2,4})?)\.md$/;

export type ContentPath =
  | { kind: 'sectionMeta'; sectionDir: string }
  | { kind: 'sectionLocale'; sectionDir: string; locale: string }
  | { kind: 'lessonMeta'; sectionDir: string; lessonDir: string }
  | { kind: 'lessonLocale'; sectionDir: string; lessonDir: string; locale: string };

/** Parses a content file path (glob key or file-system path) into its parts. */
export function parseContentPath(path: string): ContentPath | null {
  const clean = path.replace(/[?#].*$/, '').replace(/\\/g, '/');
  const match = /(?:^|\/)sections\/(.+)$/.exec(clean);
  if (!match || !match[1]) return null;
  const parts = match[1].split('/');
  const [sectionDir, second, third, fourth] = parts;
  if (!sectionDir) return null;
  if (parts.length === 2) {
    if (second === 'section.json') return { kind: 'sectionMeta', sectionDir };
    const locale = LOCALE_FILE.exec(second ?? '')?.[1];
    if (locale) return { kind: 'sectionLocale', sectionDir, locale };
    return null;
  }
  if (parts.length === 4 && second === 'lessons' && third) {
    if (fourth === 'meta.json') return { kind: 'lessonMeta', sectionDir, lessonDir: third };
    const locale = LOCALE_FILE.exec(fourth ?? '')?.[1];
    if (locale) return { kind: 'lessonLocale', sectionDir, lessonDir: third, locale };
  }
  return null;
}

/** Reads the two-digit order prefix of a folder name (`03-strings` → 3). */
export function folderOrder(dir: string): number | null {
  const match = /^(\d{2})-/.exec(dir);
  return match && match[1] ? Number(match[1]) : null;
}
