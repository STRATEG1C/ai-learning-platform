import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useCatalog, useCourseIntro } from '@/data/hooks';
import { ContinueCard } from '@/features/home/ContinueCard';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { MarkdownContent } from '@/features/lesson/markdown/MarkdownContent';
import { MapView } from '@/features/map/MapView';
import { CourseLockNotice } from '@/features/progress/CourseLockNotice';
import { useCourseLock, useCourseProgress } from '@/features/progress/hooks';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './CoursePage.module.css';

/**
 * One course: its header, the Continue card, the intro (folded away) and its own map. A locked
 * course shows what to complete first in place of the Continue card and the map.
 */
export function CoursePage() {
  const { t } = useTranslation();
  const { courseId = '' } = useParams();
  const catalog = useCatalog();
  const course = catalog.courses.find((c) => c.id === courseId && c.status === 'available');
  const missing = useCourseLock(courseId);
  useDocumentTitleText(course?.title ?? '');
  if (!course) throw new ContentNotFoundError(`Unknown course "${courseId}"`);
  const Icon = BIOME_ICONS[course.biome];

  return (
    <div className={styles.page}>
      <header className={styles.header} style={biomeStyle(course.biome)}>
        <span className={styles.icon} aria-hidden="true">
          <Icon size={28} />
        </span>
        <div className={styles.heading}>
          <h1 className={styles.title}>{course.title}</h1>
          <p className={styles.summary}>{course.summary}</p>
          {course.isFallback && <FallbackNotice />}
          <CourseProgress courseId={course.id} />
        </div>
      </header>
      {missing.length > 0 ? (
        <CourseLockNotice missing={missing} />
      ) : (
        <ContinueCard courseId={course.id} />
      )}
      <details className={styles.about}>
        <summary className={styles.aboutSummary}>{t('course.about')}</summary>
        <CourseIntro courseId={course.id} />
      </details>
      {missing.length === 0 && <MapView courseId={course.id} />}
    </div>
  );
}

function CourseIntro({ courseId }: { courseId: string }) {
  const intro = useCourseIntro(courseId);
  return (
    <div className={styles.aboutBody}>
      {intro.isFallback && <FallbackNotice />}
      <MarkdownContent body={intro.body} lang={intro.isFallback ? 'en' : undefined} />
    </div>
  );
}

function CourseProgress({ courseId }: { courseId: string }) {
  const { t } = useTranslation();
  const { completed, total } = useCourseProgress(courseId);
  const text = t('progress.courseCompleted', { completed, total });
  return (
    <div className={styles.progress}>
      <p className={styles.progressText}>{text}</p>
      <ProgressBar
        value={completed}
        max={total}
        label={t('progress.courseLabel')}
        valueText={text}
      />
    </div>
  );
}
