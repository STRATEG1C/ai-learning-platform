/** A locale file is `xx.md` or `xx-YY.md` (lowercase language code). */
const LOCALE_FILE = /^([a-z]{2,3}(?:-[A-Za-z]{2,4})?)\.md$/;

export type ContentPath =
  | { kind: 'categoryMeta'; categoryDir: string }
  | { kind: 'categoryLocale'; categoryDir: string; locale: string }
  | { kind: 'courseMeta'; courseDir: string }
  | { kind: 'courseLocale'; courseDir: string; locale: string }
  | { kind: 'lessonMeta'; courseDir: string; lessonDir: string }
  | { kind: 'lessonLocale'; courseDir: string; lessonDir: string; locale: string };

/** Parses a content file path (glob key or file-system path) into its parts. */
export function parseContentPath(path: string): ContentPath | null {
  const clean = path.replace(/[?#].*$/, '').replace(/\\/g, '/');
  const category = /(?:^|\/)categories\/([^/]+)\/([^/]+)$/.exec(clean);
  if (category?.[1] && category[2]) {
    const [, categoryDir, file] = category;
    if (file === 'category.json') return { kind: 'categoryMeta', categoryDir };
    const locale = LOCALE_FILE.exec(file)?.[1];
    return locale ? { kind: 'categoryLocale', categoryDir, locale } : null;
  }
  const match = /(?:^|\/)courses\/(.+)$/.exec(clean);
  if (!match || !match[1]) return null;
  const parts = match[1].split('/');
  const [courseDir, second, third, fourth] = parts;
  if (!courseDir) return null;
  if (parts.length === 2) {
    if (second === 'course.json') return { kind: 'courseMeta', courseDir };
    const locale = LOCALE_FILE.exec(second ?? '')?.[1];
    if (locale) return { kind: 'courseLocale', courseDir, locale };
    return null;
  }
  if (parts.length === 4 && second === 'lessons' && third) {
    if (fourth === 'meta.json') return { kind: 'lessonMeta', courseDir, lessonDir: third };
    const locale = LOCALE_FILE.exec(fourth ?? '')?.[1];
    if (locale) return { kind: 'lessonLocale', courseDir, lessonDir: third, locale };
  }
  return null;
}

/** Reads the two-digit order prefix of a folder name (`03-strings` → 3). */
export function folderOrder(dir: string): number | null {
  const match = /^(\d{2})-/.exec(dir);
  return match && match[1] ? Number(match[1]) : null;
}
