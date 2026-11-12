import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { prefersReducedMotion } from './motion';
import styles from './Toc.module.css';

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

interface TocProps {
  /** The element that holds the rendered lesson. */
  contentRef: RefObject<HTMLElement | null>;
  /** Changes when the content changes, so the list is read again. */
  contentKey: string;
}

const DESKTOP_QUERY = '(min-width: 1024px)';

function headingText(heading: Element): string {
  return (heading.querySelector('[data-heading-text]') ?? heading).textContent ?? '';
}

function readHeadings(container: HTMLElement | null): TocItem[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll('h2[id], h3[id]')).map((heading) => ({
    id: heading.id,
    text: headingText(heading).trim(),
    level: heading.tagName === 'H3' ? 3 : 2,
  }));
}

/**
 * "On this page". Built from the h2 and h3 that are really in the DOM, so it always matches their ids.
 * Desktop: an always-open sticky list. Narrow screens: a collapsible block above the content.
 */
export function Toc({ contentRef, contentKey }: TocProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [desktop, setDesktop] = useState(
    () => typeof window.matchMedia === 'function' && window.matchMedia(DESKTOP_QUERY).matches,
  );
  const [open, setOpen] = useState(false);
  const wasDesktop = useRef(desktop);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const update = () => setDesktop(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    // Going back to a narrow screen starts collapsed.
    if (wasDesktop.current !== desktop) {
      wasDesktop.current = desktop;
      setOpen(false);
    }
  }, [desktop]);

  useEffect(() => {
    const found = readHeadings(contentRef.current);
    setItems(found);
    setActiveId(found[0]?.id ?? null);
  }, [contentRef, contentKey]);

  useEffect(() => {
    const container = contentRef.current;
    if (!container || items.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // The first heading in the top part of the screen is the current one.
        const current = items.find((item) => visible.has(item.id));
        if (current) setActiveId(current.id);
      },
      { rootMargin: '0px 0px -70% 0px' },
    );
    for (const item of items) {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [contentRef, items]);

  if (items.length === 0) return null;

  function jump(event: MouseEvent<HTMLAnchorElement>, id: string) {
    event.preventDefault();
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    setActiveId(id);
    void navigate({ hash: `#${id}` }, { replace: true, preventScrollReset: true });
  }

  return (
    <nav className={styles.toc} aria-label={t('lesson.toc.title')}>
      <details
        className={styles.details}
        open={desktop || open}
        onToggle={(event) => {
          if (!desktop) setOpen(event.currentTarget.open);
        }}
      >
        <summary className={styles.summary}>{t('lesson.toc.title')}</summary>
        <p className={styles.heading} aria-hidden="true">
          {t('lesson.toc.title')}
        </p>
        <ol className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={styles.item} data-level={item.level}>
              <a
                className={styles.link}
                href={`#${item.id}`}
                aria-current={item.id === activeId ? 'location' : undefined}
                onClick={(event) => jump(event, item.id)}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ol>
      </details>
    </nav>
  );
}
