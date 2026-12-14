import type { ReactNode } from 'react';
import styles from './art.module.css';

/** Prairie decorations, the gopher's home. Each is drawn inside a box of about 60 × 60 around (0, 0). */
export const PRAIRIE_ART: Record<string, () => ReactNode> = {
  burrow: () => (
    <>
      <path d="M-24 16 Q0 -10 24 16 Z" className={styles.soft} />
      <ellipse cx="0" cy="12" rx="8" ry="5" className={styles.fg} />
      <circle cx="-14" cy="14" r="2" className={styles.ac} />
      <circle cx="15" cy="13" r="2.5" className={styles.ac} />
    </>
  ),
  cactus: () => (
    <>
      <rect x="-5" y="-24" width="10" height="46" rx="5" className={styles.ac} />
      <path d="M-5 4 H-13 V-10" className={styles.accLine} />
      <path d="M5 -2 H13 V-14" className={styles.accLine} />
      <rect x="-2" y="-18" width="2.5" height="8" rx="1" className={styles.light} />
    </>
  ),
  tallgrass: () => (
    <>
      <path
        d="M-16 22 Q-18 2 -10 -14 M-6 22 Q-6 0 0 -22 M4 22 Q6 2 14 -12 M12 22 Q16 10 22 2"
        className={styles.line}
      />
      <ellipse cx="0" cy="-22" rx="3" ry="7" className={styles.ac} />
      <ellipse cx="-10" cy="-14" rx="2.5" ry="6" className={styles.ac} />
    </>
  ),
  mesa: () => (
    <>
      <path d="M-28 20 L-18 -8 H18 L28 20 Z" className={styles.soft} />
      <path d="M-18 -8 H18 L15 -2 H-15 Z" className={styles.ac} />
      <path d="M-10 6 H-2 M4 12 H14" className={styles.line} />
    </>
  ),
};
