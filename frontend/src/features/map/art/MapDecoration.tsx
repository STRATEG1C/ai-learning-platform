import type { CSSProperties, ReactNode } from 'react';
import type { Biome } from '@/domain/types';
import type { Decoration } from '../geometry/decorations';
import { CASTLE_ART } from './CastleArt';
import { FOREST_ART } from './ForestArt';
import { FORGE_ART } from './ForgeArt';
import { MEADOW_ART } from './MeadowArt';
import { MINES_ART } from './MinesArt';
import { PRAIRIE_ART } from './PrairieArt';
import { SKY_ART } from './SkyArt';
import { VILLAGE_ART } from './VillageArt';

const ART: Record<Biome, Record<string, () => ReactNode>> = {
  meadow: MEADOW_ART,
  forest: FOREST_ART,
  mines: MINES_ART,
  forge: FORGE_ART,
  village: VILLAGE_ART,
  sky: SKY_ART,
  castle: CASTLE_ART,
  prairie: PRAIRIE_ART,
};

/** Decorations stay quiet behind the route and the nodes. */
const OPACITY = 0.5;

/** One decoration, drawn in its biome's colors at its place, scale and direction. */
export function MapDecoration({ biome, decoration }: { biome: Biome; decoration: Decoration }) {
  const draw = ART[biome][decoration.kind];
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
