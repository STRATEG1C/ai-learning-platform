import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { Locale } from '@/i18n/locales';

export type ThemeSetting = 'system' | 'light' | 'dark';
export type ViewSetting = 'map' | 'list';

export interface SettingsState {
  theme: ThemeSetting;
  /** null = not chosen yet */
  locale: Locale | null;
  /** Used in M4. */
  preferredView: ViewSetting;
  setTheme(theme: ThemeSetting): void;
  setLocale(locale: Locale): void;
  setPreferredView(view: ViewSetting): void;
}

export const SETTINGS_STORAGE_KEY = 'pj-settings';

/** localStorage wrapper that falls back to memory when storage throws (e.g. private mode). */
function createSafeStorage(): StateStorage {
  const memory = new Map<string, string>();
  return {
    getItem(name) {
      try {
        return localStorage.getItem(name);
      } catch {
        return memory.get(name) ?? null;
      }
    },
    setItem(name, value) {
      memory.set(name, value);
      try {
        localStorage.setItem(name, value);
      } catch {
        /* kept in memory only */
      }
    },
    removeItem(name) {
      memory.delete(name);
      try {
        localStorage.removeItem(name);
      } catch {
        /* nothing to remove */
      }
    },
  };
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      locale: null,
      preferredView: 'map',
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setPreferredView: (preferredView) => set({ preferredView }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(createSafeStorage),
      partialize: ({ theme, locale, preferredView }) => ({ theme, locale, preferredView }),
    },
  ),
);
