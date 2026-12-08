import { useLayoutEffect, useState, type RefObject } from 'react';
import { captionOffset } from './geometry/captionOffset';

/**
 * The sideways shift (in pixels) that keeps a node's caption inside the map. The caption is
 * measured before the browser paints, so it never jumps on first paint, and again whenever its
 * size changes (for example when the heading font finishes loading).
 */
export function useCaptionShift(
  ref: RefObject<HTMLElement | null>,
  px: number,
  mapWidth: number,
): number {
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    // offsetWidth ignores `translate`, so the shift itself never changes the measurement.
    const update = () => {
      const next = captionOffset(px, element.offsetWidth, mapWidth);
      setShift((previous) => (previous === next ? previous : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, px, mapWidth]);

  return shift;
}
