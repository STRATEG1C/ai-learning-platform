import { ProgressBar } from './ProgressBar';
import styles from './ProgressLine.module.css';

interface ProgressLineProps {
  /** "12 / 80 lessons · 15%": shown before the bar and read out as its value. */
  text: string;
  value: number;
  max: number;
  /** The bar's accessible name. */
  label: string;
}

/** One full-width row: the count, then the bar filling the rest. */
export function ProgressLine({ text, value, max, label }: ProgressLineProps) {
  return (
    <div className={styles.line}>
      <p className={styles.text}>{text}</p>
      <ProgressBar value={value} max={max} label={label} valueText={text} />
    </div>
  );
}
