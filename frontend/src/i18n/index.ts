import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enCommon from '@/locales/en/common.json';
import ukCommon from '@/locales/uk/common.json';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@/i18n/locales';

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { common: enCommon }, uk: { common: ukCommon } },
    supportedLngs: [...SUPPORTED_LOCALES],
    nonExplicitSupportedLngs: true,
    fallbackLng: DEFAULT_LOCALE,
    defaultNS: 'common',
    ns: ['common'],
    interpolation: { escapeValue: false },
    // The detector only reads navigator.languages. The URL and the settings store decide the language.
    detection: { order: ['navigator'], caches: [] },
    initAsync: false,
  });

export { i18n };
