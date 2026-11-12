import { PartyPopper } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ButtonLink';
import { useContentLocale, useCourse } from '@/data/hooks';
import type { LessonMeta } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { IdBadge } from '@/features/lesson/IdBadge';
import { useCurrentLesson, useLessonProgress, useLessonStatuses } from '@/features/progress/hooks';
import { StatusBadge } from '@/features/progress/StatusBadge';
import styles from './ContinueCard.module.css';

/** Leads to the current lesson, or celebrates when every lesson is completed. */
export function ContinueCard() {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { lessons } = useCourse();
  const current = useCurrentLesson();
  const statuses = useLessonStatuses();

  if (!current) {
    if (lessons.length === 0) return null;
    return (
      <section className={styles.card} aria-labelledby="continue-title" data-state="done">
        <h2 id="continue-title" className={styles.doneTitle}>
          <PartyPopper size={24} aria-hidden="true" /> {t('home.continue.doneTitle')}
        </h2>
        <p className={styles.doneText}>{t('home.continue.doneText')}</p>
        <ButtonLink to={`/${locale}/profile`} className={styles.action}>
          {t('home.continue.viewProfile')}
        </ButtonLink>
      </section>
    );
  }

  const started = [...statuses.values()].some((status) => status !== 'new');
  return (
    <section
      className={styles.card}
      aria-label={t('home.continue.label')}
      data-state={started ? 'started' : 'fresh'}
    >
      <CurrentLesson lesson={current} />
      <ButtonLink
        to={`/${locale}/${current.sectionId}/${current.slug}`}
        size="lg"
        className={styles.action}
      >
        {started ? t('home.continue.continue') : t('home.continue.start')}
      </ButtonLink>
    </section>
  );
}

function CurrentLesson({ lesson }: { lesson: LessonMeta }) {
  const { sections } = useCourse();
  const progress = useLessonProgress(lesson.id);
  const section = sections.find((s) => s.id === lesson.sectionId);
  const Icon = section ? BIOME_ICONS[section.biome] : null;
  return (
    <div className={styles.lesson} style={biomeStyle(section?.biome)}>
      {section && Icon && (
        <p className={styles.section}>
          <Icon size={20} aria-hidden="true" />
          {section.title}
        </p>
      )}
      <div className={styles.row}>
        <IdBadge id={lesson.id} boss={lesson.type === 'boss'} biome={section?.biome} />
        <h2 className={styles.title}>{lesson.title}</h2>
        <StatusBadge progress={progress} />
      </div>
    </div>
  );
}
