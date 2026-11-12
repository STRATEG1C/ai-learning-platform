import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Locale } from '@/i18n/locales';
import { createSafeStorage } from '@/lib/safeStorage';

export type ThemeSetting = 'system' | 'light' | 'dark';
export type ViewSetting = 'map' | 'list';

export interface SettingsState {
  theme: ThemeSetting;
  /** null = not chosen yet */
  locale: Locale | null;
  /** The course home opens in this view (used from M5). */
  preferredView: ViewSetting;
  setTheme(theme: ThemeSetting): void;
  setLocale(locale: Locale): void;
  setPreferredView(view: ViewSetting): void;
}

export const SETTINGS_STORAGE_KEY = 'pj-settings';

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
