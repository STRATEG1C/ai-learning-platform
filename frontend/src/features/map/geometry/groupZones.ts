import type { Course, LessonMeta } from '@/domain/types';
import { hashString, mulberry32 } from './hash';
import type { MapPoint, Road } from './layout';

const WIDTH = 1000;
/** The largest radius of a divider's corners, in map units. */
const CORNER = 70;
const STEP = 10;
/** How far a divider reaches either side of the road where it crosses a turn. */
const CROSS = 60;
/** The gentle wave along a divider. */
const WOBBLE = 9;
/** How far from its ends a divider is straight, so it meets the map's edge exactly. */
const TAPER = 60;

export interface GroupZonesInput {
  course: Course;
  /** The course's lessons, in order. */
  lessons: LessonMeta[];
  road: Road;
  /** The road with a point at every lesson (region units), its tags, and each lesson's index. */
  points: MapPoint[];
  tags: number[];
  cuts: number[];
  /** Height of the area to divide, in region units. */
  height: number;
}

export interface GroupZones {
  dividers: MapPoint[][];
  zones: MapPoint[][];
}

/**
 * Splits a course's map between its lesson groups (spec §4.3.5). Each divider crosses the road
 * halfway between the last lesson of one group and the first of the next, and keeps the rest of
 * the road on its own side: it runs between the runs of the road and drops across the run where
 * the groups meet. Corners are rounded and the line waves a little. All in region units.
 */
export function groupZones(input: GroupZonesInput): GroupZones {
  const { course, lessons, points, tags, cuts, height } = input;
  const index = new Map(lessons.map((lesson, i) => [lesson.id, i]));
  const end = points[points.length - 1];
  const dividers: MapPoint[][] = [];
  const zones: MapPoint[][] = [];
  if (!end) return { dividers, zones };

  course.groups.forEach((group, g) => {
    const next = course.groups[g + 1];
    const last = index.get(group.lessonIds[group.lessonIds.length - 1] ?? '');
    const first = index.get(next?.lessonIds[0] ?? '');
    // Only between groups that follow each other on the road.
    if (last === undefined || first === undefined || first !== last + 1) return;
    const middle = halfway(points, cuts[last] ?? 0, cuts[first] ?? 0);
    const point = points[middle];
    if (!point) return;
    const before = points[Math.max(0, middle - 1)] ?? point;
    const after = points[Math.min(points.length - 1, middle + 1)] ?? point;
    const tangent = { x: after.x - before.x, y: after.y - before.y };
    const corners = dividerCorners(point, tangent, tags[middle] ?? 0, input.road, height);
    const line = shapeLine(corners, `${course.id}:${group.id}`);
    dividers.push(line);
    zones.push(afterArea(line, height, end));
  });
  return { dividers, zones };
}

