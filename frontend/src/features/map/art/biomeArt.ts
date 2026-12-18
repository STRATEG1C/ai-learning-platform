import type { ReactNode } from 'react';
import type { Biome } from '@/domain/types';
import { CASTLE_ART } from './CastleArt';
import { FOREST_ART } from './ForestArt';
import { FORGE_ART } from './ForgeArt';
import { MEADOW_ART } from './MeadowArt';
import { MINES_ART } from './MinesArt';
import { PRAIRIE_ART } from './PrairieArt';
import { SKY_ART } from './SkyArt';
import { VILLAGE_ART } from './VillageArt';

/** The drawing of each decoration, by biome and kind. */
export const BIOME_ART: Record<Biome, Record<string, () => ReactNode>> = {
  meadow: MEADOW_ART,
  forest: FOREST_ART,
  mines: MINES_ART,
  forge: FORGE_ART,
  village: VILLAGE_ART,
  sky: SKY_ART,
  castle: CASTLE_ART,
  prairie: PRAIRIE_ART,
};
