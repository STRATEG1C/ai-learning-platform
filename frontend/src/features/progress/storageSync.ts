import { SETTINGS_STORAGE_KEY, useSettingsStore } from '@/features/settings/settingsStore';
import { PROGRESS_STORAGE_KEY, useProgressStore } from './progressStore';

/**
 * Picks up changes made in another browser tab: a `storage` event for one of our keys
 * re-reads that store. Returns a function that stops listening.
 */
export function startStorageSync(): () => void {
  function handleStorage(event: StorageEvent) {
    // `key` is null when the whole storage was cleared.
    if (event.key === null || event.key === PROGRESS_STORAGE_KEY) {
      void useProgressStore.persist.rehydrate();
    }
    if (event.key === null || event.key === SETTINGS_STORAGE_KEY) {
      void useSettingsStore.persist.rehydrate();
    }
  }
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}
