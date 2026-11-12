import { Suspense, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useCoverage } from '@/data/hooks';
import { isLocale, LOCALE_NAMES, SUPPORTED_LOCALES, type Locale } from '@/i18n/locales';
import styles from './LanguageSwitcher.module.css';

/** The select renders at once; coverage percentages appear when they have loaded. */
export function LanguageSwitcher() {
  return (
    <Suspense fallback={<LanguageSelect coverage={null} />}>
      <LanguageSelectWithCoverage />
    </Suspense>
  );
}

function LanguageSelectWithCoverage() {
  return <LanguageSelect coverage={useCoverage()} />;
}

function LanguageSelect({ coverage }: { coverage: Record<Locale, number> | null }) {
  const { t } = useTranslation();
  const { lang } = useParams();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    if (!isLocale(next)) return;
    const [, , ...rest] = pathname.split('/');
    navigate({ pathname: `/${[next, ...rest].join('/')}`, search, hash });
  }

  function optionLabel(locale: Locale): string {
    const name = LOCALE_NAMES[locale];
    const percent = coverage?.[locale];
    if (locale === 'en' || percent === undefined) return name;
    return t('language.coverage', { name, percent });
  }

  return (
    <label className={styles.label}>
      <VisuallyHidden>{t('language.label')}</VisuallyHidden>
      <select className={styles.select} value={isLocale(lang) ? lang : ''} onChange={handleChange}>
        {SUPPORTED_LOCALES.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {optionLabel(locale)}
          </option>
        ))}
      </select>
    </label>
  );
}
