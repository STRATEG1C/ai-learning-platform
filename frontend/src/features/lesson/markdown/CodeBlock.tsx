import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { languageLabel } from './codeLanguages';
import styles from './CodeBlock.module.css';

type CopyStatus = 'idle' | 'copied' | 'failed';
const RESET_MS = 2000;

interface CodeBlockProps {
  /** The code text to copy (without the filename line). */
  text: string;
  filename?: string;
  language?: string;
  /** Classes from the highlighter, e.g. `hljs language-python`. */
  codeClassName?: string;
  children: ReactNode;
}

export function CodeBlock({ text, filename, language, codeClassName, children }: CodeBlockProps) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<CopyStatus>('idle');
  const [overflows, setOverflows] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const scroller = useRef<HTMLPreElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const measure = () => setOverflows(element.scrollWidth > element.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  async function copy() {
    let next: CopyStatus = 'copied';
    try {
      if (!navigator.clipboard) throw new Error('Clipboard is not available');
      await navigator.clipboard.writeText(text);
    } catch {
      next = 'failed';
    }
    setStatus(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('idle'), RESET_MS);
  }

  const label = filename ?? (language ? languageLabel(language) : '');
  const buttonText =
    status === 'copied'
      ? t('lesson.code.copied')
      : status === 'failed'
        ? t('lesson.code.copyFailed')
        : t('lesson.code.copy');

  return (
    <figure className={styles.block}>
      <figcaption className={styles.bar}>
        <span className={filename ? styles.filename : styles.language}>{label}</span>
        <button
          type="button"
          className={styles.copy}
          data-status={status}
          onClick={() => void copy()}
        >
          {status === 'copied' ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Copy size={16} aria-hidden="true" />
          )}
          <span>{buttonText}</span>
        </button>
        <VisuallyHidden role="status" aria-live="polite">
          {status === 'idle' ? '' : buttonText}
        </VisuallyHidden>
      </figcaption>
      {/* A scrollable area must be reachable by keyboard so it can be scrolled with the arrow keys. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre ref={scroller} className={styles.pre} tabIndex={overflows ? 0 : undefined}>
        <code className={codeClassName}>{children}</code>
      </pre>
    </figure>
  );
}
