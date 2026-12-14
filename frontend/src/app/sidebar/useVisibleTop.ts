import { useEffect, type RefObject } from 'react';

/**
 * Keeps `--sidebar-top` on the element at the distance from the top of the screen to its
 * container while the container starts below it (the header, which scrolls away, is still on
 * screen). The sticky panel subtracts it from its height, so its bottom stays on screen.
 */
export function useVisibleTop(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    const container = element?.parentElement;
    if (!element || !container) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = Math.max(0, container.getBoundingClientRect().top);
      element.style.setProperty('--sidebar-top', `${top}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
