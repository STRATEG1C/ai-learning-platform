import { Star } from 'lucide-react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SilentErrorBoundary } from '@/components/SilentErrorBoundary';
import { ProgressBar } from '@/components/ProgressBar';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useContentLocale } from '@/data/hooks';
import { celebrate, originOf } from '@/lib/confetti';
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
  const [levelUps, setLevelUps] = useState(0);
  const chipRef = useRef<HTMLAnchorElement>(null);

  if (seen.xp !== xp || seen.changes !== changes) {
    setSeen({ xp, level, changes });
    if (seen.changes !== changes && seen.xp !== xp) {
      setFloat({ id: changes, delta: xp - seen.xp });
      if (level > seen.level) {
        setBounce(true);
        setLevelUps((count) => count + 1);
        setAnnouncement(t('xp.levelUp', { level }));
      }
    }
  }

  // A big burst from the chip on level up. `levelUps` only grows for changes made in this tab.
  useEffect(() => {
    if (levelUps > 0) celebrate({ origin: originOf(chipRef.current), intensity: 'big' });
  }, [levelUps]);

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
        ref={chipRef}
        to={`/${locale}/profile`}
        className={styles.chip}
        data-bounce={bounce}
        // Starts with the visible text ("55 XP Lv 1"), as WCAG 2.5.3 asks.
        aria-label={`${t('xp.amount', { xp })} ${t('xp.level', { level })}. ${toNext}.`}
      >
        <Star className={styles.star} size={18} aria-hidden="true" />
        <span className={styles.xp}>{t('xp.amount', { xp })}</span>{' '}
        <span className={styles.level}>{t('xp.level', { level })}</span>
        <ProgressBar
          className={styles.bar}
          value={xp}
          min={levelStartXp}
          max={nextLevelXp}
          label={t('xp.barLabel')}
          decorative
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
