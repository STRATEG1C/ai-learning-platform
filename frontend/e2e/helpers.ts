import type { Page } from '@playwright/test';

export const PROGRESS_KEY = 'pj-progress';

export interface SeedProgress {
  /** Latest quiz results by lesson id. */
  quiz?: Record<string, { correct: number; total: number }>;
  /** Completed boss levels by lesson id. */
  bosses?: string[];
}

const SEEDED_AT = '2026-11-12T12:00:00.000Z';

/**
 * Writes progress to localStorage before the app loads (what zustand's `persist` stores).
 * It only writes when nothing is saved yet, so a reload inside a test keeps what the app saved.
 */
export async function seedProgress(page: Page, { quiz = {}, bosses = [] }: SeedProgress) {
  const value = JSON.stringify({
    state: {
      progress: {
        version: 1,
        quiz: Object.fromEntries(
          Object.entries(quiz).map(([id, r]) => [id, { ...r, at: SEEDED_AT }]),
        ),
        bosses: Object.fromEntries(bosses.map((id) => [id, { completedAt: SEEDED_AT }])),
      },
    },
    version: 1,
  });
  await page.addInitScript(
    ({ key, saved }) => {
      if (window.localStorage.getItem(key) === null) window.localStorage.setItem(key, saved);
    },
    { key: PROGRESS_KEY, saved: value },
  );
}

/** Progress that touches every state: completed, in progress and new lessons, and a boss. */
export const SOME_PROGRESS: SeedProgress = {
  quiz: { '1.01': { correct: 3, total: 3 }, '1.02': { correct: 1, total: 3 } },
  bosses: [],
};
