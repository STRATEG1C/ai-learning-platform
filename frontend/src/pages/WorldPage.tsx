import { useTranslation } from 'react-i18next';
import { ContinueCard } from '@/features/home/ContinueCard';
import { OverallProgress } from '@/features/home/OverallProgress';
import { WorldMap } from '@/features/world/WorldMap';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import styles from './WorldPage.module.css';

/** The home page: overall progress, where to continue, and the world map of all courses. */
export function WorldPage() {
  const { t } = useTranslation();
  useDocumentTitle('pages.home.title');
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div className={styles.heading}>
          <h1 className={styles.title}>{t('pages.home.title')}</h1>
          <OverallProgress />
        </div>
        <ContinueCard />
      </div>
      <WorldMap />
    </div>
  );
}
