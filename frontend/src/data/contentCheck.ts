// Relative on purpose: this file also runs under tsx in scripts/check-content.ts.
import * as z from 'zod/mini';
import { MAP_BOTTOM_MARGIN, MAP_MAX_X, MAP_MIN_X, MAP_MIN_Y } from '../domain/mapBounds';
import { parseFrontmatter, FrontmatterError } from './frontmatter';
import { scanMarkdown } from './markdownScan';
import { folderOrder, parseContentPath } from './paths';
import { extractQuizBlocks, parseQuiz } from './quiz';
import {
  frontmatterSchema,
  lessonMetaSchema,
  sectionMetaSchema,
  type LessonMetaFile,
  type QuizQuestion,
  type SectionMetaFile,
} from './schemas';

// zod/mini has no error messages of its own. The report is for authors, so load the English ones.
z.config(z.locales.en());

export interface Issue {
  path: string;
  line?: number;
  message: string;
}

export interface CheckResult {
  errors: Issue[];
  warnings: Issue[];
  coverage: Record<string, { files: number; total: number }>;
  /** Lesson ids with status "draft". */
  drafts: string[];
}

const LESSON_HEADINGS = [
  '🎯 Goal',
  '📖 Explanation',
  '🛠 Try it',
  '⚠️ Common mistakes',
  '❓ Quiz',
  '🧾 Recap',
];
const QUIZ_HEADING = '❓ Quiz';
const KNOWN_DIRECTIVES = new Set(['tip', 'warning', 'note', 'solution']);
const IGNORED_FILES = /(^|\/)(\.gitkeep|README\.md)$/;

function jsonIssues(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false; message: string } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (error) {
    return {
      ok: false,
      message: `Invalid JSON: ${error instanceof Error ? error.message : error}`,
    };
  }
}

interface LocaleDoc {
  path: string;
  body: string;
  /** Number of body lines before `body` starts (so reported lines point into the file). */
  offset: number;
  quiz: QuizQuestion[] | null;
}

