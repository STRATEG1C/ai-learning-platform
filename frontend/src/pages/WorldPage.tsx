import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@/components/VisuallyHidden';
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
      <h1>
        <VisuallyHidden>{t('pages.home.title')}</VisuallyHidden>
      </h1>
      <OverallProgress className={styles.progress} />
      <ContinueCard />
      <WorldMap />
    </div>
  );
}
