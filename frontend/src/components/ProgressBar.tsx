import type { CSSProperties } from 'react';
import styles from './ProgressBar.module.css';

interface ProgressBarProps {
  value: number;
  min?: number;
  max: number;
  /** Accessible name. */
  label: string;
  /** Spoken value, e.g. "50 XP to level 4". */
  valueText?: string;
  className?: string;
}

/** A thin progress bar. The caller supplies the translated name and value text. */
export function ProgressBar({
  value,
  min = 0,
  max,
  label,
  valueText,
  className,
}: ProgressBarProps) {
  const span = max - min;
  const fraction = span > 0 ? Math.min(Math.max((value - min) / span, 0), 1) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={valueText}
      className={[styles.track, className].filter(Boolean).join(' ')}
    >
      <div className={styles.fill} style={{ '--fraction': fraction } as CSSProperties} />
    </div>
  );
}
