import type { Biome } from '@/domain/types';
import { DECORATION_KINDS } from '@/features/map/geometry/decorationKinds';
import type { Decoration } from '@/features/map/geometry/decorations';
import { hashString, mulberry32 } from '@/features/map/geometry/hash';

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

/** A zone reaches out to about this many times its radius, less where it meets a neighbour. */
export const ZONE_REACH = 1.5;
const EDGE_WOBBLE = 0.08;
const RAYS = 180;

/**
 * Shifts a point before measuring which zone is nearest: a few waves of different lengths, so a
 * border meanders instead of running straight. It depends on the position only, so both sides of
 * a border agree on it.
 */
function warp(px: number, py: number): [number, number] {
  const dx =
    Math.sin(py / 95 + 1.3) * 34 + Math.sin((px + py) / 53 + 0.4) * 16 + Math.sin(py / 23) * 6;
  const dy =
    Math.sin(px / 105 + 0.7) * 34 + Math.sin((px - py) / 61 + 2.1) * 16 + Math.sin(px / 27) * 6;
  return [px + dx, py + dy];
}
/** Zones this far past their own reach (as a share of it) can still take a point between them. */
const NEAR = 1.3;
/** A point between two zones fills a gap when its two reach shares add up to no more than this. */
const STRIP = 2.12;
/** The same for the corner where three zones meet. */
const CORNER = 3.45;
/**
 * A point with zones this close (as a share of their reach) on every side is a hole where several
 * zones meet: it is land too. "Every side" means no gap wider than OPEN_SIDE between their directions.
 */
const ENCLOSE = 1.7;
const OPEN_SIDE = Math.PI * 0.8;

/**
 * The terrain beyond the zones is laid out on this fixed grid of the world, never from the
 * course list: a new course clears mist off land that was already there.
 */
const WILD_CELL = 210;
const WILD_REGION = 840;
const WILD_MARGIN = 1400;
const WILD_KINDS = {
  meadow: ['tree', 'bush', 'grass', 'flowers'],
  forest: ['pine', 'fern', 'mushroom', 'log'],
  mines: ['rock', 'crystal'],
  forge: ['mountain', 'smoke'],
} as const;
type WildBiome = keyof typeof WILD_KINDS;
const WILD_BIOMES = Object.keys(WILD_KINDS) as WildBiome[];

const round = (value: number) => Number(value.toFixed(1));

/** How far the zone reaches in the direction `angle`: a wavy edge, seeded by the zone id. */
const edgePhases = new Map<string, [number, number]>();

function reach(zone: Zone, angle: number): number {
  let phases = edgePhases.get(zone.id);
  if (!phases) {
    const random = mulberry32(hashString(`edge-${zone.id}`));
    phases = [random() * Math.PI * 2, random() * Math.PI * 2];
    edgePhases.set(zone.id, phases);
  }
  const [a, b] = phases;
  const wave = Math.sin(angle * 3 + a) * 0.6 + Math.sin(angle * 5 + b) * 0.4;
  return zone.r * (ZONE_REACH + wave * EDGE_WOBBLE);
}

/**
 * The zone that owns a point, or null outside the land of every zone. A point inside any zone's
 * reach, or in the narrow strip right between two neighbours (or the corner between three),
 * belongs to the nearby zone with
 * the lowest power distance (|p − c|² − r²) measured at a slightly warped position. So neighbours
 * split the land along one shared, gently bending border, with no gap even where their own edges
 * don't quite meet.
 */
export function zoneOwner(px: number, py: number, zones: Zone[]): Zone | null {
  const [wx, wy] = warp(px, py);
  // The three smallest distances as a share of each zone's reach.
  let first = Infinity;
  let second = Infinity;
  let third = Infinity;
  let best: Zone | null = null;
  let bestPower = Infinity;
  // Zones close enough to enclose the point: their directions, and the nearest by power distance.
  const around: number[] = [];
  let enclosing: Zone | null = null;
  let enclosingPower = Infinity;
  for (const zone of zones) {
    const dx = px - zone.x;
    const dy = py - zone.y;
    const angle = Math.atan2(dy, dx);
    const ratio = Math.hypot(dx, dy) / reach(zone, angle);
    if (ratio <= ENCLOSE) {
      around.push(angle);
      const power = (wx - zone.x) ** 2 + (wy - zone.y) ** 2 - zone.r ** 2;
      if (power < enclosingPower) {
        enclosingPower = power;
        enclosing = zone;
      }
    }
    if (ratio > NEAR) continue;
    if (ratio < first) {
      third = second;
      second = first;
      first = ratio;
    } else if (ratio < second) {
      third = second;
      second = ratio;
    } else if (ratio < third) third = ratio;
    const power = (wx - zone.x) ** 2 + (wy - zone.y) ** 2 - zone.r ** 2;
    if (power < bestPower) {
      bestPower = power;
      best = zone;
    }
  }
  const between = first + second <= STRIP || first + second + third <= CORNER;
  if (first <= 1 || between) return best;
  return isSurrounded(around) ? enclosing : null;
}

/** True when the directions leave no side open wider than OPEN_SIDE. */
function isSurrounded(angles: number[]): boolean {
  if (angles.length < 3) return false;
  const sorted = [...angles].sort((a, b) => a - b);
  const gaps = sorted.map((angle, i) => (sorted[i + 1] ?? (sorted[0] ?? 0) + Math.PI * 2) - angle);
  return Math.max(...gaps) < OPEN_SIDE;
}

