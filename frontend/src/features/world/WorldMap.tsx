import { Clock, Lock, Maximize, Minus, Plus } from 'lucide-react';
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Loader } from '@/app/Loader';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useCatalog, useContentLocale } from '@/data/hooks';
import { WORLD_HEIGHT, WORLD_WIDTH } from '@/data/schemas';
import type { Course } from '@/domain/types';
import { COURSE_ICONS } from '@/features/lesson/courseIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { MapDecoration } from '@/features/map/art/MapDecoration';
import { useCourseLocks, useCourseProgress, useLastCourseId } from '@/features/progress/hooks';
import { useLockNote } from '@/features/progress/useLockNote';
import type { View } from './geometry/view';
import {
  mistClearings,
  zoneDecorations,
  zonesBounds,
  ZONE_REACH,
  type Bounds,
  type Zone,
} from './geometry/worldGeometry';
import { usePanZoom } from './usePanZoom';
import { useWorldGeometry } from './useWorldGeometry';
import styles from './WorldMap.module.css';

/** Used until the stage has a size (and in tests, where nothing has one). */
const FALLBACK_VIEW: View = { scale: 0.25, x: 0, y: 0 };
/** A planned zone smaller than this on screen (radius in px) shows only its icon, not its label. */
const COMPACT_BELOW = 110;
/** A label shrinks with the map so it takes at most this share of its zone's drawn width; it never grows. */
const LABEL_SHARE = 0.7;

const WORLD: Bounds = { minX: 0, minY: 0, maxX: WORLD_WIDTH, maxY: WORLD_HEIGHT };
/** The ground and the mist reach far past anything you can pan to. */
const FAR = { x: -6000, y: -6000, width: WORLD_WIDTH + 12000, height: WORLD_HEIGHT + 12000 };

/**
 * One land with a zone per course. Everything outside the open courses lies under mist; planned
 * courses show through it. Zones are links; the map pans and zooms. An open zone lights up while
 * the pointer is over it or its label. A click on any zone opens its course; a locked or planned
 * one says there what to complete first.
 */
