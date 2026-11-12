import type { LessonId, LessonMeta, LessonStatus, Section } from './types';

/** Pure progress rules (spec §4.6). No React, no storage: the store only calls these. */

export interface QuizRecord {
  correct: number;
  total: number;
  /** ISO date of the latest attempt. */
  at: string;
}

export interface ProgressState {
  version: 1;
  /** The LATEST attempt per lesson, replaced every time. */
  quiz: Record<LessonId, QuizRecord>;
  /** Boss levels (no quiz). */
  bosses: Record<LessonId, { completedAt: string }>;
}

export const EMPTY_PROGRESS: ProgressState = { version: 1, quiz: {}, bosses: {} };

export interface LevelInfo {
  level: number;
  levelStartXp: number;
  nextLevelXp: number;
  /** Progress through the current level, 0..1. */
  fraction: number;
}

// ---- facts ----

/** Every finished attempt replaces the saved result, even a lower one. */
export function recordQuizAttempt(
  progress: ProgressState,
  id: LessonId,
  result: { correct: number; total: number },
  now: Date,
): ProgressState {
  return {
    ...progress,
    quiz: {
      ...progress.quiz,
      [id]: { correct: result.correct, total: result.total, at: now.toISOString() },
    },
  };
}

/** Boss levels can't be undone: completing twice keeps the first date. */
export function completeBoss(progress: ProgressState, id: LessonId, now: Date): ProgressState {
  if (progress.bosses[id]) return progress;
  return { ...progress, bosses: { ...progress.bosses, [id]: { completedAt: now.toISOString() } } };
}

// ---- derived ----

/** A quiz record with `total === 0` is invalid data and counts as no record. */
function validQuiz(progress: ProgressState, id: LessonId): QuizRecord | null {
  const record = progress.quiz[id];
  return record && record.total > 0 ? record : null;
}

export function lessonStatus(lesson: LessonMeta, progress: ProgressState): LessonStatus {
  if (lesson.type === 'boss') return progress.bosses[lesson.id] ? 'completed' : 'new';
  const record = validQuiz(progress, lesson.id);
  if (!record) return 'new';
  return record.correct >= record.total ? 'completed' : 'in-progress';
}

export function lessonStatuses(
  lessons: LessonMeta[],
  progress: ProgressState,
): Map<LessonId, LessonStatus> {
  return new Map(lessons.map((lesson) => [lesson.id, lessonStatus(lesson, progress)]));
}

/** The first lesson in course order that isn't completed, or null when everything is done. */
export function currentLessonId(lessons: LessonMeta[], progress: ProgressState): LessonId | null {
  return lessons.find((lesson) => lessonStatus(lesson, progress) !== 'completed')?.id ?? null;
}

export function lessonXp(lesson: LessonMeta, progress: ProgressState): number {
  if (lesson.type === 'boss') return progress.bosses[lesson.id] ? lesson.xp : 0;
  const record = validQuiz(progress, lesson.id);
  if (!record) return 0;
  const ratio = Math.min(Math.max(record.correct, 0), record.total) / record.total;
  return Math.round(lesson.xp * ratio);
}

/** Records for lessons that are not in `lessons` give no XP. */
export function totalXp(lessons: LessonMeta[], progress: ProgressState): number {
  return lessons.reduce((sum, lesson) => sum + lessonXp(lesson, progress), 0);
}

/** `level = floor(sqrt(xp / 100)) + 1`. Level n starts at `100 × (n − 1)²` XP. */
export function levelInfo(xp: number): LevelInfo {
  const safe = Math.max(0, xp);
  const level = Math.floor(Math.sqrt(safe / 100)) + 1;
  const levelStartXp = 100 * (level - 1) ** 2;
  const nextLevelXp = 100 * level ** 2;
  const fraction = (safe - levelStartXp) / (nextLevelXp - levelStartXp);
  return { level, levelStartXp, nextLevelXp, fraction };
}

function countCompleted(lessons: LessonMeta[], progress: ProgressState) {
  return {
    completed: lessons.filter((l) => lessonStatus(l, progress) === 'completed').length,
    total: lessons.length,
  };
}

export function courseProgress(lessons: LessonMeta[], progress: ProgressState) {
  return countCompleted(lessons, progress);
}

export function sectionProgress(section: Section, lessons: LessonMeta[], progress: ProgressState) {
  return countCompleted(
    lessons.filter((lesson) => lesson.sectionId === section.id),
    progress,
  );
}

// ---- what one quiz attempt changed ----

export interface QuizOutcome {
  /** The lesson's XP before and after the attempt. */
  xpBefore: number;
  xpAfter: number;
  /** The XP of a perfect result, for "33 of 50 XP". */
  maxXp: number;
  /** The saved result before this attempt, or null on the first attempt. */
  previous: { correct: number; total: number } | null;
  /** True when the lesson is completed after the attempt. */
  completed: boolean;
}

/** Compares a lesson before and after an attempt, for the results card. */
export function quizOutcome(
  lesson: LessonMeta,
  before: ProgressState,
  after: ProgressState,
): QuizOutcome {
  const previous = validQuiz(before, lesson.id);
  return {
    xpBefore: lessonXp(lesson, before),
    xpAfter: lessonXp(lesson, after),
    maxXp: lesson.xp,
    previous: previous ? { correct: previous.correct, total: previous.total } : null,
    completed: lessonStatus(lesson, after) === 'completed',
  };
}
