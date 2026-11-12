import { Star } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SilentErrorBoundary } from '@/components/SilentErrorBoundary';
import { ProgressBar } from '@/components/ProgressBar';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useContentLocale } from '@/data/hooks';
import { useLocalChangeCount, useXp } from './hooks';
import styles from './XpChip.module.css';

const EFFECT_MS = 1800;

/** The chip needs the course (for XP), so it waits for it without blocking the header. */
export function XpChip() {
  return (
    <SilentErrorBoundary>
      <Suspense fallback={null}>
        <XpChipContent />
      </Suspense>
    </SilentErrorBoundary>
  );
}

interface Float {
  /** Changes with every new float, so the animation restarts. */
  id: number;
  delta: number;
}

function XpChipContent() {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { xp, level, levelStartXp, nextLevelXp } = useXp();
  const changes = useLocalChangeCount();

  // What the chip showed last time. Only a change made in this tab animates: not the first
  // load, a reset, or another tab's change (those don't bump `changes`).
  const [seen, setSeen] = useState({ xp, level, changes });
  const [float, setFloat] = useState<Float | null>(null);
  const [bounce, setBounce] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  if (seen.xp !== xp || seen.changes !== changes) {
    setSeen({ xp, level, changes });
    if (seen.changes !== changes && seen.xp !== xp) {
      setFloat({ id: changes, delta: xp - seen.xp });
      if (level > seen.level) {
        setBounce(true);
        setAnnouncement(t('xp.levelUp', { level }));
      }
    }
  }

  useEffect(() => {
    if (!float) return;
    const timer = setTimeout(() => setFloat(null), EFFECT_MS);
    return () => clearTimeout(timer);
  }, [float]);

  useEffect(() => {
    if (!bounce) return;
    const timer = setTimeout(() => setBounce(false), EFFECT_MS);
    return () => clearTimeout(timer);
  }, [bounce]);

  const remaining = nextLevelXp - xp;
  const toNext = t('xp.toNextLevel', { xp: remaining, level: level + 1 });

  return (
    <span className={styles.wrapper}>
      <Link
        to={`/${locale}/profile`}
        className={styles.chip}
        data-bounce={bounce}
        aria-label={t('xp.chipLabel', { level, xp, remaining, next: level + 1 })}
      >
        <Star className={styles.star} size={18} aria-hidden="true" />
        <span className={styles.xp}>{t('xp.amount', { xp })}</span>
        <span className={styles.level}>{t('xp.level', { level })}</span>
        <ProgressBar
          className={styles.bar}
          value={xp}
          min={levelStartXp}
          max={nextLevelXp}
          label={t('xp.barLabel')}
          valueText={toNext}
        />
      </Link>
      {float && (
        <span
          key={float.id}
          className={styles.float}
          data-direction={float.delta > 0 ? 'up' : 'down'}
          aria-hidden="true"
        >
          {t(float.delta > 0 ? 'xp.floatUp' : 'xp.floatDown', { xp: Math.abs(float.delta) })}
        </span>
      )}
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
    </span>
  );
}
