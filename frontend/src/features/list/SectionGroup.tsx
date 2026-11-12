import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/ProgressBar';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useContentLocale } from '@/data/hooks';
import type { LessonMeta, Section } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { useSectionProgress } from '@/features/progress/hooks';
import type { ListFilter } from '@/features/settings/settingsStore';
import { LessonRow } from './LessonRow';
import styles from './SectionGroup.module.css';

interface SectionGroupProps {
  section: Section;
  /** The lessons to show (already filtered). */
  lessons: LessonMeta[];
  filter: ListFilter;
  expanded: boolean;
  onToggle: () => void;
  currentLessonId: string | null;
}

/** A collapsible section: the header is the toggle button, the lessons are in the panel. */
export function SectionGroup({
  section,
  lessons,
  filter,
  expanded,
  onToggle,
  currentLessonId,
}: SectionGroupProps) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { completed, total } = useSectionProgress(section.id);
  const Icon = BIOME_ICONS[section.biome];
  const base = `section-${section.id}`;
  const count = t('list.sectionCount', { completed, total });

  return (
    <li className={styles.section} style={biomeStyle(section.biome)} data-expanded={expanded}>
      <h3 className={styles.heading}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={expanded}
          aria-controls={`${base}-lessons`}
          aria-labelledby={`${base}-title`}
          aria-describedby={`${base}-summary ${base}-count`}
          onClick={onToggle}
        >
          <span className={styles.number} aria-hidden="true">
            {section.number}
          </span>
          <Icon className={styles.icon} size={28} aria-hidden="true" />
          <span className={styles.text}>
            <span id={`${base}-title`} className={styles.title}>
              {section.title}
            </span>
            <span id={`${base}-summary`} className={styles.summary}>
              {section.summary}
            </span>
          </span>
          <span className={styles.progress}>
            <span className={styles.bar} aria-hidden="true">
              <ProgressBar value={completed} max={total} label={t('progress.sectionLabel')} />
            </span>
            <span id={`${base}-count`} className={styles.count}>
              {count}
              <VisuallyHidden> {t('list.lessonsCompleted')}</VisuallyHidden>
            </span>
          </span>
          <ChevronDown className={styles.chevron} size={24} aria-hidden="true" />
        </button>
      </h3>
      <div id={`${base}-lessons`} className={styles.panel} hidden={!expanded}>
        <Link to={`/${locale}/${section.id}`} className={styles.sectionLink}>
          {t('list.openSection')}
        </Link>
        {filter === 'open' && lessons.length === 0 ? (
          <p className={styles.done}>{t('list.allDone')}</p>
        ) : (
          <ol className={styles.lessons}>
            {lessons.map((lesson) => (
              <li key={lesson.id}>
                <LessonRow
                  lesson={lesson}
                  biome={section.biome}
                  isCurrent={lesson.id === currentLessonId}
                />
              </li>
            ))}
          </ol>
        )}
      </div>
    </li>
  );
}
