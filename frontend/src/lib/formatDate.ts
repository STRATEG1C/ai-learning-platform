import type { Locale } from '@/i18n/locales';

/** BCP 47 tag used for dates. English uses the day-first form ("12 Nov 2026"). */
const DATE_LOCALES: Record<Locale, string> = { en: 'en-GB', uk: 'uk-UA' };

/** "12 Nov 2026" / "12 лист. 2026 р.": a short date in the language of the page. */
export function formatDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
