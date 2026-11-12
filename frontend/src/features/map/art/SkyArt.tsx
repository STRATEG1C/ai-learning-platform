import type { ReactNode } from 'react';
import styles from './art.module.css';

export const SKY_ART: Record<string, () => ReactNode> = {
  cloud: () => (
    <>
      <circle cx="-14" cy="6" r="11" className={styles.light} />
      <circle cx="2" cy="-4" r="15" className={styles.light} />
      <circle cx="18" cy="6" r="11" className={styles.light} />
      <rect x="-24" y="6" width="52" height="11" rx="5.5" className={styles.light} />
      <path d="M-24 17 H28" className={styles.line} />
    </>
  ),
  island: () => (
    <>
      <path
        d="M-26 0 H26 Q22 14 10 20 Q4 28 0 30 Q-4 28 -10 20 Q-22 14 -26 0 Z"
        className={styles.soft}
      />
      <path d="M-26 0 Q0 -10 26 0 Z" className={styles.ac} />
      <circle cx="-8" cy="-10" r="8" className={styles.ac} />
      <rect x="-9.5" y="-4" width="3" height="5" className={styles.fg} />
    </>
  ),
  star: () => (
    <>
      <path d="M0 -22 Q3 -3 22 0 Q3 3 0 22 Q-3 3 -22 0 Q-3 -3 0 -22 Z" className={styles.ac} />
      <circle cx="0" cy="0" r="3" className={styles.light} />
    </>
  ),
};
