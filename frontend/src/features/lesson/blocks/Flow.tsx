import { ArrowRight } from 'lucide-react';
import type { BlockData } from '@/data/blocks';
import { InlineMarkdown } from '@/features/lesson/quiz/InlineMarkdown';
import { BLOCK_ICONS } from './blockIcons';
import styles from './blocks.module.css';

/** Steps joined by arrows: side by side on wide screens, one under another on narrow ones. */
export function Flow({ steps }: { steps: BlockData['flow'] }) {
  return (
    <ol className={styles.flow}>
      {steps.map((step, i) => {
        const Icon = BLOCK_ICONS[step.icon];
        return (
          <li key={i} className={styles.step}>
            {i > 0 && <ArrowRight size={20} aria-hidden="true" className={styles.arrow} />}
            <div className={styles.stepCard}>
              <span className={styles.stepIcon} aria-hidden="true">
                <Icon size={24} />
              </span>
              <p className={styles.stepTitle}>
                <InlineMarkdown text={step.title} />
              </p>
              {step.text && (
                <p className={styles.stepText}>
                  <InlineMarkdown text={step.text} />
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
