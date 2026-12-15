import { memo } from 'react';
import Markdown from 'react-markdown';
import styles from './blocks.module.css';

const ALLOWED = ['p', 'ul', 'ol', 'li', 'code', 'strong', 'em'];

/** Short Markdown inside a block: paragraphs, lists, inline code, bold and italic. */
export const BlockMarkdown = memo(function BlockMarkdown({ text }: { text: string }) {
  return (
    <div className={styles.prose}>
      <Markdown skipHtml allowedElements={ALLOWED} unwrapDisallowed>
        {text}
      </Markdown>
    </div>
  );
});
