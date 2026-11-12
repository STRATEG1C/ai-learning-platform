import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * When the lesson changes: scroll to the heading named by the URL hash, or to the top.
 * A hash change inside the same lesson is left to the browser and to the table of contents.
 */
export function useLessonScroll(lessonKey: string): void {
  const { hash } = useLocation();
  const scrolledFor = useRef<string | null>(null);

  useEffect(() => {
    if (scrolledFor.current === lessonKey) return;
    scrolledFor.current = lessonKey;
    const id = decodeHash(hash);
    const target = id ? document.getElementById(id) : null;
    if (target) target.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }, [lessonKey, hash]);
}

function decodeHash(hash: string): string {
  const raw = hash.replace(/^#/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
