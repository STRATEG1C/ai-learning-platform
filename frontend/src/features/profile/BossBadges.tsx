import { Castle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentLocale } from '@/data/hooks';
import type { ProfileSummary } from '@/domain/profile';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { formatDate } from '@/lib/formatDate';
import styles from './BossBadges.module.css';

/** One badge per boss level: in color when earned, a muted silhouette when not. */
export function BossBadges({ badges }: { badges: ProfileSummary['bossBadges'] }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  return (
    <ul className={styles.list}>
      {badges.map(({ lesson, section, completedAt }) => (
        <li key={lesson.id}>
          <Link
            className={styles.badge}
            style={biomeStyle(section?.biome)}
            data-earned={completedAt !== null}
            to={`/${locale}/${lesson.sectionId}/${lesson.slug}`}
          >
            <span className={styles.medal}>
              <Castle size={32} aria-hidden="true" />
            </span>
            <span className={styles.name}>{lesson.title}</span>
            <span className={styles.status}>
              {completedAt === null
                ? t('profile.bosses.notYet')
                : t('profile.bosses.completedOn', { date: formatDate(completedAt, locale) })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
