import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Locale } from '@/i18n/locales';
import { createSafeStorage } from '@/lib/safeStorage';

export type ThemeSetting = 'system' | 'light' | 'dark';
export type ViewSetting = 'map' | 'list';
export type ListFilter = 'all' | 'open';

export interface SettingsState {
  theme: ThemeSetting;
  /** null = not chosen yet */
  locale: Locale | null;
  /** The course home opens in this view when the URL doesn't say. */
  preferredView: ViewSetting;
  /** Ids of the open sections in the list view. null = use the default (the current section). */
  expandedSections: string[] | null;
  /** Which lessons the list view shows. */
  listFilter: ListFilter;
  setTheme(theme: ThemeSetting): void;
  setLocale(locale: Locale): void;
  setPreferredView(view: ViewSetting): void;
  setExpandedSections(ids: string[]): void;
  setListFilter(filter: ListFilter): void;
}

export const SETTINGS_STORAGE_KEY = 'pj-settings';

type PersistedSettings = Pick<
  SettingsState,
  'theme' | 'locale' | 'preferredView' | 'expandedSections' | 'listFilter'
>;

/**
 * Version 1 had no list settings; they get defaults. Before version 3 the saved view was always
 * 'map' (zustand saves the default even when nobody chose), so older data moves to the new
 * default, 'list' (spec §4.2). The app has no real users yet, so nothing is lost.
 */
export function migrateSettings(persisted: unknown, version: number): PersistedSettings {
  const old = (
    typeof persisted === 'object' && persisted !== null ? persisted : {}
  ) as Partial<PersistedSettings>;
  if (version >= 3) return old as PersistedSettings;
  return {
    theme: old.theme ?? 'system',
    locale: old.locale ?? null,
    preferredView: 'list',
    expandedSections: version >= 2 ? (old.expandedSections ?? null) : null,
    listFilter: version >= 2 ? (old.listFilter ?? 'all') : 'all',
  };
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      locale: null,
      preferredView: 'list',
      expandedSections: null,
      listFilter: 'all',
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setPreferredView: (preferredView) => set({ preferredView }),
      setExpandedSections: (expandedSections) => set({ expandedSections }),
      setListFilter: (listFilter) => set({ listFilter }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 3,
      migrate: migrateSettings,
      storage: createJSONStorage(createSafeStorage),
      partialize: ({ theme, locale, preferredView, expandedSections, listFilter }) => ({
        theme,
        locale,
        preferredView,
        expandedSections,
        listFilter,
      }),
    },
  ),
);
