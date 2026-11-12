import { useTranslation } from 'react-i18next';
import styles from './Loader.module.css';

export function Loader() {
  const { t } = useTranslation();
  return (
    <div className={styles.loader} role="status" data-page-loading="true">
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.text}>{t('a11y.loading')}</span>
    </div>
  );
}
