import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { LESSON_TOC_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ACTIVE_OFFSET_PX,
  activeHeadingId,
  lengthToPx,
  type HeadingPosition,
} from './activeHeading';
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

function sameItems(a: TocItem[], b: TocItem[]): boolean {
  return (
    a.length === b.length && a.every((item, i) => item.id === b[i]?.id && item.text === b[i]?.text)
  );
}

/**
 * "On this page". Built from the h2 and h3 that are really in the DOM, so it always matches their ids.
 * Wide screens (right column): an always-open list. Narrow screens: a collapsible block above the content.
 */
export function Toc({ contentRef, contentKey }: TocProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sidebar = useMediaQuery(LESSON_TOC_QUERY);
  const [open, setOpen] = useState(false);
  const wasSidebar = useRef(sidebar);

  useEffect(() => {
    // Going back to a narrow screen starts collapsed.
    if (wasSidebar.current !== sidebar) {
      wasSidebar.current = sidebar;
      setOpen(false);
    }
  }, [sidebar]);

  useEffect(() => {
    const container = contentRef.current;
    const found = readHeadings(container);
    setItems(found);
    setActiveId(found[0]?.id ?? null);
    if (!container || typeof MutationObserver === 'undefined') return;
    // The lesson text can arrive later (it loads as its own chunk), so read the headings again
    // when the content changes.
    const observer = new MutationObserver(() => {
      const latest = readHeadings(container);
      setItems((current) => (sameItems(current, latest) ? current : latest));
      setActiveId((current) =>
        current && latest.some((item) => item.id === current) ? current : (latest[0]?.id ?? null),
      );
    });
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [contentRef, contentKey]);

  const navRef = useRef<HTMLElement>(null);

  // The current heading is decided from the heading positions, not from observer entries: those
  // only describe what changed, so a fast scroll past several headings gave a wrong answer.
  useEffect(() => {
    if (items.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const sticky = navRef.current
        ? getComputedStyle(navRef.current).getPropertyValue('--lesson-sticky-top')
        : '';
      const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const threshold = lengthToPx(sticky, rootFont) + ACTIVE_OFFSET_PX;
      const positions: HeadingPosition[] = [];
      for (const item of items) {
        const element = document.getElementById(item.id);
        if (element) positions.push({ id: item.id, top: element.getBoundingClientRect().top });
      }
      const root = document.documentElement;
      const atBottom =
        window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2;
      const id = activeHeadingId(positions, threshold, atBottom);
      if (id) setActiveId(id);
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
    };
  }, [items]);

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
    <nav ref={navRef} className={styles.toc} aria-label={t('lesson.toc.title')}>
      <details
        className={styles.details}
        open={sidebar || open}
        onToggle={(event) => {
          if (!sidebar) setOpen(event.currentTarget.open);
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
