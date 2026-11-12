import type { ComponentPropsWithoutRef } from 'react';
import styles from './VisuallyHidden.module.css';

export function VisuallyHidden({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return <span className={[styles.hidden, className].filter(Boolean).join(' ')} {...props} />;
}
