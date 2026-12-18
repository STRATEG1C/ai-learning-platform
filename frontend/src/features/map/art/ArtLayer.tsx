import { memo, type CSSProperties } from 'react';
import type { Biome } from '@/domain/types';
import type { Decoration } from '../geometry/decorations';
import { regionPath, WAVE_AMPLITUDE } from '../geometry/wave';
import styles from './ArtLayer.module.css';
import { MapDecoration } from './MapDecoration';

export interface ArtRegion {
  courseId: string;
  biome: Biome;
  /** Pixels from the top of the map. */
  top: number;
  height: number;
  /** Paths of the lesson groups after the first, painted in order (see MapRegion.zones). */
  zones: string[];
  /** Dashed lines between the groups. */
  dividers: string[];
  decorations: Decoration[];
}

export interface ArtSegment {
  d: string;
  /** Both lessons of this part of the route are completed. */
  done: boolean;
  /** This part leads into the current lesson. */
  toCurrent: boolean;
}

interface ArtLayerProps {
  width: number;
  height: number;
  regions: ArtRegion[];
  segments: ArtSegment[];
}

/**
 * The picture under the map: biome backgrounds, decorations and the route, all in pixels.
 * It is only decoration. Everything you can read or use is in the HTML layer above it.
 */
export const ArtLayer = memo(function ArtLayer({
  width,
  height,
  regions,
  segments,
}: ArtLayerProps) {
  return (
    <svg className={styles.art} width={width} height={height} aria-hidden="true" focusable="false">
      {regions.map((region, index) => (
        <g
          key={region.courseId}
          style={
            {
              '--zone-bg': `var(--biome-${region.biome}-bg)`,
              '--zone-fg': `var(--biome-${region.biome}-fg)`,
            } as CSSProperties
          }
        >
          <path
            d={regionPath({
              width,
              top: region.top,
              height: region.height,
              seed: region.courseId,
              wavy: index > 0,
              bleed: index < regions.length - 1 ? WAVE_AMPLITUDE * 2 : 0,
            })}
            className={styles.zone}
          />
          {/* Group i + 1 of n: the last one, by the boss, is the darkest. */}
          {region.zones.map((d, i) => (
            <path
              key={`zone-${i}`}
              d={d}
              className={styles.zone}
              style={{ '--zone-shade': (i + 1) / region.zones.length } as CSSProperties}
            />
          ))}
          {region.dividers.map((d, i) => (
            <path key={`divider-${i}`} d={d} className={styles.divider} />
          ))}
        </g>
      ))}
      {regions.map((region) =>
        region.decorations.map((decoration, i) => (
          <MapDecoration
            key={`${region.courseId}-${i}`}
            biome={region.biome}
            decoration={decoration}
          />
        )),
      )}
      <g className={styles.route}>
        {segments.map(({ d }, i) => (
          <path key={`bed-${i}`} d={d} className={styles.bed} />
        ))}
        {segments.map(({ d, done, toCurrent }, i) => (
          <path
            key={`line-${i}`}
            d={d}
            className={styles.line}
            data-done={done}
            data-to-current={toCurrent}
          />
        ))}
      </g>
    </svg>
  );
});
