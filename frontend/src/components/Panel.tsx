import type { ComponentPropsWithoutRef } from 'react';
import styles from './Panel.module.css';

export function Panel({ className, ...props }: ComponentPropsWithoutRef<'section'>) {
  return <section className={[styles.panel, className].filter(Boolean).join(' ')} {...props} />;
}
