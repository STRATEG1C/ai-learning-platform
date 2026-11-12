import { EMPTY_PROGRESS, type ProgressState } from '@/domain/progress';
import { useProgressStore } from '@/features/progress/progressStore';

export interface SeedProgress {
  /** Latest quiz results by lesson id. */
  quiz?: Record<string, { correct: number; total: number; at?: string }>;
  /** Completed boss levels by lesson id (an ISO date, or `true` for a default date). */
  bosses?: Record<string, string | true>;
}

const DEFAULT_DATE = '2026-11-12T12:00:00.000Z';

/** Puts progress into the store, as if the learner had played. Stores are reset in setup.ts. */
export function seedProgress({ quiz = {}, bosses = {} }: SeedProgress): ProgressState {
  const progress: ProgressState = {
    ...EMPTY_PROGRESS,
    quiz: Object.fromEntries(
      Object.entries(quiz).map(([id, r]) => [
        id,
        { correct: r.correct, total: r.total, at: r.at ?? DEFAULT_DATE },
      ]),
    ),
    bosses: Object.fromEntries(
      Object.entries(bosses).map(([id, at]) => [
        id,
        { completedAt: at === true ? DEFAULT_DATE : at },
      ]),
    ),
  };
  useProgressStore.setState({ progress });
  return progress;
}
