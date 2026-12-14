import { describe, expect, it } from 'vitest';
import {
  blobPoints,
  closedPath,
  LAND_SPREAD,
  landBounds,
  landPaths,
  roadPaths,
  zoneDecorations,
  zonePath,
  type Zone,
} from './worldGeometry';

const zones: Zone[] = [
  { id: 'a', x: 400, y: 1000, r: 200 },
  { id: 'b', x: 900, y: 700, r: 220 },
  { id: 'c', x: 1400, y: 1000, r: 180 },
];

describe('blobPoints', () => {
  it('stays within the wobble around the circle', () => {
    const [zone] = zones as [Zone];
    for (const { px, py } of blobPoints(zone, 'seed', 0.1, 24)) {
      const distance = Math.hypot(px - zone.x, py - zone.y);
      expect(distance).toBeGreaterThanOrEqual(zone.r * 0.9 - 1e-9);
      expect(distance).toBeLessThanOrEqual(zone.r * 1.1 + 1e-9);
    }
  });

  it('gives the same shape for the same seed and another for another seed', () => {
    const [zone] = zones as [Zone];
    expect(blobPoints(zone, 'x', 0.1)).toEqual(blobPoints(zone, 'x', 0.1));
    expect(blobPoints(zone, 'x', 0.1)).not.toEqual(blobPoints(zone, 'y', 0.1));
  });
});

describe('closedPath', () => {
  it('starts at the first point, has one curve per point and closes', () => {
    const points = blobPoints(zones[0] as Zone, 'a', 0.1, 8);
    const d = closedPath(points);
    expect(d.startsWith(`M ${Number(points[0]?.px.toFixed(2))}`)).toBe(true);
    expect(d.match(/C /g)).toHaveLength(8);
    expect(d.endsWith('Z')).toBe(true);
  });

  it('is empty for fewer than three points', () => {
    expect(closedPath([])).toBe('');
  });

  it('draws every zone', () => {
    expect(zonePath(zones[0] as Zone)).toMatch(/^M .* Z$/);
  });
});

describe('land and road', () => {
  it('has a blob around each zone and one between each pair of neighbours', () => {
    expect(landPaths(zones)).toHaveLength(zones.length * 2 - 1);
  });

  it('joins the zones in order with one road piece per pair', () => {
    const road = roadPaths(zones);
    expect(road).toHaveLength(2);
    expect(road[0]?.startsWith('M 400 1000')).toBe(true);
    expect(road[1]?.startsWith('M 900 700')).toBe(true);
  });

  it('has bounds that hold every zone with its land around it', () => {
    const bounds = landBounds(zones);
    for (const zone of zones) {
      expect(bounds.minX).toBeLessThanOrEqual(zone.x - zone.r * LAND_SPREAD);
      expect(bounds.maxX).toBeGreaterThanOrEqual(zone.x + zone.r * LAND_SPREAD);
      expect(bounds.minY).toBeLessThanOrEqual(zone.y - zone.r * LAND_SPREAD);
      expect(bounds.maxY).toBeGreaterThanOrEqual(zone.y + zone.r * LAND_SPREAD);
    }
  });
});

describe('zoneDecorations', () => {
  it('places known kinds inside the zone, away from the label in the middle', () => {
    const zone = zones[1] as Zone;
    const decorations = zoneDecorations(zone, 'forest', 10);
    expect(decorations).toHaveLength(10);
    for (const d of decorations) {
      expect(['pine', 'mushroom', 'fern', 'log']).toContain(d.kind);
      const distance = Math.hypot(d.px - zone.x, d.py - zone.y);
      expect(distance).toBeGreaterThanOrEqual(zone.r * 0.55);
      expect(distance).toBeLessThanOrEqual(zone.r * 0.85);
    }
    expect(zoneDecorations(zone, 'forest', 10)).toEqual(decorations);
  });
});
