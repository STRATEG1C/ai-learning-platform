import styles from './MarkdownSkeleton.module.css';

const LINES = ['full', 'full', 'long', 'full', 'short', 'full', 'full', 'long', 'medium'] as const;

/** Gray lines where the lesson text will be. It has the height of a short lesson, so nothing jumps. */
export function MarkdownSkeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      {LINES.map((width, index) => (
        <span key={index} className={styles.line} data-width={width} />
      ))}
    </div>
  );
}
