import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import type { LessonMeta } from '@/domain/types';
import type { LessonProgress } from './hooks';

const STATUS_KEYS = {
  new: 'status.new',
  'in-progress': 'status.inProgress',
  completed: 'status.completed',
} as const;

/**
 * The accessible name of a lesson link or node, e.g.
 * "Lesson 1.03: Strings & f-strings, In progress, 2 of 3, 33 of 50 XP".
 * The list and the map both use it, so a screen reader says the same thing in both views.
 */
export function lessonLabel(t: TFunction, lesson: LessonMeta, progress: LessonProgress): string {
  const head = t(lesson.type === 'boss' ? 'lessonLabel.boss' : 'lessonLabel.lesson', {
    id: lesson.id,
    title: lesson.title,
  });
  const parts = [head, t(STATUS_KEYS[progress.status])];
  if (progress.status === 'in-progress') {
    if (progress.quiz) {
      parts.push(
        t('lessonLabel.score', { correct: progress.quiz.correct, total: progress.quiz.total }),
      );
    }
    parts.push(t('lessonLabel.xpPartial', { xp: progress.xp, max: lesson.xp }));
  } else {
    parts.push(t('content.xp', { count: lesson.xp }));
  }
  return parts.join(', ');
}

export function useLessonLabel(lesson: LessonMeta, progress: LessonProgress): string {
  const { t } = useTranslation();
  return lessonLabel(t, lesson, progress);
}
