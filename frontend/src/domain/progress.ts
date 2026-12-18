import type { LessonId, LessonMeta, LessonStatus, Course } from './types';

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

/** Moves results saved under old lesson ids to the new ids. A result already under a new id wins. */
export function renameLessonIds(
  progress: ProgressState,
  renames: Record<LessonId, LessonId>,
): ProgressState {
  const rename = <T>(records: Record<LessonId, T>): Record<LessonId, T> => {
    const result: Record<LessonId, T> = {};
    for (const [id, record] of Object.entries(records)) {
      const target = renames[id] ?? id;
      if (target === id || !(target in records)) result[target] = record;
    }
    return result;
  };
  return { ...progress, quiz: rename(progress.quiz), bosses: rename(progress.bosses) };
}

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

/**
 * True when a saved result is for a quiz of another size than the current one (a question was
 * added or removed since). Such a lesson can't be completed until the quiz is taken again.
 */
export function quizChanged(lesson: LessonMeta, progress: ProgressState): boolean {
  if (lesson.type === 'boss') return false;
  const record = validQuiz(progress, lesson.id);
  return record !== null && record.total !== lesson.quizSize;
}

export function lessonStatus(lesson: LessonMeta, progress: ProgressState): LessonStatus {
  if (lesson.type === 'boss') return progress.bosses[lesson.id] ? 'completed' : 'new';
  const record = validQuiz(progress, lesson.id);
  if (!record) return 'new';
  if (record.total !== lesson.quizSize) return 'in-progress';
  return record.correct >= record.total ? 'completed' : 'in-progress';
}

export function lessonStatuses(
  lessons: LessonMeta[],
  progress: ProgressState,
): Map<LessonId, LessonStatus> {
  return new Map(lessons.map((lesson) => [lesson.id, lessonStatus(lesson, progress)]));
}

/**
 * True once the lesson has any result: a quiz attempt, whatever the score, or a completed boss
 * level. That is enough to open the next lesson.
 */
export function hasResult(lesson: LessonMeta, progress: ProgressState): boolean {
  return lessonStatus(lesson, progress) !== 'new';
}

/**
 * The first required lesson in course order without a result; once they all have one, the first
 * required lesson that isn't completed, then the first optional one left. Null when everything
 * is done.
 */
export function currentLessonId(lessons: LessonMeta[], progress: ProgressState): LessonId | null {
  const required = lessons.filter((lesson) => !lesson.optional);
  const open = lessons.filter((lesson) => lessonStatus(lesson, progress) !== 'completed');
  return (
    (
      required.find((lesson) => !hasResult(lesson, progress)) ??
      open.find((lesson) => !lesson.optional) ??
      open[0]
    )?.id ?? null
  );
}

/**
 * For each locked lesson, the lesson to finish first. Within a course, a lesson waits until the
 * nearest required lesson before it has a result, whatever the score. Optional lessons never wait
 * and are never waited for, and a lesson that already has progress stays open.
 */
export function lessonLocks(
  lessons: LessonMeta[],
  progress: ProgressState,
): Map<LessonId, LessonMeta> {
  const locks = new Map<LessonId, LessonMeta>();
  const previous = new Map<string, LessonMeta>();
  for (const lesson of lessons) {
    const before = previous.get(lesson.courseId);
    if (
      before &&
      !lesson.optional &&
      !hasResult(lesson, progress) &&
      !hasResult(before, progress)
    ) {
      locks.set(lesson.id, before);
    }
    if (!lesson.optional) previous.set(lesson.courseId, lesson);
  }
  return locks;
}

/**
 * The course of the lesson with the latest activity (a quiz attempt or a completed boss level).
 * Null when nothing was done yet in a lesson that still exists.
 */
