import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { LessonMeta } from '@/domain/types';
import styles from './LessonNav.module.css';

interface LessonNavProps {
  locale: string;
  previous: LessonMeta | undefined;
  next: LessonMeta | undefined;
  /** The next lesson waits for this one: shown, but not a link. */
  nextLocked?: boolean;
}

const href = (locale: string, lesson: LessonMeta) => `/${locale}/${lesson.courseId}/${lesson.slug}`;

/** Previous / Next cards that follow the lesson order within one course. */
export function LessonNav({ locale, previous, next, nextLocked = false }: LessonNavProps) {
  const { t } = useTranslation();
  return (
    <nav className={styles.nav} aria-label={t('lesson.nav.label')}>
      {previous ? (
        <Link className={`${styles.card} ${styles.previous}`} to={href(locale, previous)}>
          <span className={styles.direction}>
            <ArrowLeft size={16} aria-hidden="true" />
            {t('lesson.nav.previous')}
          </span>
          <span className={styles.title}>
            {previous.id} {previous.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next && nextLocked && (
        <span className={`${styles.card} ${styles.next}`} aria-disabled="true" data-locked="">
          <span className={styles.direction}>
            {t('lesson.nav.next')}
            <Lock size={16} aria-hidden="true" />
          </span>
          <span className={styles.title}>
            {next.id} {next.title}
          </span>
          <span className={styles.lockNote}>{t('status.locked')}</span>
        </span>
      )}
      {next && !nextLocked && (
        <Link className={`${styles.card} ${styles.next}`} to={href(locale, next)}>
          <span className={styles.direction}>
            {t('lesson.nav.next')}
            <ArrowRight size={16} aria-hidden="true" />
          </span>
          <span className={styles.title}>
            {next.id} {next.title}
          </span>
        </Link>
      )}
    </nav>
  );
}
