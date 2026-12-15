import type { BlockData } from '@/data/blocks';
import { InlineMarkdown } from '@/features/lesson/quiz/InlineMarkdown';
import { BLOCK_ICONS } from './blockIcons';
import styles from './blocks.module.css';

/** Events in order, on a line with a marker for each. */
export function Timeline({ items }: { items: BlockData['timeline'] }) {
  return (
    <ol className={styles.timeline}>
      {items.map((item, i) => {
        const Icon = item.icon ? BLOCK_ICONS[item.icon] : null;
        return (
          <li key={i} className={styles.event}>
            <span className={styles.marker} aria-hidden="true">
              {Icon && <Icon size={16} />}
            </span>
            <div className={styles.eventBody}>
              <p className={styles.when}>{String(item.when)}</p>
              <p className={styles.eventTitle}>
                <InlineMarkdown text={item.title} />
              </p>
              {item.text && (
                <p className={styles.eventText}>
                  <InlineMarkdown text={item.text} />
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