export function lastCourseId(lessons: LessonMeta[], progress: ProgressState): string | null {
  let latest: { at: string; courseId: string } | null = null;
  for (const lesson of lessons) {
    const at = progress.quiz[lesson.id]?.at ?? progress.bosses[lesson.id]?.completedAt;
    if (at && (!latest || at > latest.at)) latest = { at, courseId: lesson.courseId };
  }
  return latest?.courseId ?? null;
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

export function overallProgress(lessons: LessonMeta[], progress: ProgressState) {
  return countCompleted(lessons, progress);
}

export function courseProgress(course: Course, lessons: LessonMeta[], progress: ProgressState) {
  return countCompleted(
    lessons.filter((lesson) => lesson.courseId === course.id),
    progress,
  );
}

/** One requirement of a course: complete any one of `courses`. */
export interface Requirement {
  courses: Course[];
  met: boolean;
}

/**
 * Every requirement of a course and whether it is met. A required course counts once each of its
 * required lessons has a result, whatever the score; one without lessons (a planned one) never
 * does.
 */
export function courseRequirements(
  course: Course,
  courses: Course[],
  lessons: LessonMeta[],
  progress: ProgressState,
): Requirement[] {
  const isCompleted = (c: Course) => {
    const own = lessons.filter((lesson) => lesson.courseId === c.id && !lesson.optional);
    return own.length > 0 && own.every((lesson) => hasResult(lesson, progress));
  };
  return course.requires.flatMap((ids) => {
    const options = ids.flatMap((id) => courses.filter((c) => c.id === id));
    return options.length > 0 ? [{ courses: options, met: options.some(isCompleted) }] : [];
  });
}

/** The requirements not met yet, each as the courses to choose from; the course is locked while any are left. */
export function missingRequirements(
  course: Course,
  courses: Course[],
  lessons: LessonMeta[],
  progress: ProgressState,
): Course[][] {
  return courseRequirements(course, courses, lessons, progress)
    .filter((r) => !r.met)
    .map((r) => r.courses);
}

// ---- profile statistics (spec §4.7) ----

const isBoss = (lesson: LessonMeta) => lesson.type === 'boss';

/** Regular lessons whose quiz is passed (completed), out of all regular lessons. */
export function quizzesPassed(lessons: LessonMeta[], progress: ProgressState) {
  const regular = lessons.filter((lesson) => !isBoss(lesson));
  return {
    passed: regular.filter((lesson) => lessonStatus(lesson, progress) === 'completed').length,
    total: regular.length,
  };
}

/**
 * The mean of `correct / total` of the latest attempts, as a rounded percentage. Only regular
 * lessons with a saved attempt count. Null when there is none.
 */
export function averageQuizScore(lessons: LessonMeta[], progress: ProgressState): number | null {
  const ratios = lessons
    .filter((lesson) => !isBoss(lesson))
    .flatMap((lesson) => {
      const record = validQuiz(progress, lesson.id);
      return record ? [Math.min(Math.max(record.correct, 0), record.total) / record.total] : [];
    });
  if (ratios.length === 0) return null;
  return Math.round((ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) * 100);
}

export function bossesCompleted(lessons: LessonMeta[], progress: ProgressState) {
  const bosses = lessons.filter(isBoss);
  return {
    completed: bosses.filter((lesson) => lessonStatus(lesson, progress) === 'completed').length,
    total: bosses.length,
  };
}

/** XP earned in a course and the XP that all its lessons offer. */
export function courseXp(course: Course, lessons: LessonMeta[], progress: ProgressState) {
  const inCourse = lessons.filter((lesson) => lesson.courseId === course.id);
  return {
    earned: inCourse.reduce((sum, lesson) => sum + lessonXp(lesson, progress), 0),
    available: inCourse.reduce((sum, lesson) => sum + lesson.xp, 0),
  };
}

/** True when the learner has not started: no lesson has a saved attempt or a completed boss. */
export function isUntouched(lessons: LessonMeta[], progress: ProgressState): boolean {
  return lessons.every((lesson) => lessonStatus(lesson, progress) === 'new');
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
  /** True when the lesson was not completed before the attempt and is now (worth a celebration). */
  becameCompleted: boolean;
}

/** Compares a lesson before and after an attempt, for the results card. */
export function quizOutcome(
  lesson: LessonMeta,
  before: ProgressState,
  after: ProgressState,
): QuizOutcome {
  const previous = validQuiz(before, lesson.id);
  const completed = lessonStatus(lesson, after) === 'completed';
  return {
    xpBefore: lessonXp(lesson, before),
    xpAfter: lessonXp(lesson, after),
    maxXp: lesson.xp,
    previous: previous ? { correct: previous.correct, total: previous.total } : null,
    completed,
    becameCompleted: completed && lessonStatus(lesson, before) !== 'completed',
  };
}
