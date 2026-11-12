import {
  averageQuizScore,
  bossesCompleted,
  courseProgress,
  isUntouched,
  quizzesPassed,
  sectionProgress,
  sectionXp,
  type ProgressState,
} from './progress';
import type { LessonMeta, Section } from './types';

/** Everything the profile page shows besides the level (spec §4.7), as plain numbers. */
export interface ProfileSummary {
  /** Nothing started yet: the page shows the empty state. */
  untouched: boolean;
  lessons: { completed: number; total: number };
  quizzes: { passed: number; total: number };
  /** Rounded percentage, or null when no quiz was taken. */
  averageScore: number | null;
  bosses: { completed: number; total: number };
  sections: Array<{
    section: Section;
    lessons: { completed: number; total: number };
    xp: { earned: number; available: number };
  }>;
  /** One per boss level, in course order. `completedAt` is null while it isn't earned. */
  bossBadges: Array<{
    lesson: LessonMeta;
    section: Section | undefined;
    completedAt: string | null;
  }>;
}

export function profileSummary(
  sections: Section[],
  lessons: LessonMeta[],
  progress: ProgressState,
): ProfileSummary {
  return {
    untouched: isUntouched(lessons, progress),
    lessons: courseProgress(lessons, progress),
    quizzes: quizzesPassed(lessons, progress),
    averageScore: averageQuizScore(lessons, progress),
    bosses: bossesCompleted(lessons, progress),
    sections: sections.map((section) => ({
      section,
      lessons: sectionProgress(section, lessons, progress),
      xp: sectionXp(section, lessons, progress),
    })),
    bossBadges: lessons
      .filter((lesson) => lesson.type === 'boss')
      .map((lesson) => ({
        lesson,
        section: sections.find((s) => s.id === lesson.sectionId),
        completedAt: progress.bosses[lesson.id]?.completedAt ?? null,
      })),
  };
}
