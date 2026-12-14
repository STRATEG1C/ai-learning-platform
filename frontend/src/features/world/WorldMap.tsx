import { Lock, Maximize, Minus, Plus } from 'lucide-react';
import { useMemo, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useCatalog, useContentLocale } from '@/data/hooks';
import type { Course } from '@/domain/types';
import { BIOME_ICONS } from '@/features/lesson/biomeIcons';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { MapDecoration } from '@/features/map/art/MapDecoration';
import { useCourseProgress, useCurrentLesson } from '@/features/progress/hooks';
import type { View } from './geometry/view';
import {
  landBounds,
  landPaths,
  roadPaths,
  zoneDecorations,
  zonePath,
  type Zone,
} from './geometry/worldGeometry';
import { usePanZoom } from './usePanZoom';
import styles from './WorldMap.module.css';

/** Used until the stage has a size (and in tests, where nothing has one). */
const FALLBACK_VIEW: View = { scale: 0.25, x: 0, y: 0 };

/** One landmass with a zone per course. Zones are links; the map pans and zooms. */
export function WorldMap() {
  const { t } = useTranslation();
  const { courses } = useCatalog();
  const current = useCurrentLesson();
  const stageRef = useRef<HTMLDivElement>(null);

  const zones = useMemo(
    () => courses.map((c): Zone => ({ id: c.id, x: c.world.x, y: c.world.y, r: c.world.r })),
    [courses],
  );
  const bounds = useMemo(() => landBounds(zones), [zones]);
  const land = useMemo(() => landPaths(zones), [zones]);
  const road = useMemo(() => roadPaths(zones), [zones]);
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
        <svg className={styles.svg} aria-hidden="true">
          <defs>
            <filter id="world-fog" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="18" />
            </filter>
          </defs>
          <g transform={`translate(${shown.x} ${shown.y}) scale(${shown.scale})`}>
            {land.map((d, i) => (
              <path key={`coast-${i}`} d={d} className={styles.coast} />
            ))}
            {land.map((d, i) => (
              <path key={`land-${i}`} d={d} className={styles.land} />
            ))}
            {courses.map((course, i) => {
              const zone = zones[i];
              if (!zone) return null;
              return (
                <g key={course.id} style={biomeStyle(course.biome)}>
                  <path
                    d={zonePath(zone)}
                    className={styles.zone}
                    data-planned={course.status === 'planned' || undefined}
                  />
                  {zoneDecorations(zone, course.biome).map((decoration, j) => (
                    <MapDecoration key={j} biome={course.biome} decoration={decoration} />
                  ))}
                </g>
              );
            })}
            {road.map((d, i) => (
              <path key={`road-${i}`} d={d} className={styles.road} />
            ))}
            {courses.map((course, i) => {
              const zone = zones[i];
              if (!zone || course.status !== 'planned') return null;
              return (
                <path
                  key={`fog-${course.id}`}
                  d={zonePath({ ...zone, r: zone.r * 1.05 })}
                  className={styles.fog}
                  filter="url(#world-fog)"
                />
              );
            })}
          </g>
        </svg>
        <ol className={styles.zones}>
          {courses.map((course, i) => {
            const zone = zones[i];
            if (!zone) return null;
            const style = {
              insetInlineStart: zone.x * shown.scale + shown.x,
              insetBlockStart: zone.y * shown.scale + shown.y,
            } as CSSProperties;
            return (
              <li key={course.id} className={styles.zoneItem} style={style}>
                {course.status === 'planned' ? (
                  <PlannedZone course={course} />
                ) : (
                  <ZoneLink
                    course={course}
                    isHere={current?.courseId === course.id}
                    onFocus={() => reveal(zone.x, zone.y)}
                  />
                )}
              </li>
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
      </div>
    </section>
  );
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
  const Icon = BIOME_ICONS[course.biome];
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
        <span className={styles.labelTitle}>
          {course.number}. {course.title}
        </span>
        <span className={styles.labelMeta}>{t('sidebar.progress', { completed, total })}</span>
      </span>
    </Link>
  );
}

function PlannedZone({ course }: { course: Course }) {
  const { t } = useTranslation();
  return (
    <span className={styles.label} data-planned="" aria-disabled="true">
      <span className={styles.ring}>
        <Lock size={18} aria-hidden="true" />
      </span>
      <span className={styles.labelText}>
        <span className={styles.labelTitle}>
          {course.number}. {course.title}
        </span>
        <span className={styles.labelMeta}>{t('sidebar.comingSoon')}</span>
      </span>
    </span>
  );
}
