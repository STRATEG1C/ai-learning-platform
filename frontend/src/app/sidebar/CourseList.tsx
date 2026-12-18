import { Clock, Lock, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { useCatalog } from '@/data/hooks';
import { coursesByCategory } from '@/domain/categories';
import type { Category, Course } from '@/domain/types';
import { COURSE_ICONS } from '@/features/lesson/courseIcons';
import { GROUP_ICONS } from '@/features/lesson/groupIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { useCourseLock, useCourseProgress } from '@/features/progress/hooks';
import { useLockNote } from '@/features/progress/useLockNote';
import styles from './SidebarNav.module.css';

/** Every course, under its category heading. */
export function CourseList() {
  const { t } = useTranslation();
  const { categories, courses } = useCatalog();
  return (
    <nav aria-labelledby="sidebar-courses" className={styles.nav}>
      <h2 id="sidebar-courses" className={styles.heading}>
        {t('sidebar.courses')}
      </h2>
      {coursesByCategory(categories, courses).map(({ category, courses: inCategory }) => (
        <CategorySection key={category.id} category={category} courses={inCategory} />
      ))}
    </nav>
  );
}

/** A category heading with its icon, and the courses under it. */
function CategorySection({ category, courses }: { category: Category; courses: Course[] }) {
  const Icon = GROUP_ICONS[category.icon];
  const titleId = `sidebar-category-${category.id}`;
  return (
    <div className={styles.category}>
      <h3 id={titleId} className={styles.categoryTitle}>
        <span className={styles.categoryIcon} aria-hidden="true">
          <Icon size={16} />
        </span>
        {category.title}
      </h3>
      <ol className={styles.list} aria-labelledby={titleId}>
        {courses.map((course) => (
          <li key={course.id}>
            <CourseItem course={course} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function CourseItem({ course }: { course: Course }) {
  const { t } = useTranslation();
  const lockNote = useLockNote(useCourseLock(course.id));
  if (course.status === 'planned')
    return <LockedCourse course={course} note={t('sidebar.comingSoon')} icon={Clock} />;
  if (lockNote) return <LockedCourse course={course} note={lockNote} icon={Lock} />;
  return <CourseLink course={course} />;
}

function CourseLink({ course }: { course: Course }) {
  const { t } = useTranslation();
  const { lang } = useParams();
  const { completed, total } = useCourseProgress(course.id);
  const Icon = COURSE_ICONS[course.icon ?? course.biome];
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

/** A planned (clock) or locked (lock) course. It opens a page that says what to complete first. */
function LockedCourse({
  course,
  note,
  icon: Icon,
}: {
  course: Course;
  note: string;
  icon: LucideIcon;
}) {
  const { lang } = useParams();
  return (
    <NavLink to={`/${lang}/${course.id}`} className={styles.course} data-locked="">
      <span className={styles.courseIcon} aria-hidden="true">
        <Icon size={18} />
      </span>
      <span className={styles.courseText}>
        <span className={styles.courseTitle}>{course.title}</span>
        <span className={styles.courseMeta}>{note}</span>
      </span>
    </NavLink>
  );
}
