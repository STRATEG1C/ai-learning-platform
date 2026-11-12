import type { ReactNode } from 'react';
import styles from './art.module.css';

export const FORGE_ART: Record<string, () => ReactNode> = {
  mountain: () => (
    <>
      <path d="M-30 22 L-6 -22 L8 2 L16 -10 L32 22 Z" className={styles.soft} />
      <path d="M-6 -22 L-14 -8 L-8 -12 L-2 -6 Z" className={styles.light} />
      <path d="M16 -10 L11 -1 L16 -4 L20 0 Z" className={styles.light} />
    </>
  ),
  anvil: () => (
    <>
      <path
        d="M-26 -14 H20 Q28 -14 30 -6 Q20 -4 12 -2 V6 H18 V16 H-16 V6 H-8 V-2 Q-20 -2 -26 -14 Z"
        className={styles.fg}
      />
      <rect x="-22" y="-13" width="38" height="4" rx="2" className={styles.light} />
    </>
  ),
  smoke: () => (
    <>
      <circle cx="-6" cy="14" r="10" className={styles.soft} />
      <circle cx="8" cy="4" r="12" className={styles.soft} />
      <circle cx="-4" cy="-10" r="10" className={styles.soft} />
      <circle cx="6" cy="-22" r="7" className={styles.soft} />
    </>
  ),
  ember: () => (
    <>
      <path
        d="M0 -20 Q14 -2 8 10 Q4 18 0 18 Q-10 16 -8 6 Q-6 0 0 -4 Q-2 -12 0 -20 Z"
        className={styles.ac}
      />
      <path d="M0 2 Q6 8 3 14 Q0 16 -2 14 Q-5 10 0 2 Z" className={styles.light} />
    </>
  ),
};
