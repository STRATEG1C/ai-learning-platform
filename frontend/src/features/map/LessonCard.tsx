import { Clock } from 'lucide-react';
import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useContentLocale } from '@/data/hooks';
import type { LessonMeta } from '@/domain/types';
import { useLessonProgress } from '@/features/progress/hooks';
import { StatusIcon } from '@/features/progress/StatusIcon';
import styles from './LessonCard.module.css';

interface LessonCardProps {
  lesson: LessonMeta;
  /** Touch: adds the "Open lesson" link. */
  withLink?: boolean;
}

/** The details of a lesson: title, summary, duration, XP and status. Used by tooltip and card. */
export const LessonCard = forwardRef<HTMLAnchorElement, LessonCardProps>(function LessonCard(
  { lesson, withLink = false },
  linkRef,
) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const progress = useLessonProgress(lesson.id);
  const isBoss = lesson.type === 'boss';

  const xp =
    progress.status === 'in-progress'
      ? t('list.xpPartial', { xp: progress.xp, max: lesson.xp })
      : t('content.xp', { count: lesson.xp });
  const status =
    progress.status === 'in-progress' && progress.quiz
      ? t('status.inProgressScore', {
          correct: progress.quiz.correct,
          total: progress.quiz.total,
        })
      : t(
          progress.status === 'completed'
            ? 'status.completed'
            : progress.status === 'new'
              ? 'status.new'
              : 'status.inProgress',
        );

  return (
    <>
      <p className={styles.title}>{lesson.title}</p>
      <p className={styles.summary}>{lesson.summary}</p>
      <ul className={styles.facts}>
        <li className={styles.fact}>
          <VisuallyHidden>{t('map.card.duration')}: </VisuallyHidden>
          <Clock size={14} aria-hidden="true" />
          {t('list.durationShort', { count: lesson.durationMin })}
        </li>
        <li className={styles.fact}>
          <VisuallyHidden>{t('map.card.xp')}: </VisuallyHidden>
          {xp}
        </li>
        <li className={styles.fact}>
          <VisuallyHidden>{t('map.card.status')}: </VisuallyHidden>
          <StatusIcon status={progress.status} hideText />
          {status}
        </li>
      </ul>
      {withLink && (
        <Link
          ref={linkRef}
          to={`/${locale}/${lesson.sectionId}/${lesson.slug}`}
          className={styles.open}
        >
          {t(isBoss ? 'map.openBoss' : 'map.openLesson')}
        </Link>
      )}
    </>
  );
});
