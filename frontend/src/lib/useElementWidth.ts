import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * The width in whole pixels of an element, kept up to date with a ResizeObserver.
 * It is `null` until the first measurement, so callers can render a placeholder meanwhile.
 */
export function useElementWidth(ref: RefObject<HTMLElement | null>): number | null {
  const [width, setWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Round down: a map that is a fraction of a pixel too wide would overflow its container.
    const update = (value: number) => {
      const next = Math.floor(value);
      if (next > 0) setWidth((previous) => (previous === next ? previous : next));
    };
    update(element.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) update(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}
