import type { Biome } from '@/domain/types';
import { DECORATION_KINDS } from './decorationKinds';
import { hashString, mulberry32 } from './hash';
import type { PixelPoint } from './projection';

export interface Decoration {
  kind: string;
  px: number;
  py: number;
  scale: number;
  flip: boolean;
}

export interface PlaceDecorationsOptions {
  biome: Biome;
  /** The region in pixels. `top` is from the top of the whole map. */
  regionPx: { top: number; height: number; width: number };
  /** The top part of the region that belongs to the banner, in pixels. */
  bannerPx: number;
  /** Node centers and points along the route (in the same pixel space as `regionPx`). */
  avoid: PixelPoint[];
  /** Makes the result repeatable: the section id. */
  seed: string;
  /** Decorations per 100 000 px². */
  density: number;
}

/** Nothing is drawn closer than this to a node, the route or another decoration. */
export const DECORATION_CLEARANCE = 70;
export const MAX_DECORATIONS_PER_REGION = 40;
/** Decorations keep this far from the sides and from the bottom of the region (the next region's wave covers the last pixels). */
const SIDE_EDGE = 30;
const BOTTOM_EDGE = 50;
const TRIES_PER_DECORATION = 30;

/**
 * Scatters decorations over a region by rejection sampling with a seeded generator.
 * The same input always gives the same decorations.
 */
export function placeDecorations(options: PlaceDecorationsOptions): Decoration[] {
  const { biome, regionPx, bannerPx, avoid, seed, density } = options;
  const kinds = DECORATION_KINDS[biome];
  const left = SIDE_EDGE;
  const right = regionPx.width - SIDE_EDGE;
  const top = regionPx.top + bannerPx;
  const bottom = regionPx.top + regionPx.height - BOTTOM_EDGE;
  if (right <= left || bottom <= top) return [];

  const area = regionPx.width * regionPx.height;
  const wanted = Math.min(MAX_DECORATIONS_PER_REGION, Math.round((area / 100_000) * density));
  const random = mulberry32(hashString(`${seed}:${biome}`));
  const farEnough = (p: PixelPoint, px: number, py: number) =>
    Math.hypot(p.px - px, p.py - py) >= DECORATION_CLEARANCE;

  const placed: Decoration[] = [];
  const centers: PixelPoint[] = [];
  for (let tries = 0; placed.length < wanted && tries < wanted * TRIES_PER_DECORATION; tries += 1) {
    // Always draw the same numbers per try, so a rejected try never changes later ones.
    const px = left + random() * (right - left);
    const py = top + random() * (bottom - top);
    const kind = kinds[Math.floor(random() * kinds.length)] ?? kinds[0];
    const scale = 0.8 + random() * 0.5;
    const flip = random() < 0.5;
    if (!avoid.every((p) => farEnough(p, px, py))) continue;
    if (!centers.every((p) => farEnough(p, px, py))) continue;
    placed.push({ kind, px, py, scale, flip });
    centers.push({ px, py });
  }
  return placed;
}
