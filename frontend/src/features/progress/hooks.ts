import { useMemo } from 'react';
import { useCatalog } from '@/data/hooks';
import {
  overallProgress,
  currentLessonId,
  lastCourseId,
  levelInfo,
  lessonStatus,
  quizChanged,
  lessonStatuses,
  lessonLocks,
  lessonXp,
  courseProgress,
  courseRequirements,
  missingRequirements,
  type Requirement,
  totalXp,
  type LevelInfo,
  type QuizRecord,
} from '@/domain/progress';
import { avatarLoadout, finishedCourses, type AvatarLoadout } from '@/domain/avatar';
import { profileSummary, type ProfileSummary } from '@/domain/profile';
import type { Course, LessonId, LessonMeta, LessonStatus } from '@/domain/types';
import { useProgressStore, type ProgressChange } from './progressStore';

/** The only way for components to read or change progress (the store may change in Phase 2). */

export function useLessonStatuses(): Map<LessonId, LessonStatus> {
  const { lessons } = useCatalog();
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
  const { lessons } = useCatalog();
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

/** The first lesson that isn't completed: in one course when `courseId` is given, else in all. */
export function useCurrentLesson(courseId?: string): LessonMeta | null {
  const { lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const scope = courseId ? lessons.filter((l) => l.courseId === courseId) : lessons;
    const id = currentLessonId(scope, progress);
    return scope.find((l) => l.id === id) ?? null;
  }, [lessons, progress, courseId]);
}

/** Where the learner is: the course they worked in last, or the current lesson's course. */
export function useLastCourseId(): string | null {
  const { lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(
    () =>
      lastCourseId(lessons, progress) ??
      lessons.find((l) => l.id === currentLessonId(lessons, progress))?.courseId ??
      null,
    [lessons, progress],
  );
}

export function useXp(): { xp: number } & LevelInfo {
  const { lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const xp = totalXp(lessons, progress);
    return { xp, ...levelInfo(xp) };
  }, [lessons, progress]);
}

/** What the profile hero wears: one item per finished course. */
export function useAvatarLoadout(): AvatarLoadout {
  const { courses, lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(
    () => avatarLoadout(finishedCourses(courses, lessons, progress)),
    [courses, lessons, progress],
  );
}

export function useOverallProgress(): { completed: number; total: number } {
  const { lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => overallProgress(lessons, progress), [lessons, progress]);
}

export function useCourseProgress(courseId: string): { completed: number; total: number } {
  const { courses, lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const course = courses.find((s) => s.id === courseId);
    return course ? courseProgress(course, lessons, progress) : { completed: 0, total: 0 };
  }, [courses, lessons, progress, courseId]);
}

/** For each locked lesson, the lesson to complete first. */
export function useLessonLocks(): Map<LessonId, LessonMeta> {
  const { lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => lessonLocks(lessons, progress), [lessons, progress]);
}

/** The lesson to complete before `id` opens, or null when it is open. */
export function useLessonLock(id: LessonId): LessonMeta | null {
  return useLessonLocks().get(id) ?? null;
}

/** For each course, the requirements not met yet (courses to choose from). A course with any is locked. */
export function useCourseLocks(): Map<string, Course[][]> {
  const { courses, lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(
    () => new Map(courses.map((c) => [c.id, missingRequirements(c, courses, lessons, progress)])),
    [courses, lessons, progress],
  );
}

/** The requirements not met yet before `courseId` opens; empty when it is open. */
export function useCourseLock(courseId: string): Course[][] {
  return useCourseLocks().get(courseId) ?? NO_REQUIREMENTS;
}

/** Every requirement of `courseId`, met or not. */
export function useCourseRequirements(courseId: string): Requirement[] {
  const { courses, lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => {
    const course = courses.find((c) => c.id === courseId);
    return course ? courseRequirements(course, courses, lessons, progress) : [];
  }, [courses, lessons, progress, courseId]);
}

const NO_REQUIREMENTS: Course[][] = [];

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
  const { courses, lessons } = useCatalog();
  const progress = useProgressStore((state) => state.progress);
  return useMemo(() => profileSummary(courses, lessons, progress), [courses, lessons, progress]);
}
