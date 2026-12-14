import type { Page } from '@playwright/test';

export const PROGRESS_KEY = 'pj-progress';

export interface SeedProgress {
  /** Latest quiz results by lesson id. */
  quiz?: Record<string, { correct: number; total: number }>;
  /** Completed boss levels by lesson id. */
  bosses?: string[];
}

const SEEDED_AT = '2026-11-12T12:00:00.000Z';

/** Progress as zustand's `persist` stores it. */
export function progressJson({ quiz = {}, bosses = [] }: SeedProgress): string {
  return JSON.stringify({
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
}

/**
 * Writes progress to localStorage before the app loads.
 * It only writes when nothing is saved yet, so a reload inside a test keeps what the app saved.
 */
export async function seedProgress(page: Page, seed: SeedProgress) {
  const value = progressJson(seed);
  await page.addInitScript(
    ({ key, saved }) => {
      if (window.localStorage.getItem(key) === null) window.localStorage.setItem(key, saved);
    },
    { key: PROGRESS_KEY, saved: value },
  );
}

const done = { correct: 5, total: 5 };

/**
 * Progress that touches every state: completed, in progress, new and locked lessons. 1.01–1.05 are
 * completed and 1.06 (strings), the lesson most specs open, is in progress, so 1.07 is open and
 * 1.08 is locked.
 */
export const SOME_PROGRESS: SeedProgress = {
  quiz: {
    '1.01': done,
    '1.02': done,
    '1.03': done,
    '1.04': done,
    '1.05': done,
    '1.06': { correct: 2, total: 5 },
  },
  bosses: [],
};