export function WorldMap() {
  const { t } = useTranslation();
  const { courses } = useCatalog();
  const locale = useContentLocale();
  const navigate = useNavigate();
  const [hovered, setHovered] = useState<string | null>(null);
  const hereId = useLastCourseId();
  const locks = useCourseLocks();
  const isLocked = (course: Course) =>
    course.status === 'planned' || (locks.get(course.id)?.length ?? 0) > 0;
  const stageRef = useRef<HTMLDivElement>(null);

  const zones = useMemo(
    () => courses.map((c): Zone => ({ id: c.id, x: c.world.x, y: c.world.y, r: c.world.r })),
    [courses],
  );
  const bounds = useMemo(() => zonesBounds(zones), [zones]);
  // Computed once per set of zones and cached; null only while it is first computed.
  const geometry = useWorldGeometry(WORLD, zones);
  const outlines = geometry?.outlines;
  // The scene only changes with the courses, progress and hover, never while panning.
  const ground = useMemo(
    () => (
      <>
        <rect {...FAR} fill="url(#world-ground)" />
        {geometry?.wild.map(({ biome, decoration }, i) => (
          <g key={i} style={biomeStyle(biome)} className={styles.wild}>
            <MapDecoration biome={biome} decoration={decoration} />
          </g>
        ))}
      </>
    ),
    [geometry],
  );
  const land = useMemo(
    () => (
      <>
        {courses.map((course, i) => {
          const zone = zones[i];
          const outline = outlines?.[i];
          if (!zone || !outline) return null;
          const locked = (locks.get(course.id)?.length ?? 0) > 0;
          const open = course.status === 'available' && !locked;
          return (
            <g
              key={course.id}
              style={biomeStyle(course.biome)}
              className={styles.zoneGroup}
              data-locked={locked || undefined}
              data-open={open || undefined}
              data-hovered={hovered === course.id || undefined}
              onPointerEnter={open ? () => setHovered(course.id) : undefined}
              onPointerLeave={open ? () => setHovered(null) : undefined}
              onClick={() => navigate(`/${locale}/${course.id}`)}
            >
              <path d={outline} className={styles.zone} />
              {zoneDecorations(zone, course.biome).map((decoration, j) => (
                <MapDecoration key={j} biome={course.biome} decoration={decoration} />
              ))}
            </g>
          );
        })}
      </>
    ),
    [courses, zones, outlines, locks, hovered, locale, navigate],
  );
  const mist = useMemo(() => {
    const clearings = mistClearings(
      zones,
      (zone) => courses.find((c) => c.id === zone.id)?.status === 'available',
    );
    return (
      <>
        <mask id="world-mist" maskUnits="userSpaceOnUse" {...FAR}>
          <rect {...FAR} fill="white" />
          {clearings.map((c, i) => (
            <circle
              key={i}
              cx={c.x}
              cy={c.y}
              r={c.r}
              fill={c.faint ? 'url(#world-faint)' : 'url(#world-clear)'}
            />
          ))}
        </mask>
        <rect {...FAR} className={styles.mist} mask="url(#world-mist)" />
      </>
    );
  }, [courses, zones]);
  const { view, zoomIn, zoomOut, fit, reveal } = usePanZoom(stageRef, bounds);
  const shown = view ?? FALLBACK_VIEW;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const action = { '+': zoomIn, '=': zoomIn, '-': zoomOut, '0': fit }[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  return (
    <section aria-labelledby="world-title" className={styles.world}>
      <h2 id="world-title">
        <VisuallyHidden>{t('world.title')}</VisuallyHidden>
      </h2>
      <p id="world-help" className={styles.help}>
        {t('world.help')}
      </p>
      {/* Keys only zoom; links inside keep their own keyboard behaviour. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        ref={stageRef}
        className={styles.stage}
        onKeyDown={handleKeyDown}
        aria-describedby="world-help"
      >
        {geometry ? (
          <>
            <svg className={styles.svg} aria-hidden="true">
              <defs>
                <pattern id="world-ground" width="96" height="96" patternUnits="userSpaceOnUse">
                  <path className={styles.groundMark} d="M14 30 q3 -9 6 0 M19 30 q3 -11 6 0" />
                  <path className={styles.groundMark} d="M62 74 q3 -9 6 0 M67 74 q3 -11 6 0" />
                  <circle className={styles.groundDot} cx="70" cy="22" r="2.5" />
                  <circle className={styles.groundDot} cx="28" cy="70" r="2" />
                </pattern>
                <radialGradient id="world-clear">
                  <stop offset="0.5" stopColor="black" />
                  <stop offset="1" stopColor="black" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="world-faint">
                  <stop offset="0.45" stopColor="black" stopOpacity="0.3" />
                  <stop offset="1" stopColor="black" stopOpacity="0" />
                </radialGradient>
              </defs>
              <g transform={`translate(${shown.x} ${shown.y}) scale(${shown.scale})`}>
                {ground}
                {land}
                {mist}
              </g>
            </svg>
            <ol className={styles.zones}>
              {courses.map((course, i) => {
                const zone = zones[i];
                if (!zone) return null;
                const radius = zone.r * shown.scale;
                return (
                  <ZoneItem
                    key={course.id}
                    left={zone.x * shown.scale + shown.x}
                    top={zone.y * shown.scale + shown.y}
                    maxWidth={radius * 2 * ZONE_REACH * LABEL_SHARE}
                    hovered={hovered === course.id}
                    onHover={
                      isLocked(course) ? undefined : (on) => setHovered(on ? course.id : null)
                    }
                  >
                    {isLocked(course) ? (
                      <LockedZone
                        course={course}
                        missing={locks.get(course.id) ?? []}
                        compact={course.status === 'planned' && radius < COMPACT_BELOW}
                        onFocus={() => reveal(zone.x, zone.y)}
                      />
                    ) : (
                      <ZoneLink
                        course={course}
                        isHere={hereId === course.id}
                        onFocus={() => reveal(zone.x, zone.y)}
                      />
                    )}
                  </ZoneItem>
                );
              })}
            </ol>
            <div className={styles.controls}>
              <button type="button" className={styles.control} onClick={zoomIn}>
                <Plus size={18} aria-hidden="true" />
                <VisuallyHidden>{t('world.zoomIn')}</VisuallyHidden>
              </button>
              <button type="button" className={styles.control} onClick={zoomOut}>
                <Minus size={18} aria-hidden="true" />
                <VisuallyHidden>{t('world.zoomOut')}</VisuallyHidden>
              </button>
              <button type="button" className={styles.control} onClick={fit}>
                <Maximize size={18} aria-hidden="true" />
                <VisuallyHidden>{t('world.fit')}</VisuallyHidden>
              </button>
            </div>
          </>
        ) : (
          <div className={styles.loading}>
            <Loader />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * One zone's label, centred on the zone. It keeps its own size until the zone gets too small for
 * it, then shrinks with the map. Hover or focus shows it at full size.
 */
function ZoneItem({
  left,
  top,
  maxWidth,
  hovered,
  onHover,
  children,
}: {
  left: number;
  top: number;
  maxWidth: number;
  hovered: boolean;
  onHover?: (on: boolean) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const width = useLayoutWidth(ref);
  const scale = width > 0 ? Math.min(1, maxWidth / width) : 1;
  const style = {
    insetInlineStart: left,
    insetBlockStart: top,
    '--label-scale': scale,
  } as CSSProperties;
  return (
    <li
      ref={ref}
      className={styles.zoneItem}
      style={style}
      data-hovered={hovered || undefined}
      onPointerEnter={onHover && (() => onHover(true))}
      onPointerLeave={onHover && (() => onHover(false))}
    >
      {children}
    </li>
  );
}

/** The layout width of an element: unlike its bounding box, a CSS scale doesn't change it. */
function useLayoutWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setWidth(element.offsetWidth);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

function ZoneLink({
  course,
  isHere,
  onFocus,
}: {
  course: Course;
  isHere: boolean;
  onFocus: () => void;
}) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const { completed, total } = useCourseProgress(course.id);
  const Icon = COURSE_ICONS[course.icon ?? course.biome];
  const fraction = total > 0 ? completed / total : 0;
  return (
    <Link
      to={`/${locale}/${course.id}`}
      className={styles.label}
      style={biomeStyle(course.biome)}
      onFocus={onFocus}
      draggable={false}
    >
      {isHere && <span className={styles.here}>{t('progress.youAreHere')}</span>}
      <span className={styles.ring} style={{ '--fraction': fraction } as CSSProperties}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className={styles.labelText}>
        <span className={styles.labelTitle}>{course.title}</span>
        <span className={styles.labelMeta}>
          {t('sidebar.progress', { completed, count: total })}
        </span>
      </span>
    </Link>
  );
}

function LockedZone({
  course,
  missing,
  compact,
  onFocus,
}: {
  course: Course;
  missing: Course[][];
  /** Only the lock shows; the title appears on hover or focus. */
  compact: boolean;
  onFocus: () => void;
}) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const lockNote = useLockNote(missing);
  return (
    <Link
      to={`/${locale}/${course.id}`}
      className={styles.label}
      data-locked=""
      data-compact={compact || undefined}
      onFocus={onFocus}
      draggable={false}
    >
      <span className={styles.ring}>
        {course.status === 'planned' ? (
          <Clock size={18} aria-hidden="true" />
        ) : (
          <Lock size={18} aria-hidden="true" />
        )}
      </span>
      <span className={styles.labelText}>
        <span className={styles.labelTitle}>{course.title}</span>
        <span className={styles.labelMeta}>
          {course.status === 'planned' ? t('sidebar.comingSoon') : lockNote}
        </span>
      </span>
    </Link>
  );
}
