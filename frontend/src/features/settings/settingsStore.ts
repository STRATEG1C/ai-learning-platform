import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AvatarBody } from '@/domain/avatar';
import type { Locale } from '@/i18n/locales';
import { createSafeStorage } from '@/lib/safeStorage';

export type ThemeSetting = 'system' | 'light' | 'dark';

export interface SettingsState {
  theme: ThemeSetting;
  /** null = not chosen yet */
  locale: Locale | null;
  /** The desktop sidebar is shrunk to a thin rail. */
  sidebarCollapsed: boolean;
  /** The hero on the profile page. */
  avatarBody: AvatarBody;
  setTheme(theme: ThemeSetting): void;
  setLocale(locale: Locale): void;
  setSidebarCollapsed(collapsed: boolean): void;
  setAvatarBody(body: AvatarBody): void;
}

export const SETTINGS_STORAGE_KEY = 'pj-settings';

type PersistedSettings = Pick<
  SettingsState,
  'theme' | 'locale' | 'sidebarCollapsed' | 'avatarBody'
>;

/**
 * Versions 1–3 also stored the list view settings; the list view is gone, so they are dropped.
 * Version 5 added the avatar body.
 */
export function migrateSettings(persisted: unknown, version: number): PersistedSettings {
  const old = (
    typeof persisted === 'object' && persisted !== null ? persisted : {}
  ) as Partial<PersistedSettings>;
  return {
    theme: old.theme ?? 'system',
    locale: old.locale ?? null,
    sidebarCollapsed: version >= 4 ? (old.sidebarCollapsed ?? false) : false,
    avatarBody: old.avatarBody === 'girl' ? 'girl' : 'guy',
  };
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      locale: null,
      sidebarCollapsed: false,
      avatarBody: 'guy',
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setAvatarBody: (avatarBody) => set({ avatarBody }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 5,
      migrate: migrateSettings,
      storage: createJSONStorage(createSafeStorage),
      partialize: ({ theme, locale, sidebarCollapsed, avatarBody }) => ({
        theme,
        locale,
        sidebarCollapsed,
        avatarBody,
      }),
    },
  ),
);