/** The index of the point halfway (by length) along the road from `from` to `to`. */
function halfway(points: MapPoint[], from: number, to: number): number {
  const steps: number[] = [];
  for (let i = from + 1; i <= to; i++) {
    const a = points[i - 1] as MapPoint;
    const b = points[i] as MapPoint;
    steps.push(Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = steps.reduce((sum, step) => sum + step, 0);
  let walked = 0;
  for (let i = 0; i < steps.length; i++) {
    walked += steps[i] ?? 0;
    if (walked >= total / 2) return from + i + 1;
  }
  return to;
}

/** The divider as a few corners, from one edge of the map to another. */
export function dividerCorners(
  point: MapPoint,
  /** The road's direction at the point. */
  tangent: MapPoint,
  tag: number,
  road: Road,
  height: number,
): MapPoint[] {
  const { runYs, gap, radius } = road;
  const runs = runYs.length;
  const half = gap / 2;
  // Run k starts on the left when k is even.
  const startEdge = (k: number) => (k % 2 === 0 ? 0 : WIDTH);
  const endEdge = (k: number) => WIDTH - startEdge(k);

  if (Number.isInteger(tag)) {
    const k = tag;
    const y = runYs[k] ?? point.y;
    const corners: MapPoint[] = [];
    if (k > 0) corners.push({ x: endEdge(k), y: y - half }, { x: point.x, y: y - half });
    else corners.push({ x: point.x, y: 0 });
    if (k < runs - 1) corners.push({ x: point.x, y: y + half }, { x: startEdge(k), y: y + half });
    else corners.push({ x: point.x, y: height });
    return corners;
  }

  // In a turn: between the two runs to inside the turn, straight across the road where the
  // groups meet, then out to the map's edge.
  const k = Math.floor(tag);
  const y = runYs[k] ?? point.y;
  const side = endEdge(k);
  const dir = side === WIDTH ? 1 : -1;
  const xs = road.points.map((p) => p.x);
  // The centre line of the turn's arcs, a little further in.
  const inner = (side === WIDTH ? Math.max(...xs) : Math.min(...xs)) - dir * (radius + 40);
  const length = Math.hypot(tangent.x, tangent.y) || 1;
  let normal = { x: -tangent.y / length, y: tangent.x / length };
  // Outward: towards the map's edge on the turn's side.
  if (normal.x * dir < 0 || (Math.abs(normal.x) < 1e-9 && normal.y * (point.y - y - half) < 0)) {
    normal = { x: -normal.x, y: -normal.y };
  }
  const outer = { x: point.x + normal.x * CROSS, y: point.y + normal.y * CROSS };
  const inside = { x: point.x - normal.x * CROSS, y: point.y - normal.y * CROSS };
  return [
    { x: startEdge(k), y: y + half },
    { x: inner, y: y + half },
    inside,
    outer,
    { x: side, y: outer.y },
  ];
}

/** Rounds the corners, adds points every few units and a gentle wave. */
export function shapeLine(corners: MapPoint[], seed: string): MapPoint[] {
  const rounded = roundCorners(corners);
  const dense = densify(rounded);
  const random = mulberry32(hashString(`divider:${seed}`));
  const wavelength = 140 + random() * 60;
  const phase = random() * Math.PI * 2;
  const lengths = [0];
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1] as MapPoint;
    const b = dense[i] as MapPoint;
    lengths.push((lengths[i - 1] ?? 0) + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[lengths.length - 1] ?? 0;
  return dense.map((p, i) => {
    const s = lengths[i] ?? 0;
    const taper = Math.min(1, s / TAPER, (total - s) / TAPER);
    if (taper <= 0) return p;
    const a = dense[Math.max(0, i - 1)] as MapPoint;
    const b = dense[Math.min(dense.length - 1, i + 1)] as MapPoint;
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const offset = WOBBLE * taper * Math.sin((2 * Math.PI * s) / wavelength + phase);
    return { x: p.x - ((b.y - a.y) / length) * offset, y: p.y + ((b.x - a.x) / length) * offset };
  });
}

/** Replaces each inner corner with a curve (a quadratic Bézier, sampled). */
function roundCorners(corners: MapPoint[]): MapPoint[] {
  const first = corners[0];
  const last = corners[corners.length - 1];
  if (!first || !last || corners.length < 3) return corners;
  const out: MapPoint[] = [first];
  for (let i = 1; i < corners.length - 1; i++) {
    const a = corners[i - 1] as MapPoint;
    const c = corners[i] as MapPoint;
    const b = corners[i + 1] as MapPoint;
    const inLength = Math.hypot(c.x - a.x, c.y - a.y) || 1;
    const outLength = Math.hypot(b.x - c.x, b.y - c.y) || 1;
    const r = Math.min(CORNER, inLength / 2, outLength / 2);
    const p0 = { x: c.x - ((c.x - a.x) / inLength) * r, y: c.y - ((c.y - a.y) / inLength) * r };
    const p2 = { x: c.x + ((b.x - c.x) / outLength) * r, y: c.y + ((b.y - c.y) / outLength) * r };
    for (let j = 0; j <= 8; j++) {
      const t = j / 8;
      const u = 1 - t;
      out.push({
        x: u * u * p0.x + 2 * u * t * c.x + t * t * p2.x,
        y: u * u * p0.y + 2 * u * t * c.y + t * t * p2.y,
      });
    }
  }
  out.push(last);
  return out;
}

function densify(points: MapPoint[]): MapPoint[] {
  const first = points[0];
  if (!first) return [];
  const out: MapPoint[] = [first];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as MapPoint;
    const b = points[i] as MapPoint;
    const parts = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP));
    for (let j = 1; j <= parts; j++) {
      out.push({ x: a.x + ((b.x - a.x) * j) / parts, y: a.y + ((b.y - a.y) * j) / parts });
    }
  }
  return out;
}

/**
 * The part of the map on the far side of the divider (the side where the road ends): the line,
 * closed along the map's edges.
 */
export function afterArea(line: MapPoint[], height: number, roadEnd: MapPoint): MapPoint[] {
  const start = line[0];
  const end = line[line.length - 1];
  if (!start || !end) return [];
  const perimeter = 2 * (WIDTH + height);
  // Distance along the edge, clockwise from the top-left corner.
  const along = (p: MapPoint) => {
    if (p.y <= 0.5) return p.x;
    if (p.x >= WIDTH - 0.5) return WIDTH + p.y;
    if (p.y >= height - 0.5) return WIDTH + height + (WIDTH - p.x);
    return 2 * WIDTH + height + (height - p.y);
  };
  const corners = [
    { at: 0, p: { x: 0, y: 0 } },
    { at: WIDTH, p: { x: WIDTH, y: 0 } },
    { at: WIDTH + height, p: { x: WIDTH, y: height } },
    { at: 2 * WIDTH + height, p: { x: 0, y: height } },
  ];
  const walk = (from: number, to: number, clockwise: boolean) => {
    const span = clockwise
      ? (to - from + perimeter) % perimeter
      : (from - to + perimeter) % perimeter;
    return corners
      .map((corner) => ({
        ...corner,
        d: clockwise
          ? (corner.at - from + perimeter) % perimeter
          : (from - corner.at + perimeter) % perimeter,
      }))
      .filter((corner) => corner.d > 0 && corner.d < span)
      .sort((a, b) => a.d - b.d)
      .map((corner) => corner.p);
  };
  const clockwise = [...line, ...walk(along(end), along(start), true)];
  return contains(clockwise, roadEnd)
    ? clockwise
    : [...line, ...walk(along(end), along(start), false)];
}

function contains(polygon: MapPoint[], p: MapPoint): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i] as MapPoint;
    const b = polygon[j] as MapPoint;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}
