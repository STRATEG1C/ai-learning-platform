import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ButtonLink';
import { useContentLocale } from '@/data/hooks';
import type { Course, LessonMeta } from '@/domain/types';
import { formatList } from '@/lib/formatList';
import styles from './CourseLockNotice.module.css';

interface LockNoticeProps {
  title: string;
  text: string;
  to: string;
  action: string;
}

/** A locked course or lesson: what to complete first, with a link to it. */
function LockNotice({ title, text, to, action }: LockNoticeProps) {
  return (
    <section className={styles.notice} aria-labelledby="lock-title">
      <span className={styles.icon} aria-hidden="true">
        <Lock size={24} />
      </span>
      <div className={styles.body}>
        <h2 id="lock-title" className={styles.title}>
          {title}
        </h2>
        <p className={styles.text}>{text}</p>
        <ButtonLink to={to} className={styles.action}>
          {action}
        </ButtonLink>
      </div>
    </section>
  );
}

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
    <LockNotice
      title={t('course.locked.title')}
      text={t('course.locked.text', { courses })}
      to={`/${locale}/${first.id}`}
      action={t('course.locked.goTo', { course: first.title })}
    />
  );
}

/** Shown in place of a locked lesson. Links to the lesson to complete first. */
export function LessonLockNotice({ before }: { before: LessonMeta }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const lesson = `${before.id} ${before.title}`;
  return (
    <LockNotice
      title={t('lesson.locked.title')}
      text={t('lesson.locked.text', { lesson })}
      to={`/${locale}/${before.courseId}/${before.slug}`}
      action={t('lesson.locked.goTo', { lesson })}
    />
  );
}
