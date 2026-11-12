import { useMemo } from 'react';
import { useCourse } from '@/data/hooks';
import {
  courseProgress,
  currentLessonId,
  levelInfo,
  lessonStatus,
  quizChanged,
  lessonStatuses,
  lessonXp,
  sectionProgress,
  totalXp,
  type LevelInfo,
  type QuizRecord,
} from '@/domain/progress';
import { profileSummary, type ProfileSummary } from '@/domain/profile';
import type { LessonId, LessonMeta, LessonStatus } from '@/domain/types';
import { useProgressStore, type ProgressChange } from './progressStore';

/** The only way for components to read or change progress (the store may change in Phase 2). */

export function useLessonStatuses(): Map<LessonId, LessonStatus> {
  const { lessons } = useCourse();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => lessonStatuses(lessons, progress), [lessons, progress]);
}

export interface LessonProgress {
  status: LessonStatus;
  /** XP earned now (follows the latest quiz result). */
  xp: number;
  /** XP of a perfect result. */
  maxXp: number;
  quiz: QuizRecord | null;
  bossCompletedAt: string | null;
  /** The saved result is for a quiz of another size than the current one (spec §4.6). */
  quizChanged: boolean;
}

export function useLessonProgress(id: LessonId): LessonProgress {
  const { lessons } = useCourse();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const lesson = lessons.find((l) => l.id === id);
    const record = progress.quiz[id];
    return {
      status: lesson ? lessonStatus(lesson, progress) : 'new',
      xp: lesson ? lessonXp(lesson, progress) : 0,
      maxXp: lesson?.xp ?? 0,
      // A record with total 0 is invalid and counts as no result.
      quiz: record && record.total > 0 ? record : null,
      bossCompletedAt: progress.bosses[id]?.completedAt ?? null,
      quizChanged: lesson ? quizChanged(lesson, progress) : false,
    };
  }, [lessons, progress, id]);
}

export function useCurrentLesson(): LessonMeta | null {
  const { lessons } = useCourse();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const id = currentLessonId(lessons, progress);
    return lessons.find((l) => l.id === id) ?? null;
  }, [lessons, progress]);
}

export function useXp(): { xp: number } & LevelInfo {
  const { lessons } = useCourse();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const xp = totalXp(lessons, progress);
    return { xp, ...levelInfo(xp) };
  }, [lessons, progress]);
}

export function useCourseProgress(): { completed: number; total: number } {
  const { lessons } = useCourse();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => courseProgress(lessons, progress), [lessons, progress]);
}

export function useSectionProgress(sectionId: string): { completed: number; total: number } {
  const { sections, lessons } = useCourse();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const section = sections.find((s) => s.id === sectionId);
    return section ? sectionProgress(section, lessons, progress) : { completed: 0, total: 0 };
  }, [sections, lessons, progress, sectionId]);
}

/** Counts changes made in this tab. Lets the XP chip tell a real gain from a reload or reset. */
export function useLocalChangeCount(): number {
  return useProgressStore((state) => state.localChanges);
}

export interface ProgressActions {
  recordQuiz(id: LessonId, result: { correct: number; total: number }): ProgressChange;
  completeBoss(id: LessonId): ProgressChange;
  reset(): void;
}

export function useProgressActions(): ProgressActions {
  const recordQuiz = useProgressStore((state) => state.recordQuiz);
  const completeBoss = useProgressStore((state) => state.completeBoss);
  const reset = useProgressStore((state) => state.reset);
  return useMemo(() => ({ recordQuiz, completeBoss, reset }), [recordQuiz, completeBoss, reset]);
}

export function useProfileSummary(): ProfileSummary {
  const { sections, lessons } = useCourse();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => profileSummary(sections, lessons, progress), [sections, lessons, progress]);
}
