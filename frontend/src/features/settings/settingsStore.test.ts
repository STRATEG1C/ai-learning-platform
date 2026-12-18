import { describe, expect, it } from 'vitest';
import { migrateSettings, SETTINGS_STORAGE_KEY, useSettingsStore } from './settingsStore';

describe('migrateSettings', () => {
  it('keeps the theme and language and drops the old list settings', () => {
    const v3 = {
      theme: 'light',
      locale: 'uk',
      preferredView: 'map',
      expandedSections: ['a'],
      listFilter: 'open',
    };
    expect(migrateSettings(v3, 3)).toEqual({
      theme: 'light',
      locale: 'uk',
      sidebarCollapsed: false,
      avatarBody: 'guy',
    });
  });

  it('survives broken data', () => {
    expect(migrateSettings(null, 1)).toEqual({
      theme: 'system',
      locale: null,
      sidebarCollapsed: false,
      avatarBody: 'guy',
    });
  });

  it('keeps a saved avatar body', () => {
    expect(
      migrateSettings(
        { theme: 'dark', locale: 'en', sidebarCollapsed: true, avatarBody: 'girl' },
        5,
      ),
    ).toEqual({ theme: 'dark', locale: 'en', sidebarCollapsed: true, avatarBody: 'girl' });
  });

  it('is applied when version 1 data is loaded from storage', async () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { theme: 'dark', locale: 'en', preferredView: 'list' }, version: 1 }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState()).toMatchObject({ theme: 'dark', sidebarCollapsed: false });
    expect(useSettingsStore.getState()).not.toHaveProperty('preferredView');
  });

  it('saves the collapsed sidebar', () => {
    useSettingsStore.getState().setSidebarCollapsed(true);
    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}');
    expect(saved.version).toBe(5);
    expect(saved.state).toEqual({
      theme: 'system',
      locale: null,
      sidebarCollapsed: true,
      avatarBody: 'guy',
    });
  });

  it('saves the avatar body', () => {
    useSettingsStore.getState().setAvatarBody('girl');
    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}');
    expect(saved.state.avatarBody).toBe('girl');
  });
});
