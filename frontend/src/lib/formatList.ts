import type { Locale } from '@/i18n/locales';

/** "A, B and C" / "A, B і C" in the language of the page; "A or B" with `disjunction`. */
export function formatList(
  items: string[],
  locale: Locale,
  type: 'conjunction' | 'disjunction' = 'conjunction',
): string {
  return new Intl.ListFormat(locale, { type }).format(items);
}
