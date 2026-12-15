import type * as z from 'zod/mini';
import { isLocale, SUPPORTED_LOCALES, type Locale } from '../i18n/locales';
import type {
  Catalog,
  Category,
  Course,
  CourseGroup,
  LessonContent,
  LessonMeta,
} from '../domain/types';
import {
  ContentNotFoundError,
  ContentValidationError,
  type ContentRepository,
} from './contentRepository';
import { stripFrontmatter } from './frontmatterBlock';
import { parseContentPath } from './paths';
import {
  categoryFrontmatterSchema,
  categoryMetaSchema,
  courseFrontmatterSchema,
  courseMetaSchema,
  indexedFrontmatterSchema,
  lessonMetaSchema,
  type CourseFrontmatter,
  type CategoryMetaFile,
  type CourseMetaFile,
  type Frontmatter,
  type LessonMetaFile,
} from './schemas';

export interface ContentSources {
  /** Eager category.json and category locale frontmatter, keyed by path. */
  categoryMeta: Record<string, unknown>;
  categoryFrontmatter: Record<string, unknown>;
  /** Eager JSON, keyed by path. */
  courseMeta: Record<string, unknown>;
  lessonMeta: Record<string, unknown>;
  /** Eager frontmatter of every locale file (courses and lessons). */
  frontmatter: Record<string, unknown>;
  /** Lazy raw Markdown of every locale file (courses and lessons). */
  bodies: Record<string, () => Promise<string>>;
}

interface LocaleFile {
  path: string;
  frontmatter: Frontmatter & Pick<CourseFrontmatter, 'groups'>;
}

interface CourseEntry {
  meta: CourseMetaFile;
  dir: string;
  files: Map<Locale, LocaleFile>;
  lessons: LessonEntry[];
}

interface LessonEntry {
  meta: LessonMetaFile;
  dir: string;
  courseDir: string;
  files: Map<Locale, LocaleFile>;
}

function formatIssues(error: z.core.$ZodError): string {
  return error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
}

function validate<T extends z.ZodMiniType>(schema: T, data: unknown, path: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) throw new ContentValidationError(path, formatIssues(result.error));
  return result.data;
}

