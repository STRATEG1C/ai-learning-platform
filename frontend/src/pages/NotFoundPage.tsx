import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { resolveLocale } from '@/i18n/resolveLocale';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const saved = useSettingsStore((state) => state.locale);
  const locale = resolveLocale({ urlLang: lang, saved, browser: navigator.languages });
  useDocumentTitle('notFound.title');

  return (
    <Panel aria-labelledby="page-title" className={styles.panel}>
      <p className={styles.code} aria-hidden="true">
        404
      </p>
      <h1 id="page-title">{t('notFound.title')}</h1>
      <p>{t('notFound.text')}</p>
      <Link to={`/${locale}`} className={styles.link}>
        {t('notFound.home')}
      </Link>
    </Panel>
  );
}
