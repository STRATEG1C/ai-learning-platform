import { PartyPopper } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ButtonLink';
import { useContentLocale, useCatalog } from '@/data/hooks';
import type { LessonMeta } from '@/domain/types';
import { COURSE_ICONS } from '@/features/lesson/courseIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { IdBadge } from '@/features/lesson/IdBadge';
import {
  useCurrentLesson,
  useLastCourseId,
  useLessonProgress,
  useLessonStatuses,
} from '@/features/progress/hooks';
import { StatusBadge } from '@/features/progress/StatusBadge';
import styles from './ContinueCard.module.css';

/**
 * One thin row that leads to the next lesson of the course the learner worked in last (or, once
 * that course is completed, the first lesson not completed anywhere), or celebrates when every
 * lesson is completed.
 */
export function ContinueCard() {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { lessons } = useCatalog();
  const inLastCourse = useCurrentLesson(useLastCourseId() ?? undefined);
  const anywhere = useCurrentLesson();
  const current = inLastCourse ?? anywhere;
  const statuses = useLessonStatuses();

  if (!current) {
    if (lessons.length === 0) return null;
    return (
      <section className={styles.card} aria-labelledby="continue-title" data-state="done">
        <div className={styles.lesson}>
          <h2 id="continue-title" className={styles.doneTitle}>
            <PartyPopper size={20} aria-hidden="true" /> {t('home.continue.doneTitle')}
          </h2>
          <p className={styles.doneText}>{t('home.continue.doneText')}</p>
        </div>
        <ButtonLink to={`/${locale}/profile`} className={styles.action}>
          {t('home.continue.viewProfile')}
        </ButtonLink>
      </section>
    );
  }

  const started = lessons.some((lesson) => statuses.get(lesson.id) !== 'new');
  return (
    <section
      className={styles.card}
      aria-label={t('home.continue.label')}
      data-state={started ? 'started' : 'fresh'}
    >
      <CurrentLesson lesson={current} />
      <ButtonLink to={`/${locale}/${current.courseId}/${current.slug}`} className={styles.action}>
        {started ? t('home.continue.continue') : t('home.continue.start')}
      </ButtonLink>
    </section>
  );
}

function CurrentLesson({ lesson }: { lesson: LessonMeta }) {
  const { courses } = useCatalog();
  const progress = useLessonProgress(lesson.id);
  const course = courses.find((s) => s.id === lesson.courseId);
  const Icon = course ? COURSE_ICONS[course.icon ?? course.biome] : null;
  return (
    <div className={styles.lesson} style={biomeStyle(course?.biome)}>
      {course && Icon && (
        <p className={styles.course}>
          <Icon size={18} aria-hidden="true" />
          {course.title}
        </p>
      )}
      <IdBadge id={lesson.id} boss={lesson.type === 'boss'} biome={course?.biome} />
      <h2 className={styles.title}>{lesson.title}</h2>
      <StatusBadge progress={progress} />
    </div>
  );
}
