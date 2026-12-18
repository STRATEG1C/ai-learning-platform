import { describe, expect, it } from 'vitest';
import {
  mistClearings,
  wildDecorations,
  ZONE_REACH,
  zoneDecorations,
  zoneOwner,
  zonePaths,
  zonesBounds,
  type Zone,
} from './worldGeometry';

const zones: Zone[] = [
  { id: 'a', x: 400, y: 1000, r: 200 },
  { id: 'b', x: 900, y: 700, r: 220 },
  { id: 'c', x: 1400, y: 1000, r: 180 },
];

/** The vertices of an "M x y L x y … Z" outline. */
const vertices = (d: string) =>
  d
    .replace(/[MZ]/g, '')
    .split('L')
    .map((pair) => pair.trim().split(' ').map(Number) as [number, number]);

describe('zoneOwner', () => {
  it('gives each zone its own centre and nothing far away', () => {
    for (const zone of zones) expect(zoneOwner(zone.x, zone.y, zones)).toBe(zone);
    expect(zoneOwner(-2000, -2000, zones)).toBeNull();
  });

  it('leaves no gap between neighbours: every point between their centres is owned', () => {
    const [a, b] = zones as [Zone, Zone];
    for (let k = 0; k <= 100; k++) {
      const owner = zoneOwner(a.x + ((b.x - a.x) * k) / 100, a.y + ((b.y - a.y) * k) / 100, zones);
      expect([a, b]).toContain(owner);
    }
  });

  it('fills the hole where four zones meet, but not the open land outside them', () => {
    const square: Zone[] = [
      { id: 'nw', x: 0, y: 0, r: 200 },
      { id: 'ne', x: 700, y: 0, r: 200 },
      { id: 'sw', x: 0, y: 700, r: 200 },
      { id: 'se', x: 700, y: 700, r: 200 },
    ];
    expect(square).toContain(zoneOwner(350, 350, square));
    expect(zoneOwner(350, -500, square)).toBeNull();
  });
});

describe('zonePaths', () => {
  it('draws one closed outline per zone, around its centre', () => {
    const paths = zonePaths(zones);
    expect(paths).toHaveLength(zones.length);
    for (const d of paths) expect(d).toMatch(/^M .* Z$/);
  });

  it('runs each outline to its own edge or right to where a neighbour begins', () => {
    const [a] = zones as [Zone];
    const [outline] = zonePaths(zones) as [string];
    for (const [x, y] of vertices(outline)) {
      const distance = Math.hypot(x - a.x, y - a.y);
      expect(distance).toBeLessThanOrEqual(a.r * (ZONE_REACH + 0.08) * 1.3 + 1);
      const step = 8 / distance;
      const beyond = zoneOwner(x + (x - a.x) * step, y + (y - a.y) * step, zones);
      expect(beyond).not.toBe(a);
      if (distance < a.r * (ZONE_REACH - 0.08) - 1) expect(beyond).not.toBeNull();
    }
  });
});

describe('bounds', () => {
  it('has bounds that hold every zone with some land around it', () => {
    const bounds = zonesBounds(zones);
    for (const zone of zones) {
      expect(bounds.minX).toBeLessThanOrEqual(zone.x - zone.r * ZONE_REACH);
      expect(bounds.maxX).toBeGreaterThanOrEqual(zone.x + zone.r * ZONE_REACH);
      expect(bounds.minY).toBeLessThanOrEqual(zone.y - zone.r * ZONE_REACH);
      expect(bounds.maxY).toBeGreaterThanOrEqual(zone.y + zone.r * ZONE_REACH);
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

describe('wildDecorations', () => {
  const world = { minX: 0, minY: 0, maxX: 2000, maxY: 1400 };
  const key = (w: { decoration: { px: number; py: number } }) =>
    `${w.decoration.px},${w.decoration.py}`;

  it('fills the land around the zones but never inside one', () => {
    const wild = wildDecorations(world, zones);
    expect(wild.length).toBeGreaterThan(50);
    for (const { decoration } of wild) {
      expect(zoneOwner(decoration.px, decoration.py, zones)).toBeNull();
    }
    expect(wild.some((w) => w.decoration.px < 0 && w.decoration.py < 0)).toBe(true);
  });

  it('keeps the same land when a course is added: only what the new zone covers goes', () => {
    const before = wildDecorations(world, zones);
    const added: Zone = { id: 'new', x: 1700, y: 400, r: 200 };
    const after = new Set(wildDecorations(world, [...zones, added]).map(key));
    const kept = before.filter((w) => after.has(key(w)));
    const removed = before.filter((w) => !after.has(key(w)));
    expect(kept.length + removed.length).toBe(before.length);
    expect(removed.length).toBeGreaterThan(0);
    for (const { decoration } of removed) {
      expect(Math.hypot(decoration.px - added.x, decoration.py - added.y)).toBeLessThan(
        added.r * (ZONE_REACH + 0.08) * 1.3,
      );
    }
  });
});

describe('mistClearings', () => {
  it('clears open zones and the way between open neighbours, and thins it over the rest', () => {
    const clearings = mistClearings(zones, (zone) => zone.id !== 'c');
    expect(clearings.map((c) => c.faint)).toEqual([false, false, true, false]);
    expect(clearings[3]).toMatchObject({ x: 650, y: 850 });
  });
});
