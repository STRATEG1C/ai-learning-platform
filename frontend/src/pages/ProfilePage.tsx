import { useTranslation } from 'react-i18next';
import { BossBadges } from '@/features/profile/BossBadges';
import { EmptyProfile } from '@/features/profile/EmptyProfile';
import { LevelCard } from '@/features/profile/LevelCard';
import { SectionCards } from '@/features/profile/SectionCards';
import { StatTiles } from '@/features/profile/StatTiles';
import { useProfileSummary } from '@/features/progress/hooks';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import styles from './ProfilePage.module.css';

export function ProfilePage() {
  const { t } = useTranslation();
  const summary = useProfileSummary();
  useDocumentTitle('pages.profile.title');
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('pages.profile.title')}</h1>
      <LevelCard />
      {summary.untouched ? (
        <EmptyProfile />
      ) : (
        <>
          <StatTiles summary={summary} />
          <section className={styles.group} aria-labelledby="profile-sections">
            <h2 id="profile-sections" className={styles.groupTitle}>
              {t('profile.sections.title')}
            </h2>
            <SectionCards sections={summary.sections} />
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
  );
}
