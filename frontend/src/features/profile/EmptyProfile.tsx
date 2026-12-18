import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ButtonLink';
import { Panel } from '@/components/Panel';
import { useContentLocale, useCatalog } from '@/data/hooks';
import styles from './EmptyProfile.module.css';

/** Shown instead of the stats until the learner has started. */
export function EmptyProfile() {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const first = useCatalog().lessons[0];
  return (
    <Panel aria-labelledby="profile-empty-title" className={styles.panel}>
      <h2 id="profile-empty-title" className={styles.title}>
        {t('profile.empty.title')}
      </h2>
      <p>{t('profile.empty.text')}</p>
      {first && (
        <ButtonLink size="lg" to={`/${locale}/${first.courseId}/${first.slug}`}>
          {t('profile.empty.start')}
        </ButtonLink>
      )}
    </Panel>
  );
}
