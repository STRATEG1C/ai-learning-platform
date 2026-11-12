import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { useContentLocale } from '@/data/hooks';
import type { ProfileSummary } from '@/domain/profile';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import styles from './SectionCards.module.css';

/** One card per section, tinted with its biome. */
export function SectionCards({ sections }: { sections: ProfileSummary['sections'] }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  return (
    <ul className={styles.grid}>
      {sections.map(({ section, lessons, xp }) => {
        const Icon = BIOME_ICONS[section.biome];
        return (
          <li key={section.id} className={styles.card} style={biomeStyle(section.biome)}>
            <h3 className={styles.title}>
              <span className={styles.number}>{section.number}</span>
              <Icon className={styles.icon} size={20} aria-hidden="true" />
              {section.title}
            </h3>
            <p className={styles.numbers}>
              <span>
                {t('profile.sections.lessons', {
                  count: lessons.total,
                  completed: lessons.completed,
                })}
              </span>
              <span>
                {t('profile.sections.xp', { earned: xp.earned, available: xp.available })}
              </span>
            </p>
            <ProgressBar
              value={lessons.completed}
              max={lessons.total}
              label={t('profile.sections.barLabel', { title: section.title })}
              valueText={t('profile.sections.lessons', {
                count: lessons.total,
                completed: lessons.completed,
              })}
            />
            <Link
              className={styles.link}
              to={`/${locale}/${section.id}`}
              aria-label={t('profile.sections.openLabel', { title: section.title })}
            >
              {t('profile.sections.open')}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