/**
 * The outline of each zone, in the order given. Each ray from the centre runs to the last point the
 * zone owns: its own edge or a neighbour's border, so neighbouring zones touch along one line.
 */
export function zonePaths(zones: Zone[]): string[] {
  return zones.map((zone) => {
    const points = Array.from({ length: RAYS }, (_, i) => {
      const angle = (i / RAYS) * Math.PI * 2;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const owns = (t: number) => zoneOwner(zone.x + dx * t, zone.y + dy * t, zones) === zone;
      const limit = zone.r * (ZONE_REACH + EDGE_WOBBLE) * NEAR;
      // The last point the zone owns: the strip it shares with a neighbour can lie past a dip.
      let inside = 0;
      for (let t = 6; t < limit; t += 6) if (owns(t)) inside = t;
      let outside = Math.min(inside + 6, limit);
      for (let k = 0; k < 8; k++) {
        const mid = (inside + outside) / 2;
        if (owns(mid)) inside = mid;
        else outside = mid;
      }
      return `${round(zone.x + dx * inside)} ${round(zone.y + dy * inside)}`;
    });
    return `M ${points.join(' L ')} Z`;
  });
}

/** The box around every zone with some land around it: what "fit" shows and panning keeps. */
export function zonesBounds(zones: Zone[]): Bounds {
  if (zones.length === 0) return { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  const far = (z: Zone) => z.r * (ZONE_REACH + EDGE_WOBBLE) * NEAR;
  return {
    minX: Math.min(...zones.map((z) => z.x - far(z))),
    minY: Math.min(...zones.map((z) => z.y - far(z))),
    maxX: Math.max(...zones.map((z) => z.x + far(z))),
    maxY: Math.max(...zones.map((z) => z.y + far(z))),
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

export interface WildDecoration {
  biome: WildBiome;
  decoration: Decoration;
}

/**
 * Hills, woods and rocks across the world box and a margin around it, one at most per grid cell,
 * none inside a zone. Each cell is seeded by its position, so adding a zone only removes what it
 * covers. Neighbouring cells share a biome in larger regions, so the land reads as landscapes.
 */
export function wildDecorations(world: Bounds, zones: Zone[]): WildDecoration[] {
  const result: WildDecoration[] = [];
  const first = (value: number) => Math.floor((value - WILD_MARGIN) / WILD_CELL);
  const last = (value: number) => Math.ceil((value + WILD_MARGIN) / WILD_CELL);
  for (let i = first(world.minX); i < last(world.maxX); i++) {
    for (let j = first(world.minY); j < last(world.maxY); j++) {
      const random = mulberry32(hashString(`wild-${i}-${j}`));
      if (random() < 0.35) continue;
      const px = (i + 0.15 + random() * 0.7) * WILD_CELL;
      const py = (j + 0.15 + random() * 0.7) * WILD_CELL;
      if (zoneOwner(px, py, zones)) continue;
      const biome = regionBiome(px, py);
      const kinds = WILD_KINDS[biome];
      result.push({
        biome,
        decoration: {
          kind: kinds[Math.floor(random() * kinds.length)] ?? kinds[0],
          px,
          py,
          scale: 1.4 + random() * 0.8,
          flip: random() < 0.5,
        },
      });
    }
  }
  return result;
}

function regionBiome(px: number, py: number): WildBiome {
  const random = mulberry32(
    hashString(`region-${Math.floor(px / WILD_REGION)}-${Math.floor(py / WILD_REGION)}`),
  );
  return WILD_BIOMES[Math.floor(random() * WILD_BIOMES.length)] ?? 'meadow';
}

/**
 * The costly part of the world map: it depends only on where the zones lie, so it is computed once
 * for a set of zones and cached (see useWorldGeometry).
 */
export interface WorldGeometry {
  /** Each zone's outline, in the order of the zones. */
  outlines: string[];
  wild: WildDecoration[];
}

export function computeWorldGeometry(world: Bounds, zones: Zone[]): WorldGeometry {
  return { outlines: zonePaths(zones), wild: wildDecorations(world, zones) };
}

/** A hole in the mist. `faint` ones (planned courses) let the mist thin out but not lift. */
export interface Clearing {
  x: number;
  y: number;
  r: number;
  faint: boolean;
}

/**
 * Where the mist lifts: around each open zone, and along the way between open neighbours.
 * Planned zones only get a faint clearing, so they show through the mist.
 */
export function mistClearings(zones: Zone[], isOpen: (zone: Zone) => boolean): Clearing[] {
  const around = zones.map((zone) => {
    const open = isOpen(zone);
    return { x: zone.x, y: zone.y, r: zone.r * (open ? 2.4 : 2), faint: !open };
  });
  const between = zones.slice(1).flatMap((zone, i) => {
    const previous = zones[i];
    if (!previous || !isOpen(previous) || !isOpen(zone)) return [];
    return [
      {
        x: (previous.x + zone.x) / 2,
        y: (previous.y + zone.y) / 2,
        r: ((previous.r + zone.r) / 2) * 1.6,
        faint: false,
      },
    ];
  });
  return [...around, ...between];
}
