import { useTranslation } from 'react-i18next';
import { AvatarCard } from '@/features/profile/avatar/AvatarCard';
import { HeroBanner } from '@/features/profile/avatar/HeroBanner';
import { BossBadges } from '@/features/profile/BossBadges';
import { EmptyProfile } from '@/features/profile/EmptyProfile';
import { LevelCard } from '@/features/profile/LevelCard';
import { CourseCards } from '@/features/profile/CourseCards';
import { StatTiles } from '@/features/profile/StatTiles';
import { useProfileSummary } from '@/features/progress/hooks';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import styles from './ProfilePage.module.css';

export function ProfilePage() {
  const { t } = useTranslation();
  const summary = useProfileSummary();
  useDocumentTitle('pages.profile.title');
  return (
    <>
      <HeroBanner title={t('pages.profile.title')} />
      <div className={styles.page}>
        <AvatarCard />
        <LevelCard />
        {summary.untouched ? (
          <EmptyProfile />
        ) : (
          <>
            <StatTiles summary={summary} />
            <section className={styles.group} aria-labelledby="profile-courses">
              <h2 id="profile-courses" className={styles.groupTitle}>
                {t('profile.courses.title')}
              </h2>
              <CourseCards courses={summary.courses.filter((c) => c.course.status !== 'planned')} />
            </section>
            {summary.bossBadges.length > 0 && (
              <section className={styles.group} aria-labelledby="profile-bosses">
                <h2 id="profile-bosses" className={styles.groupTitle}>
                  {t('profile.bosses.title')}
                </h2>
                <BossBadges badges={summary.bossBadges} />
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
