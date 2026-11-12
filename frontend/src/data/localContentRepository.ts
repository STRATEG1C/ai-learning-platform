import type * as z from 'zod/mini';
import { isLocale, SUPPORTED_LOCALES, type Locale } from '../i18n/locales';
import type { CourseData, LessonContent, LessonMeta, Section } from '../domain/types';
import {
  ContentNotFoundError,
  ContentValidationError,
  type ContentRepository,
} from './contentRepository';
import { stripFrontmatter } from './frontmatterBlock';
import { parseContentPath } from './paths';
import {
  indexedFrontmatterSchema,
  lessonMetaSchema,
  sectionMetaSchema,
  type Frontmatter,
  type LessonMetaFile,
  type SectionMetaFile,
} from './schemas';

export interface ContentSources {
  /** Eager JSON, keyed by path. */
  sectionMeta: Record<string, unknown>;
  lessonMeta: Record<string, unknown>;
  /** Eager frontmatter of every locale file (sections and lessons). */
  frontmatter: Record<string, unknown>;
  /** Lazy raw Markdown of every locale file (sections and lessons). */
  bodies: Record<string, () => Promise<string>>;
}

interface LocaleFile {
  path: string;
  frontmatter: Frontmatter;
}

interface SectionEntry {
  meta: SectionMetaFile;
  dir: string;
  files: Map<Locale, LocaleFile>;
  lessons: LessonEntry[];
}

interface LessonEntry {
  meta: LessonMetaFile;
  dir: string;
  sectionDir: string;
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
  // Index of every supported-locale file by "<sectionDir>/<lessonDir or ''>/<locale>".
  const fileKey = (sectionDir: string, lessonDir: string, locale: string) =>
    `${sectionDir}/${lessonDir}/${locale}`;
  const frontmatterPaths = new Map<string, string>();
  const bodyLoaders = new Map<string, () => Promise<string>>();

  function indexFile(path: string): { key: string; locale: Locale } | null {
    const parsed = parseContentPath(path);
    if (!parsed) return null;
    if (parsed.kind !== 'sectionLocale' && parsed.kind !== 'lessonLocale') return null;
    if (!isLocale(parsed.locale)) return null;
    const lessonDir = parsed.kind === 'lessonLocale' ? parsed.lessonDir : '';
    return { key: fileKey(parsed.sectionDir, lessonDir, parsed.locale), locale: parsed.locale };
  }

  for (const path of Object.keys(sources.frontmatter)) {
    const info = indexFile(path);
    if (info) frontmatterPaths.set(info.key, path);
  }
  for (const [path, loader] of Object.entries(sources.bodies)) {
    const info = indexFile(path);
    if (info) bodyLoaders.set(info.key, loader);
  }

  let base: SectionEntry[] | null = null;

  function loadFiles(sectionDir: string, lessonDir: string): Map<Locale, LocaleFile> {
    const files = new Map<Locale, LocaleFile>();
    for (const locale of SUPPORTED_LOCALES) {
      const path = frontmatterPaths.get(fileKey(sectionDir, lessonDir, locale));
      if (path === undefined) continue;
      files.set(locale, {
        path,
        frontmatter: validate(indexedFrontmatterSchema, sources.frontmatter[path], path),
      });
    }
    return files;
  }

