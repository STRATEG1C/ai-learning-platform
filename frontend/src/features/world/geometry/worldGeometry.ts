import type { Biome } from '@/domain/types';
import { DECORATION_KINDS } from '@/features/map/geometry/decorationKinds';
import type { Decoration } from '@/features/map/geometry/decorations';
import { hashString, mulberry32 } from '@/features/map/geometry/hash';
import type { PixelPoint } from '@/features/map/geometry/projection';
import { catmullRomPieces, pieceCommand, routeSegments } from '@/features/map/geometry/route';

/** A course's zone on the world map, in world units. */
export interface Zone {
  id: string;
  x: number;
  y: number;
  r: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** How far the land reaches beyond a zone's circle, so neighbouring zones share one coast. */
export const LAND_SPREAD = 1.4;
const ZONE_WOBBLE = 0.12;
const LAND_WOBBLE = 0.16;

const round = (value: number) => Number(value.toFixed(2));

/** Points around a circle whose distance from the centre wobbles by up to `wobble × r`. */
export function blobPoints(zone: Zone, seed: string, wobble: number, count = 16): PixelPoint[] {
  const random = mulberry32(hashString(seed));
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const radius = zone.r * (1 + (random() * 2 - 1) * wobble);
    return { px: zone.x + Math.cos(angle) * radius, py: zone.y + Math.sin(angle) * radius };
  });
}

/** A smooth closed SVG path through the points (closed Catmull-Rom). */
export function closedPath(points: PixelPoint[]): string {
  const count = points.length;
  const first = points[0];
  if (count < 3 || !first) return '';
  const last = points[count - 1] ?? first;
  const wrapped = [last, ...points, first, points[1] ?? first];
  const pieces = catmullRomPieces(wrapped).slice(1, count + 1);
  return `M ${round(first.px)} ${round(first.py)} ${pieces.map(pieceCommand).join(' ')} Z`;
}

export function zonePath(zone: Zone): string {
  return closedPath(blobPoints(zone, zone.id, ZONE_WOBBLE));
}

/**
 * The land as overlapping blobs: one around each zone and one between each pair of neighbours,
 * so the zones read as one landmass. Drawn with a wide stroke first and the fill on top, the
 * blobs show a single coastline.
 */
export function landPaths(zones: Zone[]): string[] {
  const around = zones.map((zone) =>
    closedPath(
      blobPoints({ ...zone, r: zone.r * LAND_SPREAD }, `land-${zone.id}`, LAND_WOBBLE, 20),
    ),
  );
  const bridges = zones.slice(1).flatMap((zone, i) => {
    const previous = zones[i];
    if (!previous) return [];
    const bridge: Zone = {
      id: `bridge-${previous.id}-${zone.id}`,
      x: (previous.x + zone.x) / 2,
      y: (previous.y + zone.y) / 2,
      r: ((previous.r + zone.r) / 2) * 1.1,
    };
    return [closedPath(blobPoints(bridge, bridge.id, LAND_WOBBLE))];
  });
  return [...around, ...bridges];
}

/** The road from zone to zone in course order: one path per pair of neighbours. */
export function roadPaths(zones: Zone[]): string[] {
  return routeSegments(zones.map((z) => ({ px: z.x, py: z.y })));
}

/** The box around all the land, with the wobble included. */
export function landBounds(zones: Zone[]): Bounds {
  if (zones.length === 0) return { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  const reach = (z: Zone) => z.r * LAND_SPREAD * (1 + LAND_WOBBLE);
  return {
    minX: Math.min(...zones.map((z) => z.x - reach(z))),
    minY: Math.min(...zones.map((z) => z.y - reach(z))),
    maxX: Math.max(...zones.map((z) => z.x + reach(z))),
    maxY: Math.max(...zones.map((z) => z.y + reach(z))),
  };
}

/**
 * A few decorations in a ring inside the zone, clear of the label in the middle. The same zone
 * always gets the same ones.
 */
export function zoneDecorations(zone: Zone, biome: Biome, count = 7): Decoration[] {
  const random = mulberry32(hashString(`deco-${zone.id}`));
  const kinds = DECORATION_KINDS[biome];
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + random() * 0.6) / count) * Math.PI * 2;
    const distance = zone.r * (0.55 + random() * 0.3);
    return {
      kind: kinds[Math.floor(random() * kinds.length)] ?? kinds[0],
      px: zone.x + Math.cos(angle) * distance,
      py: zone.y + Math.sin(angle) * distance,
      scale: 1.3 + random() * 0.6,
      flip: random() < 0.5,
    };
  });
}
