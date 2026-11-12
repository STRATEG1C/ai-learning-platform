import type { LessonId, LessonMeta, LessonStatus, Section } from '@/domain/types';
import type { ListFilter } from '@/features/settings/settingsStore';

/** Pure rules for the list view: which sections are open and which lessons show. */

/**
 * The section that holds the current lesson. When everything is done there is no current
 * lesson, so it is the first section.
 */
export function defaultOpenSectionId(
  sections: Section[],
  current: LessonMeta | null,
): string | null {
  return current?.sectionId ?? sections[0]?.id ?? null;
}

/**
 * The ids of the open sections. A saved list wins (ids of removed sections are dropped);
 * `null` means nothing is saved yet, so only the default section is open.
 */
export function openSectionIds(
  saved: string[] | null,
  sections: Section[],
  current: LessonMeta | null,
): Set<string> {
  if (saved) {
    const known = new Set(sections.map((section) => section.id));
    return new Set(saved.filter((id) => known.has(id)));
  }
  const fallback = defaultOpenSectionId(sections, current);
  return new Set(fallback ? [fallback] : []);
}

/** The lessons to show in a section for the chosen filter. */
export function visibleLessons(
  lessons: LessonMeta[],
  statuses: Map<LessonId, LessonStatus>,
  filter: ListFilter,
): LessonMeta[] {
  if (filter === 'all') return lessons;
  return lessons.filter((lesson) => statuses.get(lesson.id) !== 'completed');
}
