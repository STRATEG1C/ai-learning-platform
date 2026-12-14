import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { useContentLocale } from '@/data/hooks';
import type { Course } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { useCourseProgress } from '@/features/progress/hooks';
import styles from './CourseBanner.module.css';

/** The signboard at the top of a region: number, icon, title, progress and a link to the course. */
export function CourseBanner({ course, withLink = true }: { course: Course; withLink?: boolean }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { completed, total } = useCourseProgress(course.id);
  const Icon = BIOME_ICONS[course.biome];
  const titleId = `map-course-${course.id}`;

  return (
    <div className={styles.banner} style={biomeStyle(course.biome)}>
      <span className={styles.number} aria-hidden="true">
        {course.number}
      </span>
      <div className={styles.head}>
        <Icon className={styles.icon} size={22} aria-hidden="true" />
        <h3 id={titleId} className={styles.title}>
          {course.title}
        </h3>
      </div>
      <p className={styles.summary}>{course.summary}</p>
      <div className={styles.meter}>
        <ProgressBar
          className={styles.bar}
          value={completed}
          max={total}
          label={t('progress.courseLabel')}
          valueText={t('progress.courseCompleted', { completed, total })}
        />
        <span className={styles.count} aria-hidden="true">
          {t('list.courseCount', { completed, total })}
        </span>
      </div>
      {withLink && (
        <Link to={`/${locale}/${course.id}`} className={styles.link} aria-describedby={titleId}>
          {t('list.openCourse')}
        </Link>
      )}
    </div>
  );
}
