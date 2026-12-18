import type { BlockData } from '@/data/blocks';
import { InlineMarkdown } from '@/features/lesson/quiz/InlineMarkdown';
import { BLOCK_ICONS } from './blockIcons';
import styles from './blocks.module.css';

/** A row of cards, each with a big figure and what it means. */
export function Facts({ items }: { items: BlockData['facts'] }) {
  return (
    <ul className={styles.facts}>
      {items.map((item, i) => {
        const Icon = item.icon ? BLOCK_ICONS[item.icon] : null;
        return (
          <li key={i} className={styles.fact}>
            {Icon && <Icon size={22} aria-hidden="true" className={styles.factIcon} />}
            <span className={styles.factValue}>{String(item.value)}</span>
            <span className={styles.factLabel}>
              <InlineMarkdown text={item.label} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