export function createLocalContentRepository(sources: ContentSources): ContentRepository {
  // Index of every supported-locale file by "<courseDir>/<lessonDir or ''>/<locale>".
  const fileKey = (courseDir: string, lessonDir: string, locale: string) =>
    `${courseDir}/${lessonDir}/${locale}`;
  const frontmatterPaths = new Map<string, string>();
  const bodyLoaders = new Map<string, () => Promise<string>>();

  function indexFile(path: string): { key: string; locale: Locale } | null {
    const parsed = parseContentPath(path);
    if (!parsed) return null;
    if (parsed.kind !== 'courseLocale' && parsed.kind !== 'lessonLocale') return null;
    if (!isLocale(parsed.locale)) return null;
    const lessonDir = parsed.kind === 'lessonLocale' ? parsed.lessonDir : '';
    return { key: fileKey(parsed.courseDir, lessonDir, parsed.locale), locale: parsed.locale };
  }

  for (const path of Object.keys(sources.frontmatter)) {
    const info = indexFile(path);
    if (info) frontmatterPaths.set(info.key, path);
  }
  for (const [path, loader] of Object.entries(sources.bodies)) {
    const info = indexFile(path);
    if (info) bodyLoaders.set(info.key, loader);
  }

  let base: CourseEntry[] | null = null;
  let categoryBase: Array<{ meta: CategoryMetaFile; titles: Map<Locale, string> }> | null = null;

  /** Validates every category once; titles by locale. */
  function loadCategories() {
    if (categoryBase) return categoryBase;
    const titles = new Map<string, Map<Locale, string>>();
    for (const [path, data] of Object.entries(sources.categoryFrontmatter)) {
      const parsed = parseContentPath(path);
      if (parsed?.kind !== 'categoryLocale' || !isLocale(parsed.locale)) continue;
      const { title } = validate(categoryFrontmatterSchema, data, path);
      const byLocale = titles.get(parsed.categoryDir) ?? new Map<Locale, string>();
      byLocale.set(parsed.locale, title);
      titles.set(parsed.categoryDir, byLocale);
    }
    const entries = Object.entries(sources.categoryMeta).flatMap(([path, data]) => {
      const parsed = parseContentPath(path);
      if (parsed?.kind !== 'categoryMeta') return [];
      const byLocale = titles.get(parsed.categoryDir);
      if (!byLocale?.has('en')) {
        throw new ContentValidationError(
          `categories/${parsed.categoryDir}/en.md`,
          'required English file is missing',
        );
      }
      return [{ meta: validate(categoryMetaSchema, data, path), titles: byLocale }];
    });
    categoryBase = entries.sort((a, b) => a.meta.number - b.meta.number);
    return categoryBase;
  }

  function loadFiles(courseDir: string, lessonDir: string): Map<Locale, LocaleFile> {
    const files = new Map<Locale, LocaleFile>();
    for (const locale of SUPPORTED_LOCALES) {
      const path = frontmatterPaths.get(fileKey(courseDir, lessonDir, locale));
      if (path === undefined) continue;
      const schema = lessonDir === '' ? courseFrontmatterSchema : indexedFrontmatterSchema;
      files.set(locale, { path, frontmatter: validate(schema, sources.frontmatter[path], path) });
    }
    return files;
  }

  /** Validates the whole catalog once and caches the result. */
  function loadBase(): CourseEntry[] {
    if (base) return base;
    const categoryIds = new Set(loadCategories().map((c) => c.meta.id));
    const courses = new Map<string, CourseEntry>();
    for (const [path, data] of Object.entries(sources.courseMeta)) {
      const parsed = parseContentPath(path);
      if (parsed?.kind !== 'courseMeta') continue;
      const files = loadFiles(parsed.courseDir, '');
      if (!files.has('en')) {
        throw new ContentValidationError(
          `courses/${parsed.courseDir}/en.md`,
          'required English file is missing',
        );
      }
      const meta = validate(courseMetaSchema, data, path);
      if (!categoryIds.has(meta.category)) {
        throw new ContentValidationError(path, `unknown category "${meta.category}"`);
      }
      courses.set(parsed.courseDir, {
        meta,
        dir: parsed.courseDir,
        files,
        lessons: [],
      });
    }
    for (const [path, data] of Object.entries(sources.lessonMeta)) {
      const parsed = parseContentPath(path);
      if (parsed?.kind !== 'lessonMeta') continue;
      const course = courses.get(parsed.courseDir);
      if (!course) continue;
      const files = loadFiles(parsed.courseDir, parsed.lessonDir);
      if (!files.has('en')) {
        throw new ContentValidationError(
          `courses/${parsed.courseDir}/lessons/${parsed.lessonDir}/en.md`,
          'required English file is missing',
        );
      }
      course.lessons.push({
        meta: validate(lessonMetaSchema, data, path),
        dir: parsed.lessonDir,
        courseDir: parsed.courseDir,
        files,
      });
    }
    const ordered = [...courses.values()].sort((a, b) => a.meta.number - b.meta.number);
    for (const course of ordered) course.lessons.sort((a, b) => a.meta.order - b.meta.order);
    base = ordered;
    return ordered;
  }

  /** Picks `locale`'s file if it exists, otherwise English. */
  function pick(files: Map<Locale, LocaleFile>, locale: Locale) {
    const own = files.get(locale);
    if (own) return { file: own, locale, isFallback: false };
    const en = files.get('en');
    if (!en) throw new ContentNotFoundError('English file missing'); // loadBase guarantees en
    return { file: en, locale: 'en' as const, isFallback: locale !== 'en' };
  }

  function toLessonMeta(course: CourseEntry, lesson: LessonEntry, locale: Locale): LessonMeta {
    const { file, isFallback } = pick(lesson.files, locale);
    return {
      id: lesson.meta.id,
      slug: lesson.meta.slug,
      courseId: course.meta.id,
      order: lesson.meta.order,
      type: lesson.meta.type,
      xp: lesson.meta.xp,
      durationMin: lesson.meta.durationMin,
      optional: lesson.meta.optional,
      status: lesson.meta.status,
      title: file.frontmatter.title,
      summary: file.frontmatter.summary,
      // Counted at build time from the English file (`content:check` keeps translations in step).
      quizSize: lesson.files.get('en')?.frontmatter.quizSize ?? 0,
      isFallback,
    };
  }

  /** Group titles come from the locale's file, then English, then the group id. */
  function toGroups(course: CourseEntry, locale: Locale, lessons: LessonMeta[]): CourseGroup[] {
    const idBySlug = new Map(lessons.map((l) => [l.slug, l.id]));
    return (course.meta.groups ?? []).map((group) => ({
      id: group.id,
      title:
        course.files.get(locale)?.frontmatter.groups?.[group.id] ??
        course.files.get('en')?.frontmatter.groups?.[group.id] ??
        group.id,
      icon: group.icon ?? 'book',
      lessonIds: group.lessons.flatMap((slug) => idBySlug.get(slug) ?? []),
    }));
  }

  async function readBody(
    courseDir: string,
    lessonDir: string,
    locale: Locale,
    path: string,
  ): Promise<string> {
    const loader = bodyLoaders.get(fileKey(courseDir, lessonDir, locale));
    if (!loader) throw new ContentNotFoundError(`No Markdown source for ${path}`);
    try {
      return stripFrontmatter(await loader());
    } catch (error) {
      if (error instanceof ContentNotFoundError) throw error;
      throw new ContentValidationError(
        path,
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  function findCourse(courseId: string): CourseEntry {
    const course = loadBase().find((s) => s.meta.id === courseId);
    if (!course) throw new ContentNotFoundError(`Unknown course "${courseId}"`);
    return course;
  }

  return {
    getCatalog(locale): Promise<Catalog> {
      return Promise.resolve().then(() => {
        const entries = loadBase();
        const courses: Course[] = [];
        const lessons: LessonMeta[] = [];
        for (const entry of entries) {
          const { file, isFallback } = pick(entry.files, locale);
          const courseLessons = entry.lessons.map((l) => toLessonMeta(entry, l, locale));
          courses.push({
            id: entry.meta.id,
            number: entry.meta.number,
            biome: entry.meta.biome,
            icon: entry.meta.icon ?? null,
            category: entry.meta.category,
            mapHeight: entry.meta.mapHeight,
            status: entry.meta.status,
            requires: entry.meta.requires.map((r) => (typeof r === 'string' ? [r] : r)),
            world: entry.meta.world,
            title: file.frontmatter.title,
            summary: file.frontmatter.summary,
            lessonIds: courseLessons.map((l) => l.id),
            groups: toGroups(entry, locale, courseLessons),
            isFallback,
          });
          lessons.push(...courseLessons);
        }
        const categories: Category[] = loadCategories().map(({ meta, titles }) => {
          const own = titles.get(locale);
          return {
            id: meta.id,
            number: meta.number,
            icon: meta.icon,
            title: own ?? titles.get('en') ?? meta.id,
            isFallback: own === undefined,
          };
        });
        return { categories, courses, lessons };
      });
    },

    async getCourseIntro(courseId, locale) {
      const course = findCourse(courseId);
      const { file, locale: used, isFallback } = pick(course.files, locale);
      return { body: await readBody(course.dir, '', used, file.path), isFallback };
    },

    async getLesson(courseId, slug, locale): Promise<LessonContent> {
      const course = findCourse(courseId);
      const lesson = course.lessons.find((l) => l.meta.slug === slug);
      if (!lesson) throw new ContentNotFoundError(`Unknown lesson "${slug}" in "${courseId}"`);
      const { file, locale: used } = pick(lesson.files, locale);
      const body = await readBody(course.dir, lesson.dir, used, file.path);
      return { ...toLessonMeta(course, lesson, locale), body };
    },

    getCoverage(): Promise<Record<Locale, number>> {
      return Promise.resolve().then(() => {
        const counts = new Map<Locale, number>();
        for (const key of frontmatterPaths.keys()) {
          const locale = key.slice(key.lastIndexOf('/') + 1);
          if (isLocale(locale)) counts.set(locale, (counts.get(locale) ?? 0) + 1);
        }
        const total = counts.get('en') ?? 0;
        const result = {} as Record<Locale, number>;
        for (const locale of SUPPORTED_LOCALES) {
          result[locale] =
            locale === 'en' || total === 0
              ? 100
              : Math.min(100, Math.floor(((counts.get(locale) ?? 0) * 100) / total));
        }
        return result;
      });
    },
  };
}
