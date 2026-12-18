import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_PROGRESS } from '@/domain/progress';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { PROGRESS_STORAGE_KEY, useProgressStore } from './progressStore';
import { startStorageSync } from './storageSync';

const SAVED = {
  state: {
    progress: {
      version: 1,
      quiz: { '1.01': { correct: 2, total: 3, at: '2026-11-12T12:00:00.000Z' } },
      bosses: { '2.B': { completedAt: '2026-11-12T12:00:00.000Z' } },
    },
  },
  version: 1,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('progress store', () => {
  it.each([
    ['an object of the wrong shape', '{"x":1}'],
    ['text that is not JSON', 'not json'],
    [
      'a wrong version inside the progress',
      JSON.stringify({ state: { progress: { version: 2 } } }),
    ],
  ])('starts empty and warns once for %s', async (_name, stored) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    localStorage.setItem(PROGRESS_STORAGE_KEY, stored);
    await useProgressStore.persist.rehydrate();
    expect(useProgressStore.getState().progress).toEqual(EMPTY_PROGRESS);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('loads valid saved data without a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(SAVED));
    await useProgressStore.persist.rehydrate();
    expect(useProgressStore.getState().progress).toEqual(SAVED.state.progress);
    expect(warn).not.toHaveBeenCalled();
  });

  it('moves saved PostgreSQL results to the lesson ids of their new course', async () => {
    const at = '2026-11-12T12:00:00.000Z';
    const quiz = {
      '3.13': { correct: 3, total: 5, at },
      '3.14': { correct: 4, total: 5, at },
      '3.24': { correct: 5, total: 5, at },
    };
    const progress = { version: 1, quiz, bosses: { '3.B': { completedAt: at } } };
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ state: { progress }, version: 1 }));
    await useProgressStore.persist.rehydrate();
    const loaded = useProgressStore.getState().progress;
    expect(Object.keys(loaded.quiz).sort()).toEqual(['10.01', '10.11', '3.13']);
    expect(loaded.quiz['10.01']?.correct).toBe(4);
    expect(loaded.bosses['3.B']).toBeDefined();
  });

  it('saves every change and keeps only the latest quiz result', () => {
    const { recordQuiz, completeBoss } = useProgressStore.getState();
    recordQuiz('1.01', { correct: 3, total: 3 });
    recordQuiz('1.01', { correct: 1, total: 3 });
    completeBoss('2.B');
    const saved = JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) ?? '{}');
    expect(saved.state.progress.quiz['1.01']).toMatchObject({ correct: 1, total: 3 });
    expect(saved.state.progress.bosses['2.B']).toBeDefined();
    expect(saved.state).not.toHaveProperty('localChanges');
  });

  it('returns the state before and after a change', () => {
    const first = useProgressStore.getState().recordQuiz('1.01', { correct: 3, total: 3 });
    expect(first.before).toEqual(EMPTY_PROGRESS);
    const second = useProgressStore.getState().recordQuiz('1.01', { correct: 1, total: 3 });
    expect(second.before.quiz['1.01']?.correct).toBe(3);
    expect(second.after.quiz['1.01']?.correct).toBe(1);
  });

  it('reset clears progress but not settings', () => {
    useSettingsStore.getState().setTheme('dark');
    useProgressStore.getState().recordQuiz('1.01', { correct: 3, total: 3 });
    useProgressStore.getState().reset();
    expect(useProgressStore.getState().progress).toEqual(EMPTY_PROGRESS);
    expect(useSettingsStore.getState().theme).toBe('dark');
    expect(JSON.parse(localStorage.getItem('pj-settings') ?? '{}').state.theme).toBe('dark');
  });

  it('does not count a reset as a change made by the learner', () => {
    useProgressStore.getState().recordQuiz('1.01', { correct: 3, total: 3 });
    const before = useProgressStore.getState().localChanges;
    useProgressStore.getState().reset();
    expect(useProgressStore.getState().localChanges).toBe(before);
  });
});

describe('storage sync', () => {
  it('rehydrates when another tab changes the saved progress', async () => {
    const stop = startStorageSync();
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(SAVED));
    window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY }));
    await waitFor(() => expect(useProgressStore.getState().progress).toEqual(SAVED.state.progress));
    // It is not counted as a change made here, so nothing animates.
    expect(useProgressStore.getState().localChanges).toBe(0);
    stop();
  });

  it('rehydrates the settings too, and ignores other keys', async () => {
    const stop = startStorageSync();
    localStorage.setItem(
      'pj-settings',
      JSON.stringify({ state: { theme: 'dark', locale: 'en', preferredView: 'list' }, version: 1 }),
    );
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }));
    expect(useSettingsStore.getState().theme).toBe('system');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pj-settings' }));
    await waitFor(() => expect(useSettingsStore.getState().theme).toBe('dark'));
    stop();
  });

  it('stops listening when cleaned up', async () => {
    startStorageSync()();
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(SAVED));
    window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_STORAGE_KEY }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(useProgressStore.getState().progress).toEqual(EMPTY_PROGRESS);
  });
});
