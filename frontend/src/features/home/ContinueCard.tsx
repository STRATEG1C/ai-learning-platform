import { PartyPopper } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ButtonLink';
import { useContentLocale, useCatalog } from '@/data/hooks';
import type { LessonMeta } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { IdBadge } from '@/features/lesson/IdBadge';
import { useCurrentLesson, useLessonProgress, useLessonStatuses } from '@/features/progress/hooks';
import { StatusBadge } from '@/features/progress/StatusBadge';
import styles from './ContinueCard.module.css';

/**
 * Leads to the current lesson, or celebrates when every lesson is completed. With `courseId` it
 * looks at that course only.
 */
export function ContinueCard({ courseId }: { courseId?: string }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { lessons } = useCatalog();
  const current = useCurrentLesson(courseId);
  const statuses = useLessonStatuses();
  const scope = courseId ? lessons.filter((l) => l.courseId === courseId) : lessons;

  if (!current) {
    if (scope.length === 0) return null;
    return (
      <section className={styles.card} aria-labelledby="continue-title" data-state="done">
        <h2 id="continue-title" className={styles.doneTitle}>
          <PartyPopper size={24} aria-hidden="true" />{' '}
          {t(courseId ? 'home.continue.courseDoneTitle' : 'home.continue.doneTitle')}
        </h2>
        <p className={styles.doneText}>
          {t(courseId ? 'home.continue.courseDoneText' : 'home.continue.doneText')}
        </p>
        <ButtonLink
          to={courseId ? `/${locale}` : `/${locale}/profile`}
          className={styles.action}
        >
          {t(courseId ? 'home.continue.toWorld' : 'home.continue.viewProfile')}
        </ButtonLink>
      </section>
    );
  }

  const started = scope.some((lesson) => statuses.get(lesson.id) !== 'new');
  return (
    <section
      className={styles.card}
      aria-label={t('home.continue.label')}
      data-state={started ? 'started' : 'fresh'}
    >
      <CurrentLesson lesson={current} />
      <ButtonLink
        to={`/${locale}/${current.courseId}/${current.slug}`}
        size="lg"
        className={styles.action}
      >
        {started ? t('home.continue.continue') : t('home.continue.start')}
      </ButtonLink>
    </section>
  );
}

function CurrentLesson({ lesson }: { lesson: LessonMeta }) {
  const { courses } = useCatalog();
  const progress = useLessonProgress(lesson.id);
  const course = courses.find((s) => s.id === lesson.courseId);
  const Icon = course ? BIOME_ICONS[course.biome] : null;
  return (
    <div className={styles.lesson} style={biomeStyle(course?.biome)}>
      {course && Icon && (
        <p className={styles.course}>
          <Icon size={20} aria-hidden="true" />
          {course.title}
        </p>
      )}
      <div className={styles.row}>
        <IdBadge id={lesson.id} boss={lesson.type === 'boss'} biome={course?.biome} />
        <h2 className={styles.title}>{lesson.title}</h2>
        <StatusBadge progress={progress} />
      </div>
    </div>
  );
}
