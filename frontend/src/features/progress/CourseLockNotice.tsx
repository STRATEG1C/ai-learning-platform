import { ArrowLeft, Check, Clock, Lock } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ButtonLink } from '@/components/ButtonLink';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useContentLocale } from '@/data/hooks';
import type { Course, LessonMeta } from '@/domain/types';
import { useCourseRequirements } from './hooks';
import styles from './CourseLockNotice.module.css';

interface LockNoticeProps {
  title: string;
  text: string;
  icon?: ReactNode;
  children?: ReactNode;
  action?: { to: string; text: string };
  /** A secondary link back, after the action. */
  back?: { to: string; text: string };
}

/** A locked or planned course, or a locked lesson: what to complete first, with a link to it. */
function LockNotice({
  title,
  text,
  icon = <Lock size={24} />,
  children,
  action,
  back,
}: LockNoticeProps) {
  return (
    <section className={styles.notice} aria-labelledby="lock-title">
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <div className={styles.body}>
        <h2 id="lock-title" className={styles.title}>
          {title}
        </h2>
        <p className={styles.text}>{text}</p>
        {children}
        {(action || back) && (
          <div className={styles.actions}>
            {action && <ButtonLink to={action.to}>{action.text}</ButtonLink>}
            {back && (
              <ButtonLink to={back.to} variant="secondary">
                <ArrowLeft size={18} aria-hidden="true" />
                {back.text}
              </ButtonLink>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Shown in place of a locked or planned course's map and lessons: every requirement, met or not,
 * and a link to the first course still to complete.
 */
export function CourseLockNotice({ course }: { course: Course }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const requirements = useCourseRequirements(course.id);
  const planned = course.status === 'planned';
  const next = requirements.find((r) => !r.met)?.courses.find((c) => c.status === 'available');
  const text = planned
    ? t(requirements.length > 0 ? 'course.locked.plannedRequires' : 'course.locked.plannedText')
    : t('course.locked.text');
  return (
    <LockNotice
      title={t(planned ? 'course.locked.plannedTitle' : 'course.locked.title')}
      text={text}
      icon={planned ? <Clock size={24} /> : undefined}
      action={
        next && {
          to: `/${locale}/${next.id}`,
          text: t('course.locked.goTo', { course: next.title }),
        }
      }
      back={{ to: `/${locale}`, text: t('course.locked.backToMap') }}
    >
      {requirements.length > 0 && (
        <ul className={styles.requirements}>
          {requirements.map((requirement, i) => (
            <li key={i} className={styles.requirement} data-met={requirement.met || undefined}>
              <span className={styles.mark} aria-hidden="true">
                {requirement.met && <Check size={14} strokeWidth={3} />}
              </span>
              <span>
                {requirement.courses.map((c, j) => (
                  <Fragment key={c.id}>
                    {j > 0 && ` ${t('course.locked.or')} `}
                    <RequiredCourse course={c} />
                  </Fragment>
                ))}
                <VisuallyHidden>
                  {` (${t(requirement.met ? 'course.locked.met' : 'course.locked.notMet')})`}
                </VisuallyHidden>
              </span>
            </li>
          ))}
        </ul>
      )}
      {requirements.length > 0 && <p className={styles.rule}>{t('course.locked.rule')}</p>}
    </LockNotice>
  );
}

function RequiredCourse({ course }: { course: Course }) {
  const locale = useContentLocale();
  return (
    <Link to={`/${locale}/${course.id}`} className={styles.link}>
      {course.title}
    </Link>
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
      action={{
        to: `/${locale}/${before.courseId}/${before.slug}`,
        text: t('lesson.locked.goTo', { lesson }),
      }}
    />
  );
}
