import {
  averageQuizScore,
  bossesCompleted,
  overallProgress,
  isUntouched,
  quizzesPassed,
  courseProgress,
  courseXp,
  type ProgressState,
} from './progress';
import type { LessonMeta, Course } from './types';

/** Everything the profile page shows besides the level (spec §4.7), as plain numbers. */
export interface ProfileSummary {
  /** Nothing started yet: the page shows the empty state. */
  untouched: boolean;
  lessons: { completed: number; total: number };
  quizzes: { passed: number; total: number };
  /** Rounded percentage, or null when no quiz was taken. */
  averageScore: number | null;
  bosses: { completed: number; total: number };
  courses: Array<{
    course: Course;
    lessons: { completed: number; total: number };
    xp: { earned: number; available: number };
  }>;
  /** One per boss level, in course order. `completedAt` is null while it isn't earned. */
  bossBadges: Array<{
    lesson: LessonMeta;
    course: Course | undefined;
    completedAt: string | null;
  }>;
}

export function profileSummary(
  courses: Course[],
  lessons: LessonMeta[],
  progress: ProgressState,
): ProfileSummary {
  return {
    untouched: isUntouched(lessons, progress),
    lessons: overallProgress(lessons, progress),
    quizzes: quizzesPassed(lessons, progress),
    averageScore: averageQuizScore(lessons, progress),
    bosses: bossesCompleted(lessons, progress),
    courses: courses.map((course) => ({
      course,
      lessons: courseProgress(course, lessons, progress),
      xp: courseXp(course, lessons, progress),
    })),
    bossBadges: lessons
      .filter((lesson) => lesson.type === 'boss')
      .map((lesson) => ({
        lesson,
        course: courses.find((s) => s.id === lesson.courseId),
        completedAt: progress.bosses[lesson.id]?.completedAt ?? null,
      })),
  };
}
