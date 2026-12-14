import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ButtonLink';
import { useContentLocale } from '@/data/hooks';
import type { Course } from '@/domain/types';
import { formatList } from '@/lib/formatList';
import styles from './CourseLockNotice.module.css';

/** Shown in place of a locked course's map and lessons. Links to the first course to finish. */
export function CourseLockNotice({ missing }: { missing: Course[] }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const first = missing[0];
  if (!first) return null;
  const courses = formatList(
    missing.map((c) => c.title),
    locale,
  );
  return (
    <section className={styles.notice} aria-labelledby="course-lock-title">
      <span className={styles.icon} aria-hidden="true">
        <Lock size={24} />
      </span>
      <div className={styles.body}>
        <h2 id="course-lock-title" className={styles.title}>
          {t('course.locked.title')}
        </h2>
        <p className={styles.text}>{t('course.locked.text', { courses })}</p>
        <ButtonLink to={`/${locale}/${first.id}`} className={styles.action}>
          {t('course.locked.goTo', { course: first.title })}
        </ButtonLink>
      </div>
    </section>
  );
}
