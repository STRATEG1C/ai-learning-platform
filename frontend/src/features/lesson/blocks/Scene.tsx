import type { CSSProperties } from 'react';
import type { BlockData } from '@/data/blocks';
import { BIOME_ART } from '@/features/map/art/biomeArt';
import { DECORATION_KINDS } from '@/features/map/geometry/decorationKinds';
import styles from './blocks.module.css';

/** Where each picture goes on the 640 × 140 strip: x, ground line y, size, mirrored. */
const PLACES = [
  [40, 104, 1.1, false],
  [118, 112, 0.8, true],
  [200, 100, 1.4, false],
  [290, 114, 0.9, false],
  [370, 102, 1.2, true],
  [452, 112, 0.75, false],
  [530, 100, 1.3, true],
  [602, 110, 0.9, false],
] as const;

/** A small picture of a course's land, drawn with its map art. The caption describes it. */
export function Scene({ data }: { data: BlockData['scene'] }) {
  const kinds = DECORATION_KINDS[data.biome];
  const art = BIOME_ART[data.biome];
  const style = {
    '--deco-fg': `var(--biome-${data.biome}-fg)`,
    '--deco-accent': `var(--biome-${data.biome}-accent)`,
    '--deco-bg': `var(--biome-${data.biome}-bg)`,
    '--scene-bg': `var(--biome-${data.biome}-bg)`,
  } as CSSProperties;
  return (
    <figure className={styles.scene} style={style}>
      <svg className={styles.sceneArt} viewBox="0 0 640 140" aria-hidden="true">
        <path d="M0 112 Q160 92 320 108 T640 100 V140 H0 Z" className={styles.sceneGround} />
        {PLACES.map(([x, y, scale, flip], i) => {
          const draw = art[kinds[i % kinds.length] ?? ''];
          return draw ? (
            <g
              key={i}
              transform={`translate(${x} ${y - 22 * scale}) scale(${flip ? -scale : scale} ${scale})`}
            >
              {draw()}
            </g>
          ) : null;
        })}
      </svg>
      <figcaption className={styles.caption}>{data.caption}</figcaption>
    </figure>
  );
}
