import { describe, expect, it } from 'vitest';
import {
  AUTO_BOTTOM_MARGIN,
  computeLayout,
  ROAD_LEFT,
  ROAD_RIGHT,
  TURN_RADIUS,
  type MapPoint,
} from './layout';
import { MAP_MIN_Y_BARE } from '@/domain/mapBounds';
import { MIN_SCALE_Y } from './projection';
import { makeLesson, makeCourse } from './testData';

const a = makeCourse('a', 1000, 1);
const b = makeCourse('b', 1400, 2);

describe('computeLayout: regions', () => {
  it('stacks the courses and adds up the height', () => {
    const { regions, totalHeight } = computeLayout([a, b], []);
    expect(regions).toEqual([
      { courseId: 'a', top: 0, height: 1000, dividers: [], zones: [] },
      { courseId: 'b', top: 1000, height: 1400, dividers: [], zones: [] },
    ]);
    expect(totalHeight).toBe(2400);
  });

  it('gives an empty course its region', () => {
    const { regions, positions, totalHeight } = computeLayout(
      [a, makeCourse('empty', 800, 2), b],
      [makeLesson('b', 1)],
    );
    expect(regions.map((r) => [r.courseId, r.top])).toEqual([
      ['a', 0],
      ['empty', 1000],
      ['b', 1800],
    ]);
    expect(totalHeight).toBe(3200);
    expect(positions.size).toBe(1);
  });

  it('has no regions and no height without courses', () => {
    expect(computeLayout([], [])).toEqual({
      positions: new Map(),
      regions: [],
      totalHeight: 0,
      legs: [],
    });
  });
});

describe('computeLayout: the road', () => {
  const lessons = Array.from({ length: 10 }, (_, i) => makeLesson('b', i + 1));
  const { positions, legs } = computeLayout([a, b], lessons);
  const points = lessons.map((l) => positions.get(l.id) as MapPoint);
  const step = (p: MapPoint, q: MapPoint) => Math.hypot(q.x - p.x, q.y - p.y);
  const length = (leg: MapPoint[]) =>
    leg.slice(1).reduce((sum, p, i) => sum + step(leg[i] as MapPoint, p), 0);

  it('places every lesson inside its region, between the road edges', () => {
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(ROAD_LEFT - 1e-6);
      expect(p.x).toBeLessThanOrEqual(ROAD_RIGHT + 1e-6);
      expect(p.y).toBeGreaterThanOrEqual(1000 + 220 - 40);
      expect(p.y).toBeLessThanOrEqual(1000 + 1400 - AUTO_BOTTOM_MARGIN + 40);
    }
  });

  it('starts at the top left and has one leg between each pair of lessons', () => {
    expect(points[0]).toEqual({ x: ROAD_LEFT, y: 1000 + 220 });
    expect(legs).toHaveLength(lessons.length - 1);
    legs.forEach((leg, i) => {
      expect(leg[0]).toEqual(points[i]);
      expect(leg[leg.length - 1]).toEqual(points[i + 1]);
    });
  });

  it('starts higher without banners, room for the pin only', () => {
    const bare = computeLayout([b], lessons, { banners: false });
    expect(bare.positions.get(lessons[0]?.id ?? '')).toEqual({ x: ROAD_LEFT, y: MAP_MIN_Y_BARE });
  });

  it('spaces the lessons evenly along the road', () => {
    const lengths = legs.map(length);
    const mean = lengths.reduce((s, l) => s + l, 0) / lengths.length;
    for (const l of lengths) expect(Math.abs(l - mean)).toBeLessThan(1);
  });

  it('draws the road with short steps and no sharp corners', () => {
    const road = legs.flat();
    for (let i = 1; i < road.length; i++) {
      expect(step(road[i - 1] as MapPoint, road[i] as MapPoint)).toBeLessThanOrEqual(TURN_RADIUS);
    }
    for (const leg of legs) {
      for (let i = 2; i < leg.length; i++) {
        const [p, q, r] = [leg[i - 2], leg[i - 1], leg[i]] as [MapPoint, MapPoint, MapPoint];
        if (step(p, q) < 1e-6 || step(q, r) < 1e-6) continue;
        const turn = Math.abs(Math.atan2(r.y - q.y, r.x - q.x) - Math.atan2(q.y - p.y, q.x - p.x));
        expect(Math.min(turn, Math.PI * 2 - turn)).toBeLessThan(0.3);
      }
    }
  });

  it('puts lessons on the runs and in the turns, not only in the turns', () => {
    const onRun = points.filter(
      (p) => p.x > ROAD_LEFT + TURN_RADIUS && p.x < ROAD_RIGHT - TURN_RADIUS,
    );
    expect(onRun.length).toBeGreaterThan(0);
    expect(onRun.length).toBeLessThan(points.length);
  });

  it('leaves room for a two-line caption under the last node, above the next banner', () => {
    // On a phone (vertical scale 0.55) a boss caption ends about 78px below the node's center.
    expect(AUTO_BOTTOM_MARGIN * MIN_SCALE_Y).toBeGreaterThanOrEqual(78);
  });

  it('is the same every time', () => {
    expect(computeLayout([a, b], lessons)).toEqual(computeLayout([a, b], lessons));
  });

  it('puts a single lesson at the top of the region', () => {
    const { positions: single, legs: none } = computeLayout([a], [makeLesson('a', 1)]);
    expect(single.get('a.1')?.y).toBe(220);
    expect(none).toEqual([]);
  });

  it('joins the last lesson of a course to the first of the next', () => {
    const both = computeLayout(
      [a, b],
      [makeLesson('a', 1), makeLesson('a', 2), makeLesson('b', 1)],
    );
    expect(both.legs).toHaveLength(2);
    expect(both.legs[1]).toEqual([both.positions.get('a.2'), both.positions.get('b.1')]);
  });
});
