import type { ReactNode } from 'react';
import styles from './art.module.css';

export const CASTLE_ART: Record<string, () => ReactNode> = {
  tower: () => (
    <>
      <path
        d="M-14 -16 V-24 H-8 V-18 H-3 V-24 H3 V-18 H8 V-24 H14 V-16 Z"
        className={styles.soft}
      />
      <rect x="-14" y="-16" width="28" height="40" className={styles.soft} />
      <path d="M-5 24 V8 Q0 2 5 8 V24 Z" className={styles.fg} />
      <rect x="-2" y="-8" width="4" height="9" rx="2" className={styles.fg} />
    </>
  ),
  banner: () => (
    <>
      <path d="M-10 26 V-26" className={styles.line} />
      <path d="M-8 -24 H20 L14 -14 L20 -4 H-8 Z" className={styles.ac} />
      <circle cx="-10" cy="-27" r="3" className={styles.fg} />
    </>
  ),
  wall: () => (
    <>
      <path
        d="M-28 -8 V-16 H-20 V-10 H-12 V-16 H-4 V-10 H4 V-16 H12 V-10 H20 V-16 H28 V-8 Z"
        className={styles.soft}
      />
      <rect x="-28" y="-8" width="56" height="30" className={styles.soft} />
      <path d="M-28 4 H28 M-14 -8 V4 M8 4 V22 M-4 -8 V4" className={styles.line} />
    </>
  ),
};
