import type { CSSProperties } from 'react';
import type { Biome } from '@/domain/types';
import type { Decoration } from '../geometry/decorations';
import { BIOME_ART } from './biomeArt';

/** Decorations stay quiet behind the route and the nodes. */
const OPACITY = 0.5;

/** One decoration, drawn in its biome's colors at its place, scale and direction. */
export function MapDecoration({ biome, decoration }: { biome: Biome; decoration: Decoration }) {
  const draw = BIOME_ART[biome][decoration.kind];
  if (!draw) return null;
  const { px, py, scale, flip } = decoration;
  const style = {
    '--deco-fg': `var(--biome-${biome}-fg)`,
    '--deco-accent': `var(--biome-${biome}-accent)`,
    '--deco-bg': `var(--biome-${biome}-bg)`,
  } as CSSProperties;
  return (
    <g
      transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${flip ? -scale : scale} ${scale})`}
      opacity={OPACITY}
      style={style}
    >
      {draw()}
    </g>
  );
}
