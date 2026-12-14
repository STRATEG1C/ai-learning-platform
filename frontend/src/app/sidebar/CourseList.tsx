import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { useCatalog } from '@/data/hooks';
import type { Course } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { useCourseLock, useCourseProgress } from '@/features/progress/hooks';
import { useLockNote } from '@/features/progress/useLockNote';
import styles from './SidebarNav.module.css';

/** Every course in order. Planned and locked courses open a page with what to complete first. */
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
            <CourseItem course={course} />
          </li>
        ))}
      </ol>
    </nav>
  );
}

function CourseItem({ course }: { course: Course }) {
  const { t } = useTranslation();
  const lockNote = useLockNote(useCourseLock(course.id));
  if (course.status === 'planned')
    return <LockedCourse course={course} note={t('sidebar.comingSoon')} />;
  if (lockNote) return <LockedCourse course={course} note={lockNote} />;
  return <CourseLink course={course} />;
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
        <span className={styles.courseTitle}>{course.title}</span>
        <span className={styles.courseMeta}>
          {t('sidebar.progress', { completed, count: total })}
        </span>
        <ProgressBar value={completed} max={total} label="" decorative />
      </span>
    </NavLink>
  );
}

/** A planned or locked course. It opens a page that says what to complete first. */
function LockedCourse({ course, note }: { course: Course; note: string }) {
  const { lang } = useParams();
  return (
    <NavLink to={`/${lang}/${course.id}`} className={styles.course} data-locked="">
      <span className={styles.courseIcon} aria-hidden="true">
        <Lock size={18} />
      </span>
      <span className={styles.courseText}>
        <span className={styles.courseTitle}>{course.title}</span>
        <span className={styles.courseMeta}>{note}</span>
      </span>
    </NavLink>
  );
}
