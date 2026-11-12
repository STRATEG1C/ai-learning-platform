import type { StateStorage } from 'zustand/middleware';

/** localStorage (or sessionStorage) wrapper that falls back to memory when storage throws (e.g. private mode). */
export function createSafeStorage(area: 'local' | 'session' = 'local'): StateStorage {
  const memory = new Map<string, string>();
  // Looked up on every call, so a blocked storage throws inside the try blocks below.
  const storage = () => (area === 'session' ? sessionStorage : localStorage);
  return {
    getItem(name) {
      try {
        return storage().getItem(name);
      } catch {
        return memory.get(name) ?? null;
      }
    },
    setItem(name, value) {
      memory.set(name, value);
      try {
        storage().setItem(name, value);
      } catch {
        /* kept in memory only */
      }
    },
    removeItem(name) {
      memory.delete(name);
      try {
        storage().removeItem(name);
      } catch {
        /* nothing to remove */
      }
    },
  };
}
