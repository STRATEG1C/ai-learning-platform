import { describe, expect, it } from 'vitest';
import { migrateSettings, SETTINGS_STORAGE_KEY, useSettingsStore } from './settingsStore';

describe('migrateSettings', () => {
  it('adds the list settings to version 1 data and keeps the old theme and language', () => {
    const migrated = migrateSettings({ theme: 'dark', locale: 'uk', preferredView: 'list' }, 1);
    expect(migrated).toEqual({
      theme: 'dark',
      locale: 'uk',
      preferredView: 'list',
      expandedSections: null,
      listFilter: 'all',
    });
  });

  it('moves a saved map view to the list default (it was only the old default)', () => {
    expect(migrateSettings({ theme: 'dark', preferredView: 'map' }, 1)).toMatchObject({
      preferredView: 'list',
    });
    const v2 = {
      theme: 'light',
      locale: 'en',
      preferredView: 'map',
      expandedSections: ['a'],
      listFilter: 'open',
    };
    expect(migrateSettings(v2, 2)).toEqual({ ...v2, preferredView: 'list' });
  });

  it('survives broken data', () => {
    expect(migrateSettings(null, 1)).toEqual({
      theme: 'system',
      locale: null,
      preferredView: 'list',
      expandedSections: null,
      listFilter: 'all',
    });
  });

  it('leaves version 3 data alone, so a later choice of the map is kept', () => {
    const data = {
      theme: 'light',
      locale: 'en',
      preferredView: 'map',
      expandedSections: ['a'],
      listFilter: 'open',
    };
    expect(migrateSettings(data, 3)).toEqual(data);
  });

  it('opens in the list view by default', () => {
    expect(useSettingsStore.getState().preferredView).toBe('list');
  });

  it('is applied when version 1 data is loaded from storage', async () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { theme: 'dark', locale: 'en', preferredView: 'list' }, version: 1 }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState()).toMatchObject({
      theme: 'dark',
      preferredView: 'list',
      expandedSections: null,
      listFilter: 'all',
    });
  });

  it('saves the list settings', () => {
    useSettingsStore.getState().setExpandedSections(['python-basics']);
    useSettingsStore.getState().setListFilter('open');
    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? '{}');
    expect(saved.version).toBe(3);
    expect(saved.state).toMatchObject({ expandedSections: ['python-basics'], listFilter: 'open' });
  });
});
