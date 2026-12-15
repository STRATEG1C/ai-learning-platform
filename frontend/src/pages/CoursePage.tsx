import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { ProgressLine } from '@/components/ProgressLine';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useCatalog, useCourseIntro } from '@/data/hooks';
import { COURSE_ICONS } from '@/features/lesson/courseIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { MarkdownContent } from '@/features/lesson/markdown/MarkdownContent';
import { MapView } from '@/features/map/MapView';
import { CourseLockNotice } from '@/features/progress/CourseLockNotice';
import { useCourseLock, useCourseProgress } from '@/features/progress/hooks';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './CoursePage.module.css';

/**
 * One course: its progress, its header with the short description (the full one behind "More
 * details") and its own map. A locked or planned course shows what to complete first instead.
 */
export function CoursePage() {
  const { t } = useTranslation();
  const { courseId = '' } = useParams();
  const catalog = useCatalog();
  const course = catalog.courses.find((c) => c.id === courseId);
  const missing = useCourseLock(courseId);
  const { completed, total } = useCourseProgress(courseId);
  const intro = useCourseIntro(courseId);
  const [detailsOpen, setDetailsOpen] = useState(false);
  useDocumentTitleText(course?.title ?? '');
  if (!course) throw new ContentNotFoundError(`Unknown course "${courseId}"`);
  const Icon = COURSE_ICONS[course.icon ?? course.biome];
  const planned = course.status === 'planned';

  return (
    <div className={styles.page}>
      {!planned && (
        <ProgressLine
          text={t('progress.courseCompleted', { completed, total })}
          value={completed}
          max={total}
          label={t('progress.courseLabel')}
        />
      )}
      <header className={styles.header} style={biomeStyle(course.biome)}>
        <span className={styles.icon} aria-hidden="true">
          <Icon size={28} />
        </span>
        <div className={styles.heading}>
          <h1 className={styles.title}>{course.title}</h1>
          <p className={styles.summary}>{course.summary}</p>
          {course.isFallback && <FallbackNotice />}
          {!planned && (
            <>
              <button
                type="button"
                className={styles.more}
                aria-expanded={detailsOpen}
                aria-controls="course-details"
                onClick={() => setDetailsOpen((open) => !open)}
              >
                {t(detailsOpen ? 'course.lessDetails' : 'course.moreDetails')}
                <ChevronDown size={18} aria-hidden="true" className={styles.chevron} />
              </button>
              <div id="course-details" className={styles.details} hidden={!detailsOpen}>
                {intro.isFallback && <FallbackNotice />}
                <MarkdownContent body={intro.body} lang={intro.isFallback ? 'en' : undefined} />
              </div>
            </>
          )}
        </div>
      </header>
      {planned || missing.length > 0 ? (
        <CourseLockNotice course={course} />
      ) : (
        <MapView courseId={course.id} />
      )}
    </div>
  );
}
