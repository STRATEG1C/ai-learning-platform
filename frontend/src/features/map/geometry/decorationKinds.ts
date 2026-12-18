import type { Biome } from '@/domain/types';

/** The decorations each biome can show (spec §7.3). The art for each is in `../art/`. */
export const DECORATION_KINDS = {
  meadow: ['tree', 'bush', 'flowers', 'grass'],
  forest: ['pine', 'mushroom', 'fern', 'log'],
  mines: ['crystal', 'rock', 'cart', 'lantern'],
  forge: ['mountain', 'anvil', 'smoke', 'ember'],
  village: ['house', 'fence', 'well', 'tree'],
  sky: ['cloud', 'island', 'star'],
  castle: ['tower', 'banner', 'wall'],
  prairie: ['burrow', 'cactus', 'tallgrass', 'mesa'],
} as const satisfies Record<Biome, readonly string[]>;

export type DecorationKind<B extends Biome = Biome> = (typeof DECORATION_KINDS)[B][number];

/** How many decorations a biome gets per 100 000 px² of region. */
export const DEFAULT_DENSITY: Record<Biome, number> = {
  meadow: 16,
  forest: 14,
  mines: 12,
  forge: 10,
  village: 12,
  sky: 9,
  castle: 8,
  prairie: 11,
};
