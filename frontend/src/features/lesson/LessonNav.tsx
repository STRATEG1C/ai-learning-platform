import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { LessonMeta } from '@/domain/types';
import styles from './LessonNav.module.css';

interface LessonNavProps {
  locale: string;
  previous: LessonMeta | undefined;
  next: LessonMeta | undefined;
}

const href = (locale: string, lesson: LessonMeta) =>
  `/${locale}/${lesson.sectionId}/${lesson.slug}`;

/** Previous / Next cards that follow the course order, across sections. */
export function LessonNav({ locale, previous, next }: LessonNavProps) {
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
      {/* TODO(M4): lock Next when the next lesson is locked */}
      {next && (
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
