// Phase 2 seam: the storage below (localStorage) is replaced by an API-backed adapter.
// Components must only use the hooks in `./hooks.ts`, never this store directly.
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import * as z from 'zod/mini';
import {
  completeBoss as completeBossFact,
  EMPTY_PROGRESS,
  recordQuizAttempt,
  renameLessonIds,
  type ProgressState,
} from '@/domain/progress';
import { createSafeStorage } from '@/lib/safeStorage';

export const PROGRESS_STORAGE_KEY = 'pj-progress';

/** Version 2: the PostgreSQL lessons 3.14–3.24 moved to their own course as 10.01–10.11. */
const LESSON_ID_RENAMES: Record<string, string> = Object.fromEntries(
  Array.from({ length: 11 }, (_, i) => [`3.${i + 14}`, `10.${String(i + 1).padStart(2, '0')}`]),
);

export const progressSchema = z.object({
  version: z.literal(1),
  quiz: z.record(
    z.string(),
    z.object({
      correct: z.int().check(z.minimum(0)),
      // A total of 0 is invalid data that the domain functions ignore.
      total: z.int().check(z.minimum(0)),
      at: z.string(),
    }),
  ),
  bosses: z.record(z.string(), z.object({ completedAt: z.string() })),
});

/** What zustand's `persist` writes for this store. */
const storedSchema = z.object({ state: z.object({ progress: progressSchema }) });

/** A change of progress: the state before and after one action. */
export interface ProgressChange {
  before: ProgressState;
  after: ProgressState;
}

export interface ProgressStoreState {
  progress: ProgressState;
  /** Counts changes made in this tab (not reset, not other tabs). Not persisted. */
  localChanges: number;
  recordQuiz(id: string, result: { correct: number; total: number }): ProgressChange;
  completeBoss(id: string): ProgressChange;
  reset(): void;
}

/** Reads the stored value and drops it (with one warning) when it isn't valid progress. */
function createValidatedStorage(): StateStorage {
  const storage = createSafeStorage();
  return {
    ...storage,
    getItem(name) {
      const raw = storage.getItem(name);
      // The safe storage is synchronous: anything that isn't text is "nothing stored".
      if (typeof raw !== 'string') return null;
      let valid = false;
      try {
        valid = storedSchema.safeParse(JSON.parse(raw)).success;
      } catch {
        valid = false;
      }
      if (valid) return raw;
      console.warn(`Ignoring invalid saved progress in "${name}". Starting with empty progress.`);
      return null;
    },
  };
}

export const useProgressStore = create<ProgressStoreState>()(
  persist(
    (set, get) => ({
      progress: EMPTY_PROGRESS,
      localChanges: 0,
      recordQuiz: (id, result) => {
        const before = get().progress;
        const after = recordQuizAttempt(before, id, result, new Date());
        set((state) => ({ progress: after, localChanges: state.localChanges + 1 }));
        return { before, after };
      },
      completeBoss: (id) => {
        const before = get().progress;
        const after = completeBossFact(before, id, new Date());
        set((state) => ({ progress: after, localChanges: state.localChanges + 1 }));
        return { before, after };
      },
      reset: () => set({ progress: EMPTY_PROGRESS }),
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      version: 2,
      migrate: (persisted, version) => {
        const state = persisted as Pick<ProgressStoreState, 'progress'>;
        if (version >= 2) return state;
        return { progress: renameLessonIds(state.progress, LESSON_ID_RENAMES) };
      },
      storage: createJSONStorage(createValidatedStorage),
      partialize: ({ progress }) => ({ progress }),
    },
  ),
);
