import type { Locale } from '@/i18n/locales';

/** "A, B and C" / "A, B і C" in the language of the page. */
export function formatList(items: string[], locale: Locale): string {
  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(items);
}
