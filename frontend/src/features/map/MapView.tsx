import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useCourse } from '@/data/hooks';
import { prefersReducedMotion } from '@/features/lesson/motion';
import { useCurrentLesson, useLessonStatuses } from '@/features/progress/hooks';
import { useElementWidth } from '@/lib/useElementWidth';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { ArtLayer, type ArtSegment } from './art/ArtLayer';
import styles from './MapView.module.css';
import { MapNode } from './MapNode';
import { MapPopover } from './MapPopover';
import { SectionBanner } from './SectionBanner';
import { useCurrentNodeVisibility } from './useCurrentNodeVisibility';
import { useMapModel } from './useMapModel';
import { useNodePopover } from './useNodePopover';
import { YouAreHereButton } from './YouAreHereButton';

const nodeSelector = (id: string) => `[data-lesson-id="${id}"]`;

/** The world map: biome regions with a winding route, section banners and lesson nodes. */
export function MapView() {
  const { t } = useTranslation();
  const { sections, lessons } = useCourse();
  const statuses = useLessonStatuses();
  const current = useCurrentLesson();
  const currentId = current?.id ?? null;
  const touch = !useMediaQuery('(hover: hover)');

  const stageRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(stageRef);
  const model = useMapModel(sections, lessons, width);
  const ready = model !== null;

  // Route parts: a solid line between two completed lessons, the one into the current lesson moves.
  const segments = useMemo<ArtSegment[]>(() => {
    if (!model) return [];
    return model.segments.map((d, i) => {
      const from = model.route[i];
      const to = model.route[i + 1];
      return {
        d,
        done:
          from !== undefined &&
          to !== undefined &&
          statuses.get(from.lesson.id) === 'completed' &&
          statuses.get(to.lesson.id) === 'completed',
        toCurrent: to !== undefined && to.lesson.id === currentId,
      };
    });
  }, [model, statuses, currentId]);

  const focusNode = useCallback((id: string) => {
    stageRef.current?.querySelector<HTMLElement>(nodeSelector(id))?.focus({ preventScroll: true });
  }, []);
  const isInside = useCallback((target: EventTarget | null) => {
    return (
      target instanceof Element &&
      stageRef.current !== null &&
      target.closest('[data-map-card], [data-lesson-id]') !== null &&
      stageRef.current.contains(target)
    );
  }, []);
  const popover = useNodePopover(touch, focusNode, isInside);

  // Bring the current node into view once, when the map first appears. Focus stays where it is.
  const scrolled = useRef(false);
  useEffect(() => {
    if (!ready || scrolled.current) return;
    scrolled.current = true;
    const node = currentId
      ? stageRef.current?.querySelector<HTMLElement>(nodeSelector(currentId))
      : null;
    if (!node) return;
    const { top, bottom } = node.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    node.scrollIntoView({
      block: 'center',
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    });
  }, [ready, currentId]);

  const visibility = useCurrentNodeVisibility(stageRef, currentId, ready);
  function backToCurrent() {
    if (!currentId) return;
    const node = stageRef.current?.querySelector<HTMLElement>(nodeSelector(currentId));
    if (!node) return;
    node.scrollIntoView({
      block: 'center',
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    });
    node.focus({ preventScroll: true });
  }

  const totalUnits = sections.reduce((sum, section) => sum + section.mapHeight, 0);
  const active = popover.activeId
    ? lessons.find((lesson) => lesson.id === popover.activeId)
    : undefined;
  const activeBiome = active
    ? sections.find((section) => section.id === active.sectionId)?.biome
    : undefined;

  return (
    <section aria-labelledby="map-title" className={styles.map}>
      <h2 id="map-title" className={styles.title}>
        <VisuallyHidden>{t('map.title')}</VisuallyHidden>
      </h2>
      <div
        ref={stageRef}
        className={styles.stage}
        style={model ? { blockSize: model.height } : undefined}
      >
        {model === null || width === null ? (
          <div
            className={styles.skeleton}
            style={{ '--total-units': totalUnits } as CSSProperties}
            aria-hidden="true"
          />
        ) : (
          <>
            <ArtLayer width={width} height={model.height} regions={model.art} segments={segments} />
            <ol className={styles.sections}>
              {model.regions.map((region) => (
                <li
                  key={region.section.id}
                  className={styles.section}
                  style={{ insetBlockStart: region.top, blockSize: region.height }}
                >
                  <SectionBanner section={region.section} />
                  <ol className={styles.nodes}>
                    {region.nodes.map(({ lesson, px, py }) => (
                      <MapNode
                        key={lesson.id}
                        lesson={lesson}
                        biome={region.section.biome}
                        px={px}
                        py={py - region.top}
                        mapWidth={width}
                        isCurrent={lesson.id === currentId}
                        touch={touch}
                        expanded={touch && popover.activeId === lesson.id}
                        described={!touch && popover.activeId === lesson.id}
                        onHover={popover.hover}
                        onFocus={popover.focus}
                        onToggle={popover.toggle}
                      />
                    ))}
                  </ol>
                </li>
              ))}
            </ol>
            {active && activeBiome && (
              <MapPopover
                key={active.id}
                lesson={active}
                biome={activeBiome}
                isCurrent={active.id === currentId}
                stageRef={stageRef}
                touch={touch}
                layoutKey={width}
              />
            )}
          </>
        )}
      </div>
      {visibility.offscreen && (
        <YouAreHereButton direction={visibility.direction} onClick={backToCurrent} />
      )}
    </section>
  );
}