/** Checks the whole content folder. Pure: gets file paths (relative to content/) and texts. */
export function checkContent(
  files: Map<string, string>,
  supportedLocales: readonly string[],
): CheckResult {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const drafts: string[] = [];
  const error = (path: string, message: string, line?: number) =>
    errors.push(line === undefined ? { path, message } : { path, line, message });
  const warn = (path: string, message: string, line?: number) =>
    warnings.push(line === undefined ? { path, message } : { path, line, message });

  interface Section {
    dir: string;
    meta: SectionMetaFile | null;
    lessons: Array<{ dir: string; meta: LessonMetaFile | null }>;
  }
  const sections = new Map<string, Section>();
  const sectionFor = (dir: string): Section => {
    let section = sections.get(dir);
    if (!section) {
      section = { dir, meta: null, lessons: [] };
      sections.set(dir, section);
    }
    return section;
  };
  const localeFiles = new Map<string, { path: string; text: string; locale: string }>();
  const lessonKey = (s: string, l: string) => `${s}/${l}`;

  // 1. Classify every file.
  const sortedPaths = [...files.keys()].sort();
  for (const path of sortedPaths) {
    const text = files.get(path) ?? '';
    const parsed = parseContentPath(path);
    if (!parsed) {
      if (!IGNORED_FILES.test(path))
        warn(path, 'Unrecognized file (not part of the content model)');
      continue;
    }
    if (parsed.kind === 'sectionMeta') {
      const section = sectionFor(parsed.sectionDir);
      const json = parseJson(text);
      if (!json.ok) {
        error(path, json.message);
        continue;
      }
      const result = sectionMetaSchema.safeParse(json.value);
      if (!result.success) error(path, jsonIssues(result.error));
      else section.meta = result.data;
    } else if (parsed.kind === 'lessonMeta') {
      const section = sectionFor(parsed.sectionDir);
      const entry: Section['lessons'][number] = { dir: parsed.lessonDir, meta: null };
      section.lessons.push(entry);
      const json = parseJson(text);
      if (!json.ok) {
        error(path, json.message);
        continue;
      }
      const result = lessonMetaSchema.safeParse(json.value);
      if (!result.success) error(path, jsonIssues(result.error));
      else entry.meta = result.data;
    } else {
      if (!supportedLocales.includes(parsed.locale)) {
        error(
          path,
          `Unsupported locale "${parsed.locale}" (supported: ${supportedLocales.join(', ')})`,
        );
        continue;
      }
      const lessonDir = parsed.kind === 'lessonLocale' ? parsed.lessonDir : '';
      if (parsed.kind === 'lessonLocale') {
        const section = sectionFor(parsed.sectionDir);
        if (!section.lessons.some((l) => l.dir === parsed.lessonDir)) {
          section.lessons.push({ dir: parsed.lessonDir, meta: null });
        }
      } else {
        sectionFor(parsed.sectionDir);
      }
      localeFiles.set(`${lessonKey(parsed.sectionDir, lessonDir)}/${parsed.locale}`, {
        path,
        text,
        locale: parsed.locale,
      });
    }
  }
  // A lesson's meta.json is processed after its .md files in sort order, so dedupe lesson entries.
  for (const section of sections.values()) {
    const byDir = new Map<string, Section['lessons'][number]>();
    for (const lesson of section.lessons) {
      const existing = byDir.get(lesson.dir);
      if (!existing) byDir.set(lesson.dir, lesson);
      else if (lesson.meta) existing.meta = lesson.meta;
    }
    section.lessons = [...byDir.values()];
  }

  // 2. Per-section and per-lesson rules.
  const seenSectionIds = new Map<string, string>();
  const seenSectionNumbers = new Map<number, string>();
  const seenLessonIds = new Map<string, string>();
  const enFiles: Array<{ section: string; lesson: string }> = [];

  const checkDoc = (
    path: string,
    text: string,
    kind: 'section' | 'lesson',
    locale: string,
    isBoss = false,
  ): LocaleDoc | null => {
    let parsed: { data: unknown; body: string };
    try {
      parsed = parseFrontmatter(text);
    } catch (e) {
      error(path, e instanceof FrontmatterError ? e.message : String(e));
      return null;
    }
    const fm = frontmatterSchema.safeParse(parsed.data);
    if (!fm.success) error(path, `Invalid frontmatter: ${jsonIssues(fm.error)}`);
    const offset =
      text.replace(/^\uFEFF/, '').split(/\r?\n/).length - parsed.body.split(/\r?\n/).length;
    const doc: LocaleDoc = { path, body: parsed.body, offset, quiz: null };
    if (kind === 'lesson') {
      const scan = scanMarkdown(parsed.body);
      // Headings are translated, so only the English file is checked. Bosses have no quiz.
      if (locale === 'en') {
        const headings = scan.headings.map((h) => h.text);
        for (const expected of LESSON_HEADINGS) {
          if (isBoss && expected === QUIZ_HEADING) continue;
          if (!headings.includes(expected)) warn(path, `Missing template heading "## ${expected}"`);
        }
      }
      const blocks = extractQuizBlocks(parsed.body);
      const second = blocks[1];
      if (second)
        error(path, 'More than one quiz block (only one is allowed)', second.line + offset);
      const first = blocks[0];
      // A regular lesson is completed by its quiz, so it needs one. A boss level has none.
      if (!isBoss && !first) error(path, 'A regular lesson needs a quiz block');
      if (isBoss && first) {
        error(path, 'A boss level must not have a quiz block', first.line + offset);
      }
      if (first) {
        try {
          doc.quiz = parseQuiz(first.source);
          const answers = new Set(doc.quiz.map((q) => q.answer));
          // Translations must keep the answers (compareQuiz), so only English is checked.
          if (locale === 'en' && doc.quiz.length >= 2 && answers.size === 1) {
            warn(
              path,
              `Quiz answers are all at position ${[...answers][0]}; vary them`,
              first.line + offset,
            );
          }
        } catch (e) {
          error(
            path,
            `Invalid quiz: ${e instanceof Error ? e.message : String(e)}`,
            first.line + offset,
          );
        }
      }
      for (const d of scan.directives) {
        if (!KNOWN_DIRECTIVES.has(d.name)) {
          warn(path, `Unknown directive ":::${d.name}"`, d.line + offset);
        }
      }
      for (const line of scan.fencesWithoutLanguage) {
        warn(path, 'Code block without a language', line + offset);
      }
    } else {
      const scan = scanMarkdown(parsed.body);
      for (const d of scan.directives) {
        if (!KNOWN_DIRECTIVES.has(d.name))
          warn(path, `Unknown directive ":::${d.name}"`, d.line + offset);
      }
      for (const line of scan.fencesWithoutLanguage) {
        warn(path, 'Code block without a language', line + offset);
      }
    }
    return doc;
  };

  const compareQuiz = (en: LocaleDoc, other: LocaleDoc) => {
    if (!en.quiz || !other.quiz) return;
    if (en.quiz.length !== other.quiz.length) {
      error(other.path, `Quiz has ${other.quiz.length} questions, English has ${en.quiz.length}`);
      return;
    }
    en.quiz.forEach((question, index) => {
      if (question.answer !== other.quiz?.[index]?.answer) {
        error(
          other.path,
          `Quiz question ${index + 1}: answer ${other.quiz?.[index]?.answer} differs from English (${question.answer})`,
        );
      }
    });
  };

  const sortedSections = [...sections.values()].sort((a, b) => a.dir.localeCompare(b.dir));
  for (const section of sortedSections) {
    const base = `sections/${section.dir}`;
    const metaPath = `${base}/section.json`;
    if (!files.has(metaPath)) error(metaPath, 'Missing section.json');
    const meta = section.meta;
    if (meta) {
      const prefix = folderOrder(section.dir);
      if (prefix !== meta.number) {
        error(metaPath, `Folder prefix ${prefix ?? '(none)'} does not match number ${meta.number}`);
      }
      const dupId = seenSectionIds.get(meta.id);
      if (dupId) error(metaPath, `Duplicate section id "${meta.id}" (also in ${dupId})`);
      else seenSectionIds.set(meta.id, section.dir);
      const dupNumber = seenSectionNumbers.get(meta.number);
      if (dupNumber)
        error(metaPath, `Duplicate section number ${meta.number} (also in ${dupNumber})`);
      else seenSectionNumbers.set(meta.number, section.dir);
    }

    // Section locale files.
    for (const locale of supportedLocales) {
      const file = localeFiles.get(`${section.dir}//${locale}`);
      if (file) checkDoc(file.path, file.text, 'section', locale);
    }
    if (!localeFiles.has(`${section.dir}//en`)) error(`${base}/en.md`, 'Missing required en.md');
    else enFiles.push({ section: section.dir, lesson: '' });

    if (section.meta && section.lessons.filter((l) => l.meta).length === 0) {
      warn(metaPath, 'Section has no lessons');
    }

    // Lessons.
    const slugs = new Map<string, string>();
    let bossCount = 0;
    for (const lesson of [...section.lessons].sort((a, b) => a.dir.localeCompare(b.dir))) {
      const lessonBase = `${base}/lessons/${lesson.dir}`;
      const lessonMetaPath = `${lessonBase}/meta.json`;
      if (!files.has(lessonMetaPath)) error(lessonMetaPath, 'Missing meta.json');
      const lm = lesson.meta;
      if (lm) {
        if (lm.status === 'draft') drafts.push(lm.id);
        const prefix = folderOrder(lesson.dir);
        if (prefix !== lm.order) {
          error(
            lessonMetaPath,
            `Folder prefix ${prefix ?? '(none)'} does not match order ${lm.order}`,
          );
        }
        if (meta) {
          const expected =
            lm.type === 'boss'
              ? `${meta.number}.B`
              : `${meta.number}.${String(lm.order).padStart(2, '0')}`;
          if (lm.id !== expected) {
            error(lessonMetaPath, `Lesson id "${lm.id}" should be "${expected}"`);
          }
          if (lm.map && lm.map.y > meta.mapHeight) {
            error(
              lessonMetaPath,
              `map.y ${lm.map.y} is outside the section (mapHeight ${meta.mapHeight})`,
            );
          } else if (lm.map) {
            // The map moves nodes that are too close to the banner or the edges. Say so here.
            const { x, y } = lm.map;
            const maxY = meta.mapHeight - MAP_BOTTOM_MARGIN;
            if (y < MAP_MIN_Y) {
              warn(
                lessonMetaPath,
                `map.y ${y} is inside the banner area (use ${MAP_MIN_Y} or more); the map will move it`,
              );
            } else if (y > maxY) {
              warn(
                lessonMetaPath,
                `map.y ${y} is too close to the bottom (use ${maxY} or less); the map will move it`,
              );
            }
            if (x < MAP_MIN_X || x > MAP_MAX_X) {
              warn(
                lessonMetaPath,
                `map.x ${x} is too close to the edge (use ${MAP_MIN_X} to ${MAP_MAX_X}); the map will move it`,
              );
            }
          }
        }
        if ((lm.type === 'boss') !== (lm.order === 99)) {
          error(lessonMetaPath, 'type "boss" and order 99 must go together');
        }
        if (lm.type === 'boss') {
          bossCount += 1;
          if (bossCount === 2)
            error(lessonMetaPath, `More than one boss in section ${section.dir}`);
        }
        const dupLesson = seenLessonIds.get(lm.id);
        if (dupLesson)
          error(lessonMetaPath, `Duplicate lesson id "${lm.id}" (also in ${dupLesson})`);
        else seenLessonIds.set(lm.id, lessonBase);
        const dupSlug = slugs.get(lm.slug);
        if (dupSlug)
          error(lessonMetaPath, `Duplicate slug "${lm.slug}" in this section (also in ${dupSlug})`);
        else slugs.set(lm.slug, lesson.dir);
      }

      const docs = new Map<string, LocaleDoc | null>();
      for (const locale of supportedLocales) {
        const file = localeFiles.get(`${section.dir}/${lesson.dir}/${locale}`);
        if (file)
          docs.set(locale, checkDoc(file.path, file.text, 'lesson', locale, lm?.type === 'boss'));
      }
      if (!localeFiles.has(`${section.dir}/${lesson.dir}/en`)) {
        error(`${lessonBase}/en.md`, 'Missing required en.md');
      } else {
        enFiles.push({ section: section.dir, lesson: lesson.dir });
      }
      const en = docs.get('en');
      if (en) {
        for (const [locale, doc] of docs) if (locale !== 'en' && doc) compareQuiz(en, doc);
      }
    }
  }

  // 3. Coverage: share of section + lesson .md files present per locale.
  const coverage: CheckResult['coverage'] = {};
  for (const locale of supportedLocales) {
    const present = enFiles.filter(({ section, lesson }) =>
      localeFiles.has(`${section}/${lesson}/${locale}`),
    ).length;
    coverage[locale] = { files: present, total: enFiles.length };
  }

  return { errors, warnings, coverage, drafts };
}
