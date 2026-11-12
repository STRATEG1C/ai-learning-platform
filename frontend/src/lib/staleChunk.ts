import { createSafeStorage } from '@/lib/safeStorage';

const FLAG = 'pj-stale-reload';
const CLEAR_AFTER_MS = 5000;
const storage = createSafeStorage('session');

/** Chrome, Safari and Firefox word a failed dynamic import differently. */
const STALE_CHUNK =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

export function isStaleChunkError(error: unknown): boolean {
  return error instanceof Error && STALE_CHUNK.test(error.message);
}

/**
 * Reloads the page, but only once per session: a missing code chunk means the browser needs the
 * new index.html. Returns false (and does nothing) if it already reloaded, so it can't loop.
 */
export function reloadOnce(): boolean {
  if (storage.getItem(FLAG)) return false;
  storage.setItem(FLAG, '1');
  window.location.reload();
  return true;
}

/** Once the app has run fine for a few seconds, a later stale chunk may reload again. */
export function clearReloadFlagSoon(): void {
  setTimeout(() => storage.removeItem(FLAG), CLEAR_AFTER_MS);
}
