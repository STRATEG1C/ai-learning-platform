import { Check, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useContentLocale } from '@/data/hooks';
import type { Biome, LessonMeta } from '@/domain/types';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { IdBadge } from '@/features/lesson/IdBadge';
import { useLessonProgress, type LessonProgress } from '@/features/progress/hooks';
import { StatusIcon } from '@/features/progress/StatusIcon';
import styles from './LessonRow.module.css';

interface LessonRowProps {
  lesson: LessonMeta;
  biome: Biome;
  /** True for the one lesson that is "you are here". */
  isCurrent: boolean;
}

/** One lesson as a single link: status, id, title, XP and duration. */
export function LessonRow({ lesson, biome, isCurrent }: LessonRowProps) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const progress = useLessonProgress(lesson.id);
  const isBoss = lesson.type === 'boss';

  return (
    <Link
      to={`/${locale}/${lesson.sectionId}/${lesson.slug}`}
      className={styles.row}
      style={biomeStyle(biome)}
      data-boss={isBoss}
      data-current={isCurrent}
      data-status={progress.status}
      aria-current={isCurrent ? 'step' : undefined}
    >
      {/* Hidden context goes first, so the visible text stays in the name in order (WCAG 2.5.3). */}
      {!isBoss && <VisuallyHidden>{t('list.lessonPrefix')} </VisuallyHidden>}
      <StatusIcon status={progress.status} />
      <IdBadge id={lesson.id} boss={isBoss} biome={biome} />
      <span className={styles.title}>{lesson.title}</span>
      <span className={styles.meta}>
        {isCurrent && <span className={styles.here}>{t('progress.youAreHere')}</span>}
        <Xp lesson={lesson} progress={progress} />
        <span className={styles.duration}>
          <Clock size={14} aria-hidden="true" />
          {t('list.durationShort', { count: lesson.durationMin })}
        </span>
      </span>
    </Link>
  );
}

function Xp({ lesson, progress }: { lesson: LessonMeta; progress: LessonProgress }) {
  const { t } = useTranslation();
  if (progress.status === 'completed') {
    return (
      <span className={`${styles.xp} ${styles.xpDone}`}>
        <Check size={14} aria-hidden="true" />
        {t('list.xpDone', { xp: lesson.xp })}
      </span>
    );
  }
  if (progress.status === 'in-progress') {
    return (
      <span className={styles.xp}>
        {t('list.xpPartial', { xp: progress.xp, max: lesson.xp })}
        {progress.quiz && (
          <span className={styles.score}>
            {t('progress.score', { correct: progress.quiz.correct, total: progress.quiz.total })}
          </span>
        )}
      </span>
    );
  }
  return <span className={styles.xp}>{t('content.xp', { count: lesson.xp })}</span>;
}
