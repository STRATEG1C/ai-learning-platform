import { vi } from 'vitest';

/** The width that tests get unless they call `setViewportWidth`: a desktop screen. */
export const DEFAULT_VIEWPORT_WIDTH = 1280;

interface Subscription {
  query: string;
  matches: boolean;
  onChange: () => void;
}

let width = DEFAULT_VIEWPORT_WIDTH;
const subscriptions = new Set<Subscription>();

/** Understands `(min-width: Npx)` and `(max-width: Npx)`, alone or joined with `and`. */
function evaluate(query: string): boolean {
  const conditions = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)];
  if (conditions.length === 0) return false; // e.g. prefers-reduced-motion
  return conditions.every(([, kind, value]) =>
    kind === 'min' ? width >= Number(value) : width <= Number(value),
  );
}

/** Replaces `window.matchMedia` with a version driven by `setViewportWidth`. */
export function installMatchMedia(): void {
  window.matchMedia = vi.fn((query: string) => ({
    get matches() {
      return evaluate(query);
    },
    media: query,
    onchange: null,
    addEventListener: (type: string, onChange: () => void) => {
      if (type === 'change') subscriptions.add({ query, matches: evaluate(query), onChange });
    },
    removeEventListener: (type: string, onChange: () => void) => {
      for (const subscription of subscriptions) {
        if (type === 'change' && subscription.onChange === onChange) {
          subscriptions.delete(subscription);
        }
      }
    },
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

/**
 * Pretends the window is `px` wide and tells listeners whose query result changed.
 * Wrap the call in `act()` when a component is mounted.
 */
export function setViewportWidth(px: number): void {
  width = px;
  for (const subscription of [...subscriptions]) {
    const matches = evaluate(subscription.query);
    if (matches === subscription.matches) continue;
    subscription.matches = matches;
    subscription.onChange();
  }
}
