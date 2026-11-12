import type { ReactNode } from 'react';
import styles from './art.module.css';

export const MINES_ART: Record<string, () => ReactNode> = {
  crystal: () => (
    <>
      <path d="M0 -26 L11 -4 L0 22 L-11 -4 Z" className={styles.ac} />
      <path d="M-13 6 L-8 -8 L-2 22 L-14 22 Z" className={styles.soft} />
      <path d="M13 8 L9 -4 L4 22 L16 22 Z" className={styles.soft} />
      <path d="M0 -26 L-4 -6 L0 4 Z" className={styles.light} />
    </>
  ),
  rock: () => (
    <>
      <path d="M-24 18 L-18 -4 L-6 -14 L8 -12 L20 -2 L26 18 Z" className={styles.soft} />
      <path d="M-6 -14 L8 -12 L2 0 L-10 -2 Z" className={styles.light} />
      <path d="M-26 20 H28" className={styles.line} />
    </>
  ),
  cart: () => (
    <>
      <path d="M-24 -4 H24 L18 14 H-18 Z" className={styles.soft} />
      <path d="M-24 -4 H24" className={styles.line} />
      <circle cx="-10" cy="-8" r="6" className={styles.ac} />
      <circle cx="4" cy="-10" r="7" className={styles.ac} />
      <circle cx="-11" cy="20" r="5" className={styles.fg} />
      <circle cx="11" cy="20" r="5" className={styles.fg} />
    </>
  ),
  lantern: () => (
    <>
      <path d="M0 -26 V-16 M-6 -16 H6" className={styles.line} />
      <rect x="-9" y="-14" width="18" height="26" rx="5" className={styles.soft} />
      <rect x="-5" y="-9" width="10" height="16" rx="3" className={styles.ac} />
      <path d="M-9 16 H9 M0 12 V26" className={styles.line} />
    </>
  ),
};
