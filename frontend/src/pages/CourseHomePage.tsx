import { useTranslation } from 'react-i18next';
import { ContinueCard } from '@/features/home/ContinueCard';
import { CourseProgress } from '@/features/home/CourseProgress';
import { useCourseView } from '@/features/home/useCourseView';
import { ViewSwitch } from '@/features/home/ViewSwitch';
import { ListView } from '@/features/list/ListView';
import { MapView } from '@/features/map/MapView';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import styles from './CourseHomePage.module.css';

export function CourseHomePage() {
  const { t } = useTranslation();
  const { view, setView } = useCourseView();
  useDocumentTitle('pages.home.title');
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('pages.home.title')}</h1>
      <CourseProgress />
      <ContinueCard />
      <ViewSwitch value={view} onChange={setView} />
      {view === 'list' ? <ListView /> : <MapView onShowList={() => setView('list')} />}
    </div>
  );
}
