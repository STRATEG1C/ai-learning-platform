import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { useContentLocale } from '@/data/hooks';
import type { Section } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { useSectionProgress } from '@/features/progress/hooks';
import styles from './SectionBanner.module.css';

/** The signboard at the top of a region: number, icon, title, progress and a link. */
export function SectionBanner({ section }: { section: Section }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { completed, total } = useSectionProgress(section.id);
  const Icon = BIOME_ICONS[section.biome];
  const titleId = `map-section-${section.id}`;

  return (
    <div className={styles.banner} style={biomeStyle(section.biome)}>
      <span className={styles.number} aria-hidden="true">
        {section.number}
      </span>
      <div className={styles.head}>
        <Icon className={styles.icon} size={22} aria-hidden="true" />
        <h3 id={titleId} className={styles.title}>
          {section.title}
        </h3>
      </div>
      <p className={styles.summary}>{section.summary}</p>
      <div className={styles.meter}>
        <ProgressBar
          className={styles.bar}
          value={completed}
          max={total}
          label={t('progress.sectionLabel')}
          valueText={t('progress.sectionCompleted', { completed, total })}
        />
        <span className={styles.count} aria-hidden="true">
          {t('list.sectionCount', { completed, total })}
        </span>
      </div>
      <Link to={`/${locale}/${section.id}`} className={styles.link} aria-describedby={titleId}>
        {t('list.openSection')}
      </Link>
    </div>
  );
}
