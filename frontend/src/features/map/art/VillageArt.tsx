import type { ReactNode } from 'react';
import styles from './art.module.css';

export const VILLAGE_ART: Record<string, () => ReactNode> = {
  house: () => (
    <>
      <rect x="-18" y="-4" width="36" height="26" rx="2" className={styles.soft} />
      <path d="M-24 -2 L0 -24 L24 -2 Z" className={styles.ac} />
      <rect x="-5" y="8" width="10" height="14" rx="2" className={styles.fg} />
      <rect x="8" y="2" width="7" height="7" rx="1" className={styles.light} />
    </>
  ),
  fence: () => (
    <>
      <path d="M-26 -2 H26 M-26 10 H26" className={styles.line} />
      <rect x="-24" y="-12" width="7" height="30" rx="2" className={styles.soft} />
      <rect x="-8" y="-12" width="7" height="30" rx="2" className={styles.soft} />
      <rect x="8" y="-12" width="7" height="30" rx="2" className={styles.soft} />
      <rect x="22" y="-12" width="7" height="30" rx="2" className={styles.soft} />
    </>
  ),
  well: () => (
    <>
      <path d="M-14 -4 H14 V18 Q0 24 -14 18 Z" className={styles.soft} />
      <path d="M-18 -4 H18" className={styles.line} />
      <path d="M-14 -4 V-18 M14 -4 V-18" className={styles.line} />
      <path d="M-20 -18 L0 -28 L20 -18 Z" className={styles.ac} />
      <path d="M0 -18 V-6" className={styles.line} />
    </>
  ),
  tree: () => (
    <>
      <rect x="-3" y="12" width="6" height="12" rx="2" className={styles.soft} />
      <path d="M0 -26 L16 -4 H-16 Z" className={styles.ac} />
      <path d="M0 -14 L20 12 H-20 Z" className={styles.ac} />
    </>
  ),
};
