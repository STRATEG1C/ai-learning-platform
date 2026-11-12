import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { LessonMeta } from '@/domain/types';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import type { Biome } from '@/domain/types';
import { LessonCard } from './LessonCard';
import { CARD_ID, TOOLTIP_ID } from './MapNode';
import styles from './MapPopover.module.css';
import { placeTooltip, type TooltipSide } from './geometry/placeTooltip';

/** The "You are here" pin and its label stand this far above the current node. */
const MARKER_HEIGHT = 56;

interface MapPopoverProps {
  lesson: LessonMeta;
  biome: Biome;
  isCurrent: boolean;
  /** The map's positioned container: the popover is placed inside it. */
  stageRef: RefObject<HTMLElement | null>;
  /** Touch: a lesson card with a link. Mouse: a tooltip. */
  touch: boolean;
  /** Changes when the map is laid out again (the width). */
  layoutKey: number;
}

/** A tooltip (mouse) or lesson card (touch) next to a node, kept inside the map. */
export function MapPopover({
  lesson,
  biome,
  isCurrent,
  stageRef,
  touch,
  layoutKey,
}: MapPopoverProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; side: TooltipSide } | null>(null);

  // Measure before the browser paints, so the popover never shows at a wrong place.
  useLayoutEffect(() => {
    const popover = ref.current;
    const stage = stageRef.current;
    if (!popover || !stage) return;
    const node = stage.querySelector(`[data-lesson-id="${lesson.id}"]`);
    if (!node) return;
    const nodeBox = node.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const extra = isCurrent ? MARKER_HEIGHT : 0;
    const result = placeTooltip(
      {
        left: nodeBox.left,
        top: nodeBox.top - extra,
        width: nodeBox.width,
        height: nodeBox.height + extra,
      },
      { width: popover.offsetWidth, height: popover.offsetHeight },
      stageBox,
      { width: window.innerWidth, height: window.innerHeight },
    );
    setPlace({
      left: result.left - stageBox.left,
      top: result.top - stageBox.top,
      side: result.side,
    });
  }, [stageRef, lesson.id, isCurrent, layoutKey]);

  // A touch card takes focus once it is shown: its link is the next thing to do.
  useEffect(() => {
    if (touch && place) linkRef.current?.focus({ preventScroll: true });
  }, [touch, place, lesson.id]);

  const style = {
    ...biomeStyle(biome),
    insetInlineStart: place?.left ?? 0,
    insetBlockStart: place?.top ?? 0,
    visibility: place ? 'visible' : 'hidden',
  } as const;

  return touch ? (
    <div
      ref={ref}
      id={CARD_ID}
      role="group"
      aria-label={t('lessonLabel.lesson', { id: lesson.id, title: lesson.title })}
      className={styles.popover}
      style={style}
      data-side={place?.side}
      data-map-card=""
    >
      <LessonCard ref={linkRef} lesson={lesson} withLink />
    </div>
  ) : (
    <div
      ref={ref}
      id={TOOLTIP_ID}
      role="tooltip"
      className={styles.popover}
      style={style}
      data-side={place?.side}
    >
      <LessonCard lesson={lesson} />
    </div>
  );
}
