/** The startup fallback in index.html exposes this; it is missing in unit tests. */
interface BootFallback {
  error: (message: string) => void;
  mounted: () => void;
}

declare global {
  interface Window {
    __pjBoot?: BootFallback;
    __pjMounted?: boolean;
  }
}

/** Tells the fallback that React has rendered: it stops watching for startup errors. */
export function markMounted(): void {
  if (window.__pjBoot) window.__pjBoot.mounted();
  else window.__pjMounted = true;
}

/** Shows the "couldn't start" message from index.html (or logs it if the fallback is missing). */
export function showStartupError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(error);
  window.__pjBoot?.error(message);
}
