import { Suspense, useEffect, useState } from 'react';
import { SilentErrorBoundary } from '@/components/SilentErrorBoundary';
import { celebrate, originOf } from '@/lib/confetti';
import { useCourseProgress, useLocalChangeCount } from './hooks';

/**
 * Renders nothing. Fires a big burst from the center of the screen when a change made in this
 * tab completes the whole course. A reload, a reset or another tab's change never does.
 */
export function CourseCompleteCelebration() {
  return (
    <SilentErrorBoundary>
      <Suspense fallback={null}>
        <Watcher />
      </Suspense>
    </SilentErrorBoundary>
  );
}

const isDone = ({ completed, total }: { completed: number; total: number }) =>
  total > 0 && completed === total;

function Watcher() {
  const progress = useCourseProgress();
  const changes = useLocalChangeCount();
  const [seen, setSeen] = useState({ done: isDone(progress), changes });
  const [bursts, setBursts] = useState(0);

  const done = isDone(progress);
  if (seen.done !== done || seen.changes !== changes) {
    setSeen({ done, changes });
    // `changes` moves only for an action in this tab, so a reload, a reset or another tab is quiet.
    if (done && !seen.done && seen.changes !== changes) {
      setBursts((count) => count + 1);
    }
  }
  useEffect(() => {
    if (bursts > 0) celebrate({ origin: originOf(null), intensity: 'big' });
  }, [bursts]);

  return null;
}
