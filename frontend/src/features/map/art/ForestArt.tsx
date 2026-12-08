import type { ReactNode } from 'react';
import styles from './art.module.css';

/** Forest decorations. Each is drawn inside a box of about 60 × 60 around (0, 0). */
export const FOREST_ART: Record<string, () => ReactNode> = {
  pine: () => (
    <>
      <rect x="-3.5" y="14" width="7" height="12" rx="2" className={styles.soft} />
      <path d="M0 -28 L13 -8 H-13 Z" className={styles.ac} />
      <path d="M0 -17 L17 6 H-17 Z" className={styles.ac} />
      <path d="M0 -5 L21 18 H-21 Z" className={styles.ac} />
      <path d="M0 -23 L-6 -13 H0 Z" className={styles.light} />
    </>
  ),
  mushroom: () => (
    <>
      <rect x="-6" y="0" width="12" height="20" rx="5" className={styles.soft} />
      <path d="M-20 3 Q-18 -18 0 -18 Q18 -18 20 3 Z" className={styles.ac} />
      <circle cx="-8" cy="-6" r="3.5" className={styles.light} />
      <circle cx="5" cy="-11" r="2.5" className={styles.light} />
      <circle cx="10" cy="-3" r="2.2" className={styles.light} />
    </>
  ),
  fern: () => (
    <>
      <path d="M0 20 Q-2 2 -20 -8 M0 20 Q0 -2 2 -20 M0 20 Q4 4 20 -6" className={styles.line} />
      <path
        d="M-9 3 L-17 6 M-9 3 L-8 -7 M0 0 L-9 -6 M0 0 L9 -8 M9 5 L9 -5 M9 5 L19 7"
        className={styles.line}
      />
    </>
  ),
  log: () => (
    <>
      <rect x="-22" y="2" width="40" height="18" rx="6" className={styles.ac} />
      <ellipse cx="18" cy="11" rx="6" ry="9" className={styles.soft} />
      <ellipse cx="18" cy="11" rx="2.5" ry="4" className={styles.light} />
      <path d="M-15 8 H2 M-8 14 H8" className={styles.line} />
    </>
  ),
};
