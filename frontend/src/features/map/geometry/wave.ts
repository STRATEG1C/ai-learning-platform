import { hashString, mulberry32 } from './hash';
import { catmullRomPieces, pieceCommand } from './route';

/** How far (in pixels) the wavy top edge of a region goes up or down. */
export const WAVE_AMPLITUDE = 20;

export interface RegionShapeOptions {
  width: number;
  /** Top of the region in pixels. */
  top: number;
  height: number;
  /** Makes the wave repeatable: the section id. */
  seed: string;
  /** False for the first region, which has a straight top. */
  wavy: boolean;
  /** Extra height below the region, hidden under the next region's wave. */
  bleed: number;
}

/**
 * The outline of a region: a soft wave on top (3 or 4 gentle curves, seeded) and straight
 * sides and bottom. The region above is covered by the wave, so biomes blend into each other.
 */
export function regionPath({ width, top, height, seed, wavy, bleed }: RegionShapeOptions): string {
  const bottom = top + height + bleed;
  if (!wavy) return `M 0 ${top} H ${width} V ${bottom} H 0 Z`;
  const random = mulberry32(hashString(`wave:${seed}`));
  const count = 4 + Math.floor(random() * 2); // 4 or 5 points: 3 or 4 curves
  // Neighbours go up and down in turn, so the edge is always visibly wavy.
  const startsUp = random() < 0.5;
  const points = Array.from({ length: count }, (_, i) => ({
    px: (width * i) / (count - 1),
    py: top + ((i % 2 === 0) === startsUp ? -1 : 1) * (0.4 + random() * 0.6) * WAVE_AMPLITUDE,
  }));
  const [first] = points;
  const curves = catmullRomPieces(points).map(pieceCommand).join(' ');
  return `M 0 ${first?.py.toFixed(2)} ${curves} V ${bottom} H 0 Z`;
}
