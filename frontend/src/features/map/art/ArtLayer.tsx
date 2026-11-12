import { memo } from 'react';
import type { Biome } from '@/domain/types';
import type { Decoration } from '../geometry/decorations';
import { regionPath, WAVE_AMPLITUDE } from '../geometry/wave';
import styles from './ArtLayer.module.css';
import { MapDecoration } from './MapDecoration';

export interface ArtRegion {
  sectionId: string;
  biome: Biome;
  /** Pixels from the top of the map. */
  top: number;
  height: number;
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
        <path
          key={region.sectionId}
          d={regionPath({
            width,
            top: region.top,
            height: region.height,
            seed: region.sectionId,
            wavy: index > 0,
            bleed: index < regions.length - 1 ? WAVE_AMPLITUDE * 2 : 0,
          })}
          style={{ fill: `var(--biome-${region.biome}-bg)` }}
        />
      ))}
      {regions.map((region) =>
        region.decorations.map((decoration, i) => (
          <MapDecoration
            key={`${region.sectionId}-${i}`}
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
