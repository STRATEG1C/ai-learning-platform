// Relative on purpose: this file also runs under tsx in scripts/check-content.ts.
import * as z from 'zod/mini';
import { parseFrontmatter, FrontmatterError } from './frontmatter';
import { scanMarkdown } from './markdownScan';
import { folderOrder, parseContentPath } from './paths';
import { BLOCK_KINDS, extractFencedBlocks, parseBlock } from './blocks';
import { extractQuizBlocks, parseQuiz } from './quiz';
import {
  categoryFrontmatterSchema,
  categoryMetaSchema,
  courseFrontmatterSchema,
  frontmatterSchema,
  lessonMetaSchema,
  courseMetaSchema,
  type LessonMetaFile,
  type QuizQuestion,
  type CourseMetaFile,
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
  /** Group titles by id (course files only). */
  groups: Record<string, string>;
  /** Markdown links outside code, with lines relative to `body`. */
  links: Array<{ href: string; line: number }>;
}

const EXTERNAL_LINK = /^(https?:|mailto:|#)/i;
/** A link to another lesson: `slug` in the same course, or `../course-id/slug`; an optional `#anchor`. */
const LESSON_LINK = /^(?:\.\.\/([a-z0-9-]+)\/)?([a-z0-9-]+)(?:#[\w-]+)?$/;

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

  interface Course {
    dir: string;
    meta: CourseMetaFile | null;
    lessons: Array<{ dir: string; meta: LessonMetaFile | null }>;
  }
  const courses = new Map<string, Course>();
  const courseFor = (dir: string): Course => {
    let course = courses.get(dir);
    if (!course) {
      course = { dir, meta: null, lessons: [] };
      courses.set(dir, course);
    }
    return course;
  };
  const localeFiles = new Map<string, { path: string; text: string; locale: string }>();
  /** Category folders: the text of category.json and of each locale file, by path. */
  const categoryDirs = new Map<string, { meta: string | null; locales: Map<string, string> }>();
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
    if (parsed.kind === 'categoryMeta' || parsed.kind === 'categoryLocale') {
      const category = categoryDirs.get(parsed.categoryDir) ?? { meta: null, locales: new Map() };
      categoryDirs.set(parsed.categoryDir, category);
      if (parsed.kind === 'categoryMeta') category.meta = text;
      else category.locales.set(parsed.locale, path);
      continue;
    }
    if (parsed.kind === 'courseMeta') {
      const course = courseFor(parsed.courseDir);
      const json = parseJson(text);
      if (!json.ok) {
        error(path, json.message);
        continue;
      }
      const result = courseMetaSchema.safeParse(json.value);
      if (!result.success) error(path, jsonIssues(result.error));
      else course.meta = result.data;
    } else if (parsed.kind === 'lessonMeta') {
      const course = courseFor(parsed.courseDir);
      const entry: Course['lessons'][number] = { dir: parsed.lessonDir, meta: null };
      course.lessons.push(entry);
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
        const course = courseFor(parsed.courseDir);
        if (!course.lessons.some((l) => l.dir === parsed.lessonDir)) {
          course.lessons.push({ dir: parsed.lessonDir, meta: null });
        }
      } else {
        courseFor(parsed.courseDir);
      }
      localeFiles.set(`${lessonKey(parsed.courseDir, lessonDir)}/${parsed.locale}`, {
        path,
        text,
        locale: parsed.locale,
      });
    }
  }
  // A lesson's meta.json is processed after its .md files in sort order, so dedupe lesson entries.
  for (const course of courses.values()) {
    const byDir = new Map<string, Course['lessons'][number]>();
    for (const lesson of course.lessons) {
      const existing = byDir.get(lesson.dir);
      if (!existing) byDir.set(lesson.dir, lesson);
      else if (lesson.meta) existing.meta = lesson.meta;
    }
    course.lessons = [...byDir.values()];
  }

  // 2. Categories, then per-course and per-lesson rules.
  const categoryIds = new Set<string>();
  const unusedCategories = new Map<string, string>();
  const seenCategoryNumbers = new Map<number, string>();
  for (const [dir, category] of [...categoryDirs].sort(([a], [b]) => a.localeCompare(b))) {
    const base = `categories/${dir}`;
    const metaPath = `${base}/category.json`;
    if (category.meta === null) error(metaPath, 'Missing category.json');
    else {
      const json = parseJson(category.meta);
      const result = json.ok ? categoryMetaSchema.safeParse(json.value) : null;
      if (!json.ok) error(metaPath, json.message);
      else if (result && !result.success) error(metaPath, jsonIssues(result.error));
      else if (result?.success) {
        const { id, number } = result.data;
        if (folderOrder(dir) !== number) {
          error(
            metaPath,
            `Folder prefix ${folderOrder(dir) ?? '(none)'} does not match number ${number}`,
          );
        }
        if (categoryIds.has(id)) error(metaPath, `Duplicate category id "${id}"`);
        categoryIds.add(id);
        unusedCategories.set(id, metaPath);
        const dup = seenCategoryNumbers.get(number);
        if (dup) error(metaPath, `Duplicate category number ${number} (also in ${dup})`);
        else seenCategoryNumbers.set(number, dir);
      }
    }
    if (!category.locales.has('en')) error(`${base}/en.md`, 'Missing required en.md');
    for (const [locale, path] of category.locales) {
      if (!supportedLocales.includes(locale)) {
        error(path, `Unsupported locale "${locale}" (supported: ${supportedLocales.join(', ')})`);
        continue;
      }
      try {
        const fm = categoryFrontmatterSchema.safeParse(
          parseFrontmatter(files.get(path) ?? '').data,
        );
        if (!fm.success) error(path, `Invalid frontmatter: ${jsonIssues(fm.error)}`);
      } catch (e) {
        error(path, e instanceof FrontmatterError ? e.message : String(e));
      }
    }
  }

  const seenCourseIds = new Map<string, string>();
  const seenCourseNumbers = new Map<number, string>();
  const seenLessonIds = new Map<string, string>();
  const enFiles: Array<{ course: string; lesson: string }> = [];

  const checkDoc = (
    path: string,
    text: string,
    kind: 'course' | 'lesson',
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
    const fm = (kind === 'course' ? courseFrontmatterSchema : frontmatterSchema).safeParse(
      parsed.data,
    );
    if (!fm.success) error(path, `Invalid frontmatter: ${jsonIssues(fm.error)}`);
    const offset =
      text.replace(/^\uFEFF/, '').split(/\r?\n/).length - parsed.body.split(/\r?\n/).length;
    const titles = fm.success ? (fm.data as { groups?: Record<string, string> }).groups : undefined;
    const groups = titles ?? {};
    const scan = scanMarkdown(parsed.body);
    const doc: LocaleDoc = {
      path,
      body: parsed.body,
      offset,
      quiz: null,
      groups,
      links: scan.links,
    };
    if (kind === 'lesson') {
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
      for (const blockKind of BLOCK_KINDS) {
        for (const block of extractFencedBlocks(parsed.body, blockKind)) {
          try {
            parseBlock(blockKind, block.source);
          } catch (e) {
            error(
              path,
              `Invalid ${blockKind} block: ${e instanceof Error ? e.message : String(e)}`,
              block.line + offset,
            );
          }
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
      for (const link of scan.links) {
        if (!EXTERNAL_LINK.test(link.href)) {
          error(
            path,
            `Links to lessons work only in lesson files: "${link.href}"`,
            link.line + offset,
          );
        }
      }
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

  /** Every regular lesson sits in exactly one group, the boss in none, and each group has a title. */
  const checkGroups = (
    metaPath: string,
    meta: CourseMetaFile,
    lessons: LessonMetaFile[],
    docs: Map<string, LocaleDoc | null>,
  ) => {
    const groups = meta.groups;
    const titled = (locale: string) => docs.get(locale)?.groups ?? {};
    if (!groups) {
      for (const [locale, doc] of docs) {
        if (doc && Object.keys(titled(locale)).length > 0) {
          error(doc.path, 'Group titles without groups in course.json');
        }
      }
      return;
    }
    const bySlug = new Map(lessons.map((l) => [l.slug, l]));
    const placed = new Map<string, string>();
    const ids = new Set<string>();
    for (const group of groups) {
      if (ids.has(group.id)) error(metaPath, `Duplicate group id "${group.id}"`);
      ids.add(group.id);
      for (const slug of group.lessons) {
        const lesson = bySlug.get(slug);
        if (!lesson) error(metaPath, `Group "${group.id}" lists unknown lesson "${slug}"`);
        else if (lesson.type === 'boss') {
          error(metaPath, `Group "${group.id}" lists the boss "${slug}" (it always comes last)`);
        }
        const other = placed.get(slug);
        if (other) error(metaPath, `Lesson "${slug}" is in groups "${other}" and "${group.id}"`);
        else placed.set(slug, group.id);
      }
      const en = docs.get('en');
      if (en && !titled('en')[group.id]) {
        error(en.path, `Missing title for group "${group.id}" in frontmatter "groups"`);
      }
    }
    for (const lesson of lessons) {
      if (lesson.type !== 'boss' && !placed.has(lesson.slug)) {
        error(metaPath, `Lesson "${lesson.slug}" is not in any group`);
      }
    }
    for (const [locale, doc] of docs) {
      if (!doc) continue;
      for (const id of Object.keys(titled(locale))) {
        if (!ids.has(id)) error(doc.path, `Title for unknown group "${id}"`);
      }
    }
  };

  /** Lesson docs whose links are checked once every course's lessons are known. */
  const linkDocs: Array<{ courseId: string | undefined; doc: LocaleDoc }> = [];

  const sortedCourses = [...courses.values()].sort((a, b) => a.dir.localeCompare(b.dir));
  const requiresById = new Map(
    sortedCourses.flatMap((c) => (c.meta ? [[c.meta.id, c.meta.requires.flat()] as const] : [])),
  );
  for (const course of sortedCourses) {
    const base = `courses/${course.dir}`;
    const metaPath = `${base}/course.json`;
    if (!files.has(metaPath)) error(metaPath, 'Missing course.json');
    const meta = course.meta;
    if (meta) {
      const prefix = folderOrder(course.dir);
      if (prefix !== meta.number) {
        error(metaPath, `Folder prefix ${prefix ?? '(none)'} does not match number ${meta.number}`);
      }
      const dupId = seenCourseIds.get(meta.id);
      if (dupId) error(metaPath, `Duplicate course id "${meta.id}" (also in ${dupId})`);
      else seenCourseIds.set(meta.id, course.dir);
      const dupNumber = seenCourseNumbers.get(meta.number);
      if (dupNumber)
        error(metaPath, `Duplicate course number ${meta.number} (also in ${dupNumber})`);
      else seenCourseNumbers.set(meta.number, course.dir);
      if (!categoryIds.has(meta.category)) {
        error(metaPath, `Unknown category "${meta.category}"`);
      }
      unusedCategories.delete(meta.category);
      const required = meta.requires.flat();
      for (const id of new Set(required)) {
        if (!requiresById.has(id)) error(metaPath, `Requires unknown course "${id}"`);
      }
      if (new Set(required).size < required.length) {
        error(metaPath, 'Requires the same course twice');
      }
      const cycle = requirementCycle(meta.id, requiresById);
      if (cycle) error(metaPath, `Requirements form a cycle: ${cycle.join(' → ')}`);
    }

    // Course locale files.
    const courseDocs = new Map<string, LocaleDoc | null>();
    for (const locale of supportedLocales) {
      const file = localeFiles.get(`${course.dir}//${locale}`);
      if (file) courseDocs.set(locale, checkDoc(file.path, file.text, 'course', locale));
    }
    if (!localeFiles.has(`${course.dir}//en`)) error(`${base}/en.md`, 'Missing required en.md');
    else enFiles.push({ course: course.dir, lesson: '' });

    const lessonMetas = course.lessons.flatMap((l) => (l.meta ? [l.meta] : []));
    if (meta?.status === 'planned') {
      if (course.lessons.length > 0) error(metaPath, 'A planned course must not have lessons');
    } else if (meta && lessonMetas.length === 0) {
      warn(metaPath, 'Course has no lessons');
    }
    if (meta) checkGroups(metaPath, meta, lessonMetas, courseDocs);

    // Lessons.
    const slugs = new Map<string, string>();
    let bossCount = 0;
    for (const lesson of [...course.lessons].sort((a, b) => a.dir.localeCompare(b.dir))) {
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
        }
        if (lm.type === 'boss' && lm.optional) error(lessonMetaPath, 'A boss cannot be optional');
        if ((lm.type === 'boss') !== (lm.order === 99)) {
          error(lessonMetaPath, 'type "boss" and order 99 must go together');
        }
        if (lm.type === 'boss') {
          bossCount += 1;
          if (bossCount === 2) error(lessonMetaPath, `More than one boss in course ${course.dir}`);
        }
        const dupLesson = seenLessonIds.get(lm.id);
        if (dupLesson)
          error(lessonMetaPath, `Duplicate lesson id "${lm.id}" (also in ${dupLesson})`);
        else seenLessonIds.set(lm.id, lessonBase);
        const dupSlug = slugs.get(lm.slug);
        if (dupSlug)
          error(lessonMetaPath, `Duplicate slug "${lm.slug}" in this course (also in ${dupSlug})`);
        else slugs.set(lm.slug, lesson.dir);
      }

      const docs = new Map<string, LocaleDoc | null>();
      for (const locale of supportedLocales) {
        const file = localeFiles.get(`${course.dir}/${lesson.dir}/${locale}`);
        if (file)
          docs.set(locale, checkDoc(file.path, file.text, 'lesson', locale, lm?.type === 'boss'));
      }
      if (!localeFiles.has(`${course.dir}/${lesson.dir}/en`)) {
        error(`${lessonBase}/en.md`, 'Missing required en.md');
      } else {
        enFiles.push({ course: course.dir, lesson: lesson.dir });
      }
      const en = docs.get('en');
      if (en) {
        for (const [locale, doc] of docs) if (locale !== 'en' && doc) compareQuiz(en, doc);
      }
      for (const doc of docs.values()) if (doc) linkDocs.push({ courseId: meta?.id, doc });
    }
  }

  for (const metaPath of unusedCategories.values()) warn(metaPath, 'Category has no courses');

  // Links between lessons: `[Title](slug)` or `[Title](../course-id/slug)`.
  const slugsByCourse = new Map(
    sortedCourses.flatMap((c) =>
      c.meta
        ? [[c.meta.id, new Set(c.lessons.flatMap((l) => (l.meta ? [l.meta.slug] : [])))] as const]
        : [],
    ),
  );
  for (const { courseId, doc } of linkDocs) {
    for (const { href, line } of doc.links) {
      if (EXTERNAL_LINK.test(href)) continue;
      const match = LESSON_LINK.exec(href);
      if (!match) {
        error(
          doc.path,
          `Unsupported link "${href}" (use "slug" or "../course-id/slug")`,
          line + doc.offset,
        );
        continue;
      }
      const target = match[1] ?? courseId;
      const slug = match[2] ?? '';
      if (!target || !slugsByCourse.get(target)?.has(slug)) {
        error(doc.path, `Link to unknown lesson "${href}"`, line + doc.offset);
      }
    }
  }

  // 3. Coverage: share of course + lesson .md files present per locale.
  const coverage: CheckResult['coverage'] = {};
  for (const locale of supportedLocales) {
    const present = enFiles.filter(({ course, lesson }) =>
      localeFiles.has(`${course}/${lesson}/${locale}`),
    ).length;
    coverage[locale] = { files: present, total: enFiles.length };
  }

  return { errors, warnings, coverage, drafts };
}

/** A path of requirements that leads from `start` back to itself, or null. */
function requirementCycle(start: string, requiresById: Map<string, string[]>): string[] | null {
  const seen = new Set<string>();
  const walk = (id: string, path: string[]): string[] | null => {
    for (const next of requiresById.get(id) ?? []) {
      if (next === start) return [...path, next];
      if (seen.has(next)) continue;
      seen.add(next);
      const found = walk(next, [...path, next]);
      if (found) return found;
    }
    return null;
  };
  return walk(start, [start]);
}
