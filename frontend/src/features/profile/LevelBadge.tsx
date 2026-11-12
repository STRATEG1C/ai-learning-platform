import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './LevelBadge.module.css';

/** A shield in the accent color with the level number on it. It shines once when it appears. */
export function LevelBadge({ level }: { level: number }) {
  const { t } = useTranslation();
  const clipId = useId();
  return (
    <svg
      className={styles.badge}
      viewBox="0 0 64 72"
      role="img"
      aria-label={t('profile.levelBadge', { level })}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={SHIELD} />
        </clipPath>
      </defs>
      <path className={styles.shield} d={SHIELD} />
      <path
        className={styles.inner}
        d={SHIELD}
        transform="translate(32 36) scale(0.78) translate(-32 -36)"
      />
      <g clipPath={`url(#${clipId})`}>
        <rect className={styles.shine} x="-30" y="-10" width="16" height="100" />
      </g>
      <text className={styles.level} x="32" y="43" textAnchor="middle" aria-hidden="true">
        {level}
      </text>
    </svg>
  );
}

const SHIELD = 'M32 3 L58 12 V36 C58 52 46 64 32 70 C18 64 6 52 6 36 V12 Z';
