import { Castle, Check, Lock, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { memo, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { useContentLocale } from '@/data/hooks';
import type { Biome, LessonMeta } from '@/domain/types';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { useLessonLock, useLessonProgress } from '@/features/progress/hooks';
import { useLessonLabel } from '@/features/progress/lessonLabel';
import styles from './MapNode.module.css';
import { NodeMarker } from './NodeMarker';
import { useCaptionShift } from './useCaptionShift';

export const TOOLTIP_ID = 'map-tooltip';
export const CARD_ID = 'map-card';

interface MapNodeProps {
  lesson: LessonMeta;
  biome: Biome;
  /** Pixels from the top-left corner of the lesson's region. */
  px: number;
  py: number;
  /** Pixel width of the whole map, so the caption can stay inside it. */
  mapWidth: number;
  isCurrent: boolean;
  /** Touch devices get a button that opens a card; devices with a mouse get a link. */
  touch: boolean;
  /** Touch: this node's card is open. */
  expanded: boolean;
  /** Mouse: this node's tooltip is showing. */
  described: boolean;
  onHover(id: string, over: boolean): void;
  onFocus(id: string, focused: boolean): void;
  onToggle(id: string): void;
}

/**
 * One lesson on the map: a round, chunky button with its status, and a caption with the title. A
 * locked lesson shows a lock and is not a link.
 */
export const MapNode = memo(function MapNode({
  lesson,
  biome,
  px,
  py,
  mapWidth,
  isCurrent,
  touch,
  expanded,
  described,
  onHover,
  onFocus,
  onToggle,
}: MapNodeProps) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const progress = useLessonProgress(lesson.id);
  const locked = useLessonLock(lesson.id) !== null;
  const label = useLessonLabel(lesson, progress);
  const isBoss = lesson.type === 'boss';
  const { status } = progress;
  const fraction = progress.quiz ? progress.quiz.correct / progress.quiz.total : 0;
  const captionRef = useRef<HTMLSpanElement>(null);
  const captionShift = useCaptionShift(captionRef, px, mapWidth);

  const face = (
    <>
      {status === 'in-progress' && (
        <span
          className={styles.ring}
          style={{ '--fraction': fraction } as CSSProperties}
          aria-hidden="true"
        />
      )}
      {isCurrent && <span className={styles.halo} aria-hidden="true" />}
      <span className={styles.face} aria-hidden="true">
        {locked ? (
          <Lock size={22} />
        ) : isBoss ? (
          <Castle size={30} />
        ) : status === 'completed' ? (
          <Check size={26} strokeWidth={3.5} />
        ) : (
          // Two digits, as in the ID ("1.02" shows "02"), so the visible number is part of the accessible name (WCAG 2.5.3).
          String(lesson.order).padStart(2, '0')
        )}
      </span>
      {status === 'completed' && (
        <span className={styles.star} aria-hidden="true">
          <Star size={14} fill="currentColor" />
        </span>
      )}
    </>
  );

  const shared = {
    className: styles.node,
    'data-lesson-id': lesson.id,
    'data-status': status,
    'data-current': isCurrent,
    'aria-label': label,
    'aria-current': isCurrent ? ('step' as const) : undefined,
    onFocus: () => onFocus(lesson.id, true),
    onBlur: () => onFocus(lesson.id, false),
  };

  return (
    <li
      className={styles.item}
      style={{ ...biomeStyle(biome), insetInlineStart: px, insetBlockStart: py }}
      data-boss={isBoss}
    >
      {isCurrent && <NodeMarker />}
      {locked ? (
        <span
          className={styles.node}
          data-lesson-id={lesson.id}
          data-status={status}
          data-locked=""
          role="img"
          aria-label={`${label}, ${t('status.locked')}`}
        >
          {face}
        </span>
      ) : touch ? (
        <button
          type="button"
          {...shared}
          aria-expanded={expanded}
          aria-controls={expanded ? CARD_ID : undefined}
          onClick={() => onToggle(lesson.id)}
        >
          {face}
        </button>
      ) : (
        <Link
          to={`/${locale}/${lesson.courseId}/${lesson.slug}`}
          {...shared}
          aria-describedby={described ? TOOLTIP_ID : undefined}
          onMouseEnter={() => onHover(lesson.id, true)}
          onMouseLeave={() => onHover(lesson.id, false)}
        >
          {face}
        </Link>
      )}
      {/* Hidden: the accessible name already starts with the same title (WCAG 2.5.3). */}
      <span
        ref={captionRef}
        className={styles.caption}
        style={{ '--caption-shift': `${captionShift}px` } as CSSProperties}
        aria-hidden="true"
      >
        {lesson.title}
      </span>
    </li>
  );
});
