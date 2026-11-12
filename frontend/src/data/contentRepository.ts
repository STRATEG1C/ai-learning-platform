import type { Locale } from '../i18n/locales';
import type { CourseData, LessonContent } from '../domain/types';

export interface ContentRepository {
  getCourse(locale: Locale): Promise<CourseData>;
  getSectionIntro(
    sectionId: string,
    locale: Locale,
  ): Promise<{ body: string; isFallback: boolean }>;
  getLesson(sectionId: string, slug: string, locale: Locale): Promise<LessonContent>;
  /** 0–100 per locale: share of section + lesson files translated. */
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
