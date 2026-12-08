import { describe, expect, it } from 'vitest';
import { AUTO_BOTTOM_MARGIN, computeLayout } from './layout';
import { MIN_SCALE_Y } from './projection';
import { makeLesson, makeSection } from './testData';

const a = makeSection('a', 1000, 1);
const b = makeSection('b', 1400, 2);

describe('computeLayout: regions', () => {
  it('stacks the sections and adds up the height', () => {
    const { regions, totalHeight } = computeLayout([a, b], []);
    expect(regions).toEqual([
      { sectionId: 'a', top: 0, height: 1000 },
      { sectionId: 'b', top: 1000, height: 1400 },
    ]);
    expect(totalHeight).toBe(2400);
  });

  it('gives an empty section its region', () => {
    const { regions, positions, totalHeight } = computeLayout(
      [a, makeSection('empty', 800, 2), b],
      [makeLesson('b', 1)],
    );
    expect(regions.map((r) => [r.sectionId, r.top])).toEqual([
      ['a', 0],
      ['empty', 1000],
      ['b', 1800],
    ]);
    expect(totalHeight).toBe(3200);
    expect(positions.size).toBe(1);
  });

  it('has no regions and no height without sections', () => {
    expect(computeLayout([], [])).toEqual({ positions: new Map(), regions: [], totalHeight: 0 });
  });
});

describe('computeLayout: fixed positions', () => {
  it('keeps a position from the lesson and offsets it by the region top', () => {
    const { positions } = computeLayout(
      [a, b],
      [makeLesson('a', 1, { x: 300, y: 400 }), makeLesson('b', 1, { x: 600, y: 500 })],
    );
    expect(positions.get('a.1')).toEqual({ x: 300, y: 400 });
    expect(positions.get('b.1')).toEqual({ x: 600, y: 1500 });
  });

  it('moves a position into the allowed area', () => {
    const { positions } = computeLayout(
      [a, b],
      [
        makeLesson('a', 1, { x: 10, y: 20 }),
        makeLesson('a', 2, { x: 990, y: 990 }),
        makeLesson('b', 1, { x: 500, y: 5000 }),
      ],
    );
    expect(positions.get('a.1')).toEqual({ x: 80, y: 220 });
    expect(positions.get('a.2')).toEqual({ x: 920, y: 920 }); // 1000 - 80
    expect(positions.get('b.1')).toEqual({ x: 500, y: 1000 + 1320 });
  });
});

describe('computeLayout: automatic zigzag', () => {
  const lessons = [1, 2, 3, 4, 5, 6].map((n) => makeLesson('b', n));
  const { positions } = computeLayout([a, b], lessons);
  const points = lessons.map((l) => positions.get(l.id));

  it('places every lesson', () => {
    expect(points.every((p) => p !== undefined)).toBe(true);
  });

  it('alternates between the left and the right side', () => {
    const sides = points.map((p) => ((p?.x ?? 0) < 500 ? 'left' : 'right'));
    expect(sides).toEqual(['left', 'right', 'left', 'right', 'left', 'right']);
  });

  it('stays within 190 to 310 and 690 to 810 (side 250 / 750 plus 60, never outside 80 to 920)', () => {
    for (const p of points) {
      const x = p?.x ?? 0;
      expect((x >= 190 && x <= 310) || (x >= 690 && x <= 810)).toBe(true);
    }
  });

  it('spreads y evenly from 220 to mapHeight - AUTO_BOTTOM_MARGIN inside the region', () => {
    const ys = points.map((p) => (p?.y ?? 0) - 1000);
    expect(ys[0]).toBe(220);
    expect(ys[5]).toBe(1400 - AUTO_BOTTOM_MARGIN);
    const steps = ys.slice(1).map((y, i) => y - (ys[i] ?? 0));
    for (const step of steps) expect(step).toBeCloseTo((1400 - AUTO_BOTTOM_MARGIN - 220) / 5, 6);
  });

  it('leaves room for a two-line caption under the last node, above the next banner', () => {
    // On a phone (vertical scale 0.55) a boss caption ends about 78px below the node's center.
    expect(AUTO_BOTTOM_MARGIN * MIN_SCALE_Y).toBeGreaterThanOrEqual(78);
  });

  it('is the same every time', () => {
    expect(computeLayout([a, b], lessons)).toEqual(computeLayout([a, b], lessons));
  });

  it('varies x a little between lessons (not on a fixed grid)', () => {
    const lefts = points.filter((p) => (p?.x ?? 0) < 500).map((p) => p?.x);
    expect(new Set(lefts).size).toBeGreaterThan(1);
  });

  it('puts a single lesson at the top of the allowed area', () => {
    const { positions: single } = computeLayout([a], [makeLesson('a', 1)]);
    expect(single.get('a.1')?.y).toBe(220);
  });

  it('keeps the slot of a lesson that has a fixed place, and snakes around it', () => {
    const mixed = [
      makeLesson('a', 1),
      makeLesson('a', 2, { x: 800, y: 500 }),
      makeLesson('a', 3),
      makeLesson('a', 4),
    ];
    const { positions: p } = computeLayout([a], mixed);
    expect(p.get('a.2')).toEqual({ x: 800, y: 500 });
    // y slots are shared over all four lessons, from 220 to 1000 - AUTO_BOTTOM_MARGIN.
    const last = 1000 - AUTO_BOTTOM_MARGIN;
    expect(p.get('a.1')?.y).toBe(220);
    expect(p.get('a.3')?.y).toBeCloseTo(220 + (2 * (last - 220)) / 3, 6);
    expect(p.get('a.4')?.y).toBe(last);
    // The lesson after the one on the right goes to the left side.
    expect(p.get('a.3')?.x).toBeLessThan(500);
  });
});
