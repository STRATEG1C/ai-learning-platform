import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { i18n } from '@/i18n';

/** The i18n namespace for strings that only the developer page and developer tools use. */
export const DEV_NAMESPACE = 'dev';

/**
 * Loads `locales/<locale>/dev.json` on demand (dynamic import), so these strings are never in
 * the production bundle's main chunk. Safe to call many times.
 */
export function loadDevStrings(): Promise<void> {
  return Promise.all([import('@/locales/en/dev.json'), import('@/locales/uk/dev.json')]).then(
    ([en, uk]) => {
      i18n.addResourceBundle('en', DEV_NAMESPACE, en.default, true, true);
      i18n.addResourceBundle('uk', DEV_NAMESPACE, uk.default, true, true);
    },
  );
}

/** `t` for the `dev` namespace, and whether its strings are loaded yet. */
export function useDevTranslation() {
  const result = useTranslation(DEV_NAMESPACE);
  const [ready, setReady] = useState(() => i18n.hasResourceBundle('en', DEV_NAMESPACE));
  useEffect(() => {
    if (ready) return;
    let active = true;
    void loadDevStrings().then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [ready]);
  return { t: result.t, ready };
}
