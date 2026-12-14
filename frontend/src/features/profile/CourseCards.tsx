import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { useContentLocale } from '@/data/hooks';
import type { ProfileSummary } from '@/domain/profile';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import styles from './CourseCards.module.css';

/** One card per course, tinted with its biome. */
export function CourseCards({ courses }: { courses: ProfileSummary['courses'] }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  return (
    <ul className={styles.grid}>
      {courses.map(({ course, lessons, xp }) => {
        const Icon = BIOME_ICONS[course.biome];
        return (
          <li key={course.id} className={styles.card} style={biomeStyle(course.biome)}>
            <h3 className={styles.title}>
              <span className={styles.number}>{course.number}</span>
              <Icon className={styles.icon} size={20} aria-hidden="true" />
              {course.title}
            </h3>
            <p className={styles.numbers}>
              <span>
                {t('profile.courses.lessons', {
                  count: lessons.total,
                  completed: lessons.completed,
                })}
              </span>
              <span>
                {t('profile.courses.xp', { earned: xp.earned, available: xp.available })}
              </span>
            </p>
            <ProgressBar
              value={lessons.completed}
              max={lessons.total}
              label={t('profile.courses.barLabel', { title: course.title })}
              valueText={t('profile.courses.lessons', {
                count: lessons.total,
                completed: lessons.completed,
              })}
            />
            <Link
              className={styles.link}
              to={`/${locale}/${course.id}`}
              aria-label={t('profile.courses.openLabel', { title: course.title })}
            >
              {t('profile.courses.open')}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
