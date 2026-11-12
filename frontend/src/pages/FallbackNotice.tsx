import { useTranslation } from 'react-i18next';
import styles from './ContentPages.module.css';

/** Shown when English is displayed in place of the active locale. */
export function FallbackNotice() {
  const { t } = useTranslation();
  return (
    <p className={styles.notice} role="note">
      {t('content.fallbackNotice')}
    </p>
  );
}
