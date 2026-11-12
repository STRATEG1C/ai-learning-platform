import type { ReactNode } from 'react';
import styles from './art.module.css';

/** Meadow decorations. Each is drawn inside a box of about 60 × 60 around (0, 0). */
export const MEADOW_ART: Record<string, () => ReactNode> = {
  tree: () => (
    <>
      <rect x="-3.5" y="6" width="7" height="18" rx="2.5" className={styles.soft} />
      <circle cx="0" cy="-8" r="17" className={styles.ac} />
      <circle cx="-12" cy="3" r="11" className={styles.ac} />
      <circle cx="12" cy="3" r="11" className={styles.ac} />
      <circle cx="-5" cy="-12" r="5" className={styles.light} />
    </>
  ),
  bush: () => (
    <>
      <circle cx="-11" cy="10" r="11" className={styles.ac} />
      <circle cx="10" cy="10" r="12" className={styles.ac} />
      <circle cx="0" cy="3" r="13" className={styles.ac} />
      <circle cx="-3" cy="-1" r="3.5" className={styles.light} />
    </>
  ),
  flowers: () => (
    <>
      <path d="M-14 22 V4 M0 22 V-6 M14 22 V8" className={styles.line} />
      <circle cx="-14" cy="0" r="6" className={styles.ac} />
      <circle cx="0" cy="-10" r="7" className={styles.ac} />
      <circle cx="14" cy="4" r="6" className={styles.ac} />
      <circle cx="-14" cy="0" r="2.2" className={styles.light} />
      <circle cx="0" cy="-10" r="2.5" className={styles.light} />
      <circle cx="14" cy="4" r="2.2" className={styles.light} />
    </>
  ),
  grass: () => (
    <>
      <path
        d="M-14 16 Q-14 2 -20 -6 M-6 16 Q-6 -2 -6 -14 M4 16 Q4 2 10 -8 M13 16 Q13 6 20 2"
        className={styles.line}
      />
    </>
  ),
};
