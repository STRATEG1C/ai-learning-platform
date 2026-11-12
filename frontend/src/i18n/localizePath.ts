import type { Locale } from '@/i18n/locales';

const LOCALE_LIKE = /^[a-z]{2}(-[a-z]{2})?$/i;

/**
 * Puts `locale` at the start of a path.
 * An unsupported locale-like first segment (`/de/x`) is replaced; otherwise `locale` is prepended.
 * Assumes the first segment is not already a supported locale.
 */
export function localizePath(pathname: string, locale: Locale): string {
  const [, first = '', ...rest] = pathname.split('/');
  const segments = LOCALE_LIKE.test(first) ? rest : [first, ...rest];
  const tail = segments.join('/');
  return tail === '' ? `/${locale}` : `/${locale}/${tail}`;
}
