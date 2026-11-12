import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useCourse } from '@/data/hooks';
import { prefersReducedMotion } from '@/features/lesson/motion';
import { useCurrentLesson, useLessonStatuses } from '@/features/progress/hooks';
import { useSettingsStore, type ListFilter } from '@/features/settings/settingsStore';
import { openSectionIds, visibleLessons } from './listModel';
import styles from './ListView.module.css';
import { SectionGroup } from './SectionGroup';

/** All sections and lessons as a collapsible list, with a filter. */
export function ListView() {
  const { t } = useTranslation();
  const { sections, lessons } = useCourse();
  const statuses = useLessonStatuses();
  const current = useCurrentLesson();
  const saved = useSettingsStore((state) => state.expandedSections);
  const setExpanded = useSettingsStore((state) => state.setExpandedSections);
  const filter = useSettingsStore((state) => state.listFilter);
  const setFilter = useSettingsStore((state) => state.setListFilter);
  const root = useRef<HTMLElement>(null);

  const open = useMemo(() => openSectionIds(saved, sections, current), [saved, sections, current]);

  const groups = useMemo(
    () =>
      sections.map((section) => ({
        section,
        lessons: visibleLessons(
          lessons.filter((lesson) => lesson.sectionId === section.id),
          statuses,
          filter,
        ),
      })),
    [sections, lessons, statuses, filter],
  );
  const shown = groups.reduce((sum, group) => sum + group.lessons.length, 0);

  // Bring the current lesson into view once, when the list appears. Focus stays where it is.
  useEffect(() => {
    const row = root.current?.querySelector<HTMLElement>('[data-current="true"]');
    if (!row) return;
    const { top, bottom } = row.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    row.scrollIntoView({
      block: 'center',
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    });
  }, []);

  function toggle(id: string) {
    const next = new Set(open);
    if (!next.delete(id)) next.add(id);
    // Keep the saved order the same as the course order.
    setExpanded(sections.filter((s) => next.has(s.id)).map((s) => s.id));
  }

  const filterOptions: SegmentedOption<ListFilter>[] = [
    { value: 'all', label: t('list.filter.all') },
    { value: 'open', label: t('list.filter.open') },
  ];

  return (
    <section ref={root} aria-labelledby="list-title" className={styles.list}>
      <h2 id="list-title" className={styles.title}>
        <VisuallyHidden>{t('list.title')}</VisuallyHidden>
      </h2>
      <div className={styles.toolbar}>
        <SegmentedControl
          label={t('list.filterLabel')}
          value={filter}
          onChange={setFilter}
          options={filterOptions}
        />
        <div className={styles.actions}>
          <Button
            variant="secondary"
            size="sm"
            disabled={open.size === sections.length}
            onClick={() => setExpanded(sections.map((s) => s.id))}
          >
            {t('list.expandAll')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={open.size === 0}
            onClick={() => setExpanded([])}
          >
            {t('list.collapseAll')}
          </Button>
        </div>
      </div>
      <VisuallyHidden role="status">{t('list.showing', { count: shown })}</VisuallyHidden>
      <ol className={styles.sections}>
        {groups.map(({ section, lessons: rows }) => (
          <SectionGroup
            key={section.id}
            section={section}
            lessons={rows}
            filter={filter}
            expanded={open.has(section.id)}
            onToggle={() => toggle(section.id)}
            currentLessonId={current?.id ?? null}
          />
        ))}
      </ol>
    </section>
  );
}
