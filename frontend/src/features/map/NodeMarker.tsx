import { useTranslation } from 'react-i18next';
import styles from './MapNode.module.css';

/** The "You are here" pin and label above the current node. Decoration: the node says it itself. */
export function NodeMarker() {
  const { t } = useTranslation();
  return (
    <span className={styles.marker} aria-hidden="true">
      <svg className={styles.pin} viewBox="0 0 24 32" width="24" height="32" focusable="false">
        <path
          d="M12 1C5.9 1 1 5.8 1 11.8 1 19.6 12 31 12 31s11-11.4 11-19.2C23 5.8 18.1 1 12 1z"
          className={styles.pinBody}
        />
        <path
          d="M12 5.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L12 15.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"
          className={styles.pinStar}
        />
      </svg>
      <span className={styles.pill}>{t('progress.youAreHere')}</span>
    </span>
  );
}