  /** Validates the whole course once and caches the result. */
  function loadBase(): SectionEntry[] {
    if (base) return base;
    const sections = new Map<string, SectionEntry>();
    for (const [path, data] of Object.entries(sources.sectionMeta)) {
      const parsed = parseContentPath(path);
      if (parsed?.kind !== 'sectionMeta') continue;
      const files = loadFiles(parsed.sectionDir, '');
      if (!files.has('en')) {
        throw new ContentValidationError(
          `sections/${parsed.sectionDir}/en.md`,
          'required English file is missing',
        );
      }
      sections.set(parsed.sectionDir, {
        meta: validate(sectionMetaSchema, data, path),
        dir: parsed.sectionDir,
        files,
        lessons: [],
      });
    }
    for (const [path, data] of Object.entries(sources.lessonMeta)) {
      const parsed = parseContentPath(path);
      if (parsed?.kind !== 'lessonMeta') continue;
      const section = sections.get(parsed.sectionDir);
      if (!section) continue;
      const files = loadFiles(parsed.sectionDir, parsed.lessonDir);
      if (!files.has('en')) {
        throw new ContentValidationError(
          `sections/${parsed.sectionDir}/lessons/${parsed.lessonDir}/en.md`,
          'required English file is missing',
        );
      }
      section.lessons.push({
        meta: validate(lessonMetaSchema, data, path),
        dir: parsed.lessonDir,
        sectionDir: parsed.sectionDir,
        files,
      });
    }
    const ordered = [...sections.values()].sort((a, b) => a.meta.number - b.meta.number);
    for (const section of ordered) section.lessons.sort((a, b) => a.meta.order - b.meta.order);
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

  function toLessonMeta(section: SectionEntry, lesson: LessonEntry, locale: Locale): LessonMeta {
    const { file, isFallback } = pick(lesson.files, locale);
    return {
      id: lesson.meta.id,
      slug: lesson.meta.slug,
      sectionId: section.meta.id,
      order: lesson.meta.order,
      type: lesson.meta.type,
      xp: lesson.meta.xp,
      durationMin: lesson.meta.durationMin,
      ...(lesson.meta.map ? { map: lesson.meta.map } : {}),
      status: lesson.meta.status,
      title: file.frontmatter.title,
      summary: file.frontmatter.summary,
      // Counted at build time from the English file (`content:check` keeps translations in step).
      quizSize: lesson.files.get('en')?.frontmatter.quizSize ?? 0,
      isFallback,
    };
  }

  async function readBody(
    sectionDir: string,
    lessonDir: string,
    locale: Locale,
    path: string,
  ): Promise<string> {
    const loader = bodyLoaders.get(fileKey(sectionDir, lessonDir, locale));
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

  function findSection(sectionId: string): SectionEntry {
    const section = loadBase().find((s) => s.meta.id === sectionId);
    if (!section) throw new ContentNotFoundError(`Unknown section "${sectionId}"`);
    return section;
  }

  return {
    getCourse(locale): Promise<CourseData> {
      return Promise.resolve().then(() => {
        const entries = loadBase();
        const sections: Section[] = [];
        const lessons: LessonMeta[] = [];
        for (const entry of entries) {
          const { file, isFallback } = pick(entry.files, locale);
          const sectionLessons = entry.lessons.map((l) => toLessonMeta(entry, l, locale));
          sections.push({
            id: entry.meta.id,
            number: entry.meta.number,
            biome: entry.meta.biome,
            mapHeight: entry.meta.mapHeight,
            title: file.frontmatter.title,
            summary: file.frontmatter.summary,
            lessonIds: sectionLessons.map((l) => l.id),
            isFallback,
          });
          lessons.push(...sectionLessons);
        }
        return { sections, lessons };
      });
    },

    async getSectionIntro(sectionId, locale) {
      const section = findSection(sectionId);
      const { file, locale: used, isFallback } = pick(section.files, locale);
      return { body: await readBody(section.dir, '', used, file.path), isFallback };
    },

    async getLesson(sectionId, slug, locale): Promise<LessonContent> {
      const section = findSection(sectionId);
      const lesson = section.lessons.find((l) => l.meta.slug === slug);
      if (!lesson) throw new ContentNotFoundError(`Unknown lesson "${slug}" in "${sectionId}"`);
      const { file, locale: used } = pick(lesson.files, locale);
      const body = await readBody(section.dir, lesson.dir, used, file.path);
      return { ...toLessonMeta(section, lesson, locale), body };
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
