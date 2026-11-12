import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import styles from './MapView.module.css';

/** Placeholder until M6 replaces this component with the real world map. */
// TODO(M6): draw the SVG world map here.
export function MapView({ onShowList }: { onShowList: () => void }) {
  const { t } = useTranslation();
  return (
    <Panel aria-labelledby="map-title" className={styles.panel}>
      <h2 id="map-title" className={styles.title}>
        <VisuallyHidden>{t('map.title')}</VisuallyHidden>
      </h2>
      <svg viewBox="0 0 200 80" className={styles.art} aria-hidden="true" focusable="false">
        <path d="M20 60 C 60 10, 100 90, 130 40 S 170 20, 185 30" className={styles.path} />
        <circle cx="20" cy="60" r="7" className={styles.dot} />
        <circle cx="105" cy="52" r="7" className={styles.dot} />
        <circle cx="185" cy="30" r="7" className={styles.dot} />
      </svg>
      <p className={styles.text}>{t('map.text')}</p>
      <Button variant="secondary" onClick={onShowList}>
        {t('map.showList')}
      </Button>
    </Panel>
  );
}
