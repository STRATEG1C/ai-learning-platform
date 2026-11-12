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
  /** Hidden from assistive technology, for a bar inside something that already says the value. */
  decorative?: boolean;
}

/** A thin progress bar. The caller supplies the translated name and value text. */
export function ProgressBar({
  value,
  min = 0,
  max,
  label,
  valueText,
  className,
  decorative = false,
}: ProgressBarProps) {
  const span = max - min;
  const fraction = span > 0 ? Math.min(Math.max((value - min) / span, 0), 1) : 0;
  const classes = [styles.track, className].filter(Boolean).join(' ');
  const fill = <div className={styles.fill} style={{ '--fraction': fraction } as CSSProperties} />;
  if (decorative) {
    return (
      <div aria-hidden="true" className={classes}>
        {fill}
      </div>
    );
  }
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={valueText}
      className={classes}
    >
      {fill}
    </div>
  );
}
