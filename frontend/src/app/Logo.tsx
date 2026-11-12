import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import styles from './Logo.module.css';

export function Logo() {
  const { t } = useTranslation();
  const { lang } = useParams();
  return (
    <Link to={`/${lang ?? ''}`} className={styles.logo}>
      <svg viewBox="0 0 32 32" className={styles.mark} aria-hidden="true" focusable="false">
        <circle cx="16" cy="16" r="14" className={styles.markRing} />
        <path d="M16 6l4 10-4 10-4-10z" className={styles.markNeedle} />
      </svg>
      <span className={styles.name}>{t('app.name')}</span>
    </Link>
  );
}
