import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales';

interface ResolveLocaleInput {
  urlLang?: string;
  saved?: Locale | null;
  browser?: readonly string[];
}

/** Matches a browser tag such as `uk-UA` or `en_US` to a supported locale. */
function matchBrowserLanguage(tag: string): Locale | null {
  const base = tag.toLowerCase().split(/[-_]/)[0];
  return isLocale(base) ? base : null;
}

/** Order from spec §6.3: URL, saved choice, browser language, default. */
export function resolveLocale({ urlLang, saved, browser = [] }: ResolveLocaleInput): Locale {
  if (isLocale(urlLang)) return urlLang;
  if (isLocale(saved)) return saved;
  for (const tag of browser) {
    const match = matchBrowserLanguage(tag);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}
