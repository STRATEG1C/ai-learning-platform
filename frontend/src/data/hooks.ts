import { use } from 'react';
import { useParams } from 'react-router';
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales';
import type { CourseData, LessonContent } from '@/domain/types';
import type { ContentRepository } from '@/data/contentRepository';
import { useContentRepository } from '@/data/contentRepositoryContext';

const cache = new WeakMap<ContentRepository, Map<string, Promise<unknown>>>();

/** One promise per repository and key, so renders never create new promises. */
export function cachedPromise<T>(
  repository: ContentRepository,
  key: string,
  create: () => Promise<T>,
): Promise<T> {
  let perRepository = cache.get(repository);
  if (!perRepository) {
    perRepository = new Map();
    cache.set(repository, perRepository);
  }
  const existing = perRepository.get(key);
  if (existing) return existing as Promise<T>;
  const promise = create();
  perRepository.set(key, promise);
  // Don't keep failures: the next attempt creates a fresh promise. The removal waits one
  // task so React's own retry of the failing render still sees the rejection (and the error
  // boundary shows) instead of silently starting a new request.
  const forget = perRepository;
  promise.catch(() => {
    setTimeout(() => {
      if (forget.get(key) === promise) forget.delete(key);
    }, 0);
  });
  return promise;
}

/** The content locale: the `:lang` URL param, or English. */
export function useContentLocale(): Locale {
  const { lang } = useParams();
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}

/** The course in the URL's language, or in `localeOverride` (pages outside the `/:lang` shell). */
export function useCourse(localeOverride?: Locale): CourseData {
  const repository = useContentRepository();
  const urlLocale = useContentLocale();
  const locale = localeOverride ?? urlLocale;
  return use(cachedPromise(repository, `course:${locale}`, () => repository.getCourse(locale)));
}

export function useSectionIntro(sectionId: string): { body: string; isFallback: boolean } {
  const repository = useContentRepository();
  const locale = useContentLocale();
  return use(
    cachedPromise(repository, `intro:${sectionId}:${locale}`, () =>
      repository.getSectionIntro(sectionId, locale),
    ),
  );
}

export function useLesson(sectionId: string, slug: string): LessonContent {
  const repository = useContentRepository();
  const locale = useContentLocale();
  return use(
    cachedPromise(repository, `lesson:${sectionId}/${slug}:${locale}`, () =>
      repository.getLesson(sectionId, slug, locale),
    ),
  );
}

export function useCoverage(): Record<Locale, number> {
  const repository = useContentRepository();
  return use(cachedPromise(repository, 'coverage', () => repository.getCoverage()));
}
