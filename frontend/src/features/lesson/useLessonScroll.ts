import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * When the lesson changes: scroll to the heading named by the URL hash, or to the top.
 * A hash change inside the same lesson is left to the browser and to the table of contents.
 */
export function useLessonScroll(lessonKey: string): void {
  const { hash } = useLocation();
  const scrolledFor = useRef<string | null>(null);
  const stopWaiting = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (scrolledFor.current === lessonKey) return;
    scrolledFor.current = lessonKey;
    const id = decodeHash(hash);
    const target = id ? document.getElementById(id) : null;
    if (target) {
      target.scrollIntoView({ block: 'start' });
    } else if (id && typeof MutationObserver !== 'undefined') {
      // The lesson text loads as its own chunk: wait for the heading to appear (up to 5 s).
      window.scrollTo(0, 0);
      const observer = new MutationObserver(() => {
        const late = document.getElementById(id);
        if (!late) return;
        observer.disconnect();
        late.scrollIntoView({ block: 'start' });
      });
      observer.observe(document.body, { childList: true, subtree: true });
      const timer = window.setTimeout(() => observer.disconnect(), 5000);
      stopWaiting.current = () => {
        observer.disconnect();
        window.clearTimeout(timer);
      };
    } else {
      window.scrollTo(0, 0);
    }
  }, [lessonKey, hash]);

  // Stop waiting when the page unmounts or the lesson changes.
  useEffect(() => () => stopWaiting.current?.(), [lessonKey]);
}

function decodeHash(hash: string): string {
  const raw = hash.replace(/^#/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
