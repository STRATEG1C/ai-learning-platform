import { useEffect, useState, type RefObject } from 'react';

export interface CurrentNodeVisibility {
  /** True while the current node is completely off screen. */
  offscreen: boolean;
  /** Which way to scroll to reach it. */
  direction: 'up' | 'down';
}

const HIDDEN: CurrentNodeVisibility = { offscreen: false, direction: 'down' };

/** Watches the current node (the one with `data-current="true"`) and says if it is off screen. */
export function useCurrentNodeVisibility(
  root: RefObject<HTMLElement | null>,
  currentId: string | null,
  ready: boolean,
): CurrentNodeVisibility {
  // The last report belongs to one lesson. A report about an earlier current lesson is ignored.
  const [report, setReport] = useState<(CurrentNodeVisibility & { id: string }) | null>(null);

  useEffect(() => {
    const node = root.current?.querySelector('[data-lesson-id][data-current="true"]');
    if (!ready || !currentId || !node) return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      setReport(
        entry.isIntersecting
          ? { id: currentId, ...HIDDEN }
          : {
              id: currentId,
              offscreen: true,
              direction: entry.boundingClientRect.top < 0 ? 'up' : 'down',
            },
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [root, currentId, ready]);

  return ready && currentId && report?.id === currentId ? report : HIDDEN;
}
