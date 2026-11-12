import type { ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { isLocale, LOCALE_NAMES, SUPPORTED_LOCALES } from '@/i18n/locales';
import styles from './LanguageSwitcher.module.css';

export function LanguageSwitcher() {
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

  return (
    <label className={styles.label}>
      <VisuallyHidden>{t('language.label')}</VisuallyHidden>
      <select className={styles.select} value={isLocale(lang) ? lang : ''} onChange={handleChange}>
        {SUPPORTED_LOCALES.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {LOCALE_NAMES[locale]}
          </option>
        ))}
      </select>
    </label>
  );
}
