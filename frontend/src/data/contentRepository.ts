import type { Locale } from '../i18n/locales';
import type { Catalog, LessonContent } from '../domain/types';

export interface ContentRepository {
  getCatalog(locale: Locale): Promise<Catalog>;
  getCourseIntro(
    courseId: string,
    locale: Locale,
  ): Promise<{ body: string; isFallback: boolean }>;
  getLesson(courseId: string, slug: string, locale: Locale): Promise<LessonContent>;
  /** 0–100 per locale: share of course + lesson files translated. */
  getCoverage(): Promise<Record<Locale, number>>;
}

export class ContentNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ContentNotFoundError';
  }
}

export class ContentValidationError extends Error {
  readonly path: string;
  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.name = 'ContentValidationError';
    this.path = path;
  }
}
