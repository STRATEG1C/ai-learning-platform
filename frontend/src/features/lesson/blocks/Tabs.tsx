import { useId, useRef, useState, type KeyboardEvent } from 'react';
import type { BlockData } from '@/data/blocks';
import { BlockMarkdown } from './BlockMarkdown';
import styles from './blocks.module.css';

/** Tabs that show one panel at a time. Arrow keys, Home and End move between the tabs. */
export function Tabs({ data }: { data: BlockData['tabs'] }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const count = data.tabs.length;

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const target = {
      ArrowRight: (active + 1) % count,
      ArrowLeft: (active - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setActive(target);
    tabs.current[target]?.focus();
  }

  return (
    <div className={styles.tabs}>
      <div role="tablist" aria-label={data.label} className={styles.tabList}>
        {data.tabs.map((tab, i) => (
          <button
            key={i}
            ref={(element) => {
              tabs.current[i] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            className={styles.tab}
            onClick={() => setActive(i)}
            onKeyDown={handleKeyDown}
          >
            {tab.title}
          </button>
        ))}
      </div>
      {data.tabs.map((tab, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== active}
          // The panel holds only text, so it takes the focus itself (APG tabs pattern).
          tabIndex={0}
          className={styles.tabPanel}
        >
          <BlockMarkdown text={tab.body} />
        </div>
      ))}
    </div>
  );
}
