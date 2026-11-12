import { describe, expect, it } from 'vitest';
import { routeSegments } from './route';
import { sampleRoute } from './sampleRoute';

const points = [
  { px: 50, py: 100 },
  { px: 300, py: 250 },
  { px: 120, py: 400 },
  { px: 260, py: 600 },
];

/** Reads the numbers of a path "M x y C x1 y1, x2 y2, x y". */
function numbers(d: string): number[] {
  return (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
}

describe('routeSegments', () => {
  it('gives n - 1 segments', () => {
    expect(routeSegments(points)).toHaveLength(3);
  });

  it('starts and ends every segment exactly at its two points', () => {
    routeSegments(points).forEach((d, i) => {
      const [x0, y0, , , , , x1, y1] = numbers(d);
      expect([x0, y0]).toEqual([points[i]?.px, points[i]?.py]);
      expect([x1, y1]).toEqual([points[i + 1]?.px, points[i + 1]?.py]);
    });
  });

  it('gives one cubic segment for two points', () => {
    const segments = routeSegments(points.slice(0, 2));
    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatch(/^M [\d.]+ [\d.]+ C /);
  });

  it('gives nothing for one point or none', () => {
    expect(routeSegments(points.slice(0, 1))).toEqual([]);
    expect(routeSegments([])).toEqual([]);
  });

  it('makes a straight line out of two points (end points are their own neighbours)', () => {
    const [d] = routeSegments([
      { px: 0, py: 0 },
      { px: 90, py: 0 },
    ]);
    const [, y0, , c1y, , c2y, , y1] = numbers(d ?? '');
    expect([y0, c1y, c2y, y1]).toEqual([0, 0, 0, 0]);
  });

  it('is smooth: the curve leaves a point the way it arrived', () => {
    // At the shared point of two segments the control handles point in opposite directions
    // along the same line.
    const [first, second] = routeSegments(points);
    const a = numbers(first ?? '');
    const b = numbers(second ?? '');
    const shared = { x: a[6] ?? 0, y: a[7] ?? 0 };
    const incoming = { x: shared.x - (a[4] ?? 0), y: shared.y - (a[5] ?? 0) };
    const outgoing = { x: (b[2] ?? 0) - shared.x, y: (b[3] ?? 0) - shared.y };
    expect(incoming.x * outgoing.y - incoming.y * outgoing.x).toBeCloseTo(0, 1);
  });
});

describe('sampleRoute', () => {
  it('returns nothing for no points', () => {
    expect(sampleRoute([])).toEqual([]);
  });

  it('includes every route point', () => {
    const samples = sampleRoute(points);
    for (const p of points) {
      expect(samples.some((s) => Math.hypot(s.px - p.px, s.py - p.py) < 0.001)).toBe(true);
    }
  });

  it('has points roughly 40px apart (never far more)', () => {
    const samples = sampleRoute(points, 40);
    for (let i = 1; i < samples.length; i += 1) {
      const a = samples[i - 1];
      const b = samples[i];
      if (!a || !b) continue;
      expect(Math.hypot(b.px - a.px, b.py - a.py)).toBeLessThanOrEqual(55);
    }
    expect(samples.length).toBeGreaterThan(20);
  });
});
