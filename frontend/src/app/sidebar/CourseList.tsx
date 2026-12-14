import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { useCatalog } from '@/data/hooks';
import type { Course } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { useCourseProgress } from '@/features/progress/hooks';
import styles from './SidebarNav.module.css';

/** Every course in order. A planned course is shown but can't be opened. */
export function CourseList() {
  const { t } = useTranslation();
  const { courses } = useCatalog();
  return (
    <nav aria-labelledby="sidebar-courses" className={styles.nav}>
      <h2 id="sidebar-courses" className={styles.heading}>
        {t('sidebar.courses')}
      </h2>
      <ol className={styles.list}>
        {courses.map((course) => (
          <li key={course.id}>
            {course.status === 'planned' ? (
              <PlannedCourse course={course} />
            ) : (
              <CourseLink course={course} />
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function CourseLink({ course }: { course: Course }) {
  const { t } = useTranslation();
  const { lang } = useParams();
  const { completed, total } = useCourseProgress(course.id);
  const Icon = BIOME_ICONS[course.biome];
  return (
    <NavLink
      to={`/${lang}/${course.id}`}
      className={styles.course}
      style={biomeStyle(course.biome)}
    >
      <span className={styles.courseIcon} aria-hidden="true">
        <Icon size={18} />
      </span>
      <span className={styles.courseText}>
        <span className={styles.courseTitle}>
          {course.number}. {course.title}
        </span>
        <span className={styles.courseMeta}>{t('sidebar.progress', { completed, total })}</span>
        <ProgressBar value={completed} max={total} label="" decorative />
      </span>
    </NavLink>
  );
}

function PlannedCourse({ course }: { course: Course }) {
  const { t } = useTranslation();
  return (
    <span className={styles.course} data-planned="" aria-disabled="true">
      <span className={styles.courseIcon} aria-hidden="true">
        <Lock size={18} />
      </span>
      <span className={styles.courseText}>
        <span className={styles.courseTitle}>
          {course.number}. {course.title}
        </span>
        <span className={styles.courseMeta}>{t('sidebar.comingSoon')}</span>
      </span>
    </span>
  );
}
