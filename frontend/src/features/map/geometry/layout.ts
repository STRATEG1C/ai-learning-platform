import { MAP_MIN_Y, MAP_MIN_Y_BARE } from '@/domain/mapBounds';
import type { LessonId, LessonMeta, Course } from '@/domain/types';
import { hashString, mulberry32 } from './hash';

/** A point in map units. `y` is absolute: the courses are stacked on top of each other. */
export interface MapPoint {
  x: number;
  y: number;
}

export interface MapRegion {
  courseId: string;
  /** Map units from the top of the whole map. */
  top: number;
  height: number;
}

export interface MapLayout {
  positions: Map<LessonId, MapPoint>;
  regions: MapRegion[];
  totalHeight: number;
  /**
   * The road between neighbouring lessons, in lesson order over all courses: `legs[i]` runs
   * from lesson `i` to lesson `i + 1`, as points close enough together to draw a smooth curve.
   */
  legs: MapPoint[][];
}

/** The road runs between these x values; the turns reach out to them. */
export const ROAD_LEFT = 170;
export const ROAD_RIGHT = 830;
/** The largest radius of a turn, so a run keeps a straight-ish part between two turns. */
export const TURN_RADIUS = 200;
/** About this many lessons per run across the map. */
const LESSONS_PER_RUN = 4;
/**
 * Free space below the road, in map units. The last node's caption (up to two lines of title)
 * must end above the next course's banner, also on a phone, where 160 units are about 88px.
 */
export const AUTO_BOTTOM_MARGIN = 160;
/** How far (in map units) a run bows up or down in its middle. */
const BOW = 36;
const STEP = 8;

/**
 * Places every lesson on the map (spec §4.3.4). Each course gets a winding road: runs across the
 * map, left and right in turn, joined by rounded turns. The lessons are spread evenly along the
 * road, so they sit on the runs and in the turns alike. The same input always gives the same
 * output.
 */
export function computeLayout(
  courses: Course[],
  lessons: LessonMeta[],
  { banners = true }: { banners?: boolean } = {},
): MapLayout {
  const minY = banners ? MAP_MIN_Y : MAP_MIN_Y_BARE;
  const positions = new Map<LessonId, MapPoint>();
  const regions: MapRegion[] = [];
  const legs: MapPoint[][] = [];
  let top = 0;
  let previous: MapPoint | null = null;

  for (const course of courses) {
    const inCourse = lessons.filter((lesson) => lesson.courseId === course.id);
    const road = courseRoad(course, inCourse.length, minY).map((p) => ({ x: p.x, y: p.y + top }));
    const { points, cuts } = placeAlong(road, inCourse.length);
    inCourse.forEach((lesson, index) => {
      const point = points[cuts[index] ?? 0];
      if (!point) return;
      if (index === 0 && previous) legs.push([previous, point]);
      if (index > 0) legs.push(points.slice(cuts[index - 1], (cuts[index] ?? 0) + 1));
      positions.set(lesson.id, point);
      previous = point;
    });
    regions.push({ courseId: course.id, top, height: course.mapHeight });
    top += course.mapHeight;
  }

  return { positions, regions, totalHeight: top, legs };
}

/** The road of one course, from its first lesson to its last, in region units. */
export function courseRoad(course: Course, count: number, minY = MAP_MIN_Y): MapPoint[] {
  const maxY = Math.max(minY, course.mapHeight - AUTO_BOTTOM_MARGIN);
  if (count <= 1) return [{ x: (ROAD_LEFT + ROAD_RIGHT) / 2, y: minY }];
  const runs = Math.max(2, Math.ceil(count / LESSONS_PER_RUN));
  const gap = (maxY - minY) / (runs - 1);
  const radius = Math.min(gap / 2, TURN_RADIUS, (ROAD_RIGHT - ROAD_LEFT) / 4);
  const random = mulberry32(hashString(`road:${course.id}`));
  const points: MapPoint[] = [];

  for (let k = 0; k < runs; k++) {
    const y = minY + k * gap;
    const right = k % 2 === 0;
    const from =
      k === 0 ? (right ? ROAD_LEFT : ROAD_RIGHT) : right ? ROAD_LEFT + radius : ROAD_RIGHT - radius;
    const to =
      k === runs - 1
        ? right
          ? ROAD_RIGHT
          : ROAD_LEFT
        : right
          ? ROAD_RIGHT - radius
          : ROAD_LEFT + radius;
    // A gentle bow, flat at both ends so the run joins its turns smoothly.
    const bow = (random() < 0.5 ? -1 : 1) * BOW * (0.5 + random() * 0.5);
    const parts = Math.max(1, Math.ceil(Math.abs(to - from) / STEP));
    for (let i = 0; i <= parts; i++) {
      const u = i / parts;
      points.push({ x: from + (to - from) * u, y: y + bow * Math.sin(Math.PI * u) ** 2 });
    }
    if (k === runs - 1) break;
    // The turn: a quarter circle down, a straight bit, a quarter circle into the next run.
    const side = right ? ROAD_RIGHT - radius : ROAD_LEFT + radius;
    const dir = right ? 1 : -1;
    const arc = (cy: number, start: number, end: number) => {
      const steps = Math.max(2, Math.ceil((radius * Math.PI) / 2 / STEP));
      for (let i = 1; i <= steps; i++) {
        const angle = start + ((end - start) * i) / steps;
        points.push({ x: side + dir * radius * Math.cos(angle), y: cy + radius * Math.sin(angle) });
      }
    };
    arc(y + radius, -Math.PI / 2, 0);
    const down = y + gap - radius;
    for (let py = y + radius + STEP; py < down; py += STEP)
      points.push({ x: side + dir * radius, y: py });
    arc(down, 0, Math.PI / 2);
  }
  return points;
}

/**
 * Splits the road into `count` stops at equal distances along it, from its start to its end.
 * Each stop is added to the points, and `cuts[i]` is the index of stop `i`.
 */
function placeAlong(road: MapPoint[], count: number): { points: MapPoint[]; cuts: number[] } {
  const first = road[0];
  if (!first || count === 0) return { points: [], cuts: [] };
  if (count === 1 || road.length === 1) return { points: [first], cuts: [0] };
  const lengths = [0];
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1] as MapPoint;
    const b = road[i] as MapPoint;
    lengths.push((lengths[i - 1] ?? 0) + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[lengths.length - 1] ?? 0;
  const points: MapPoint[] = [first];
  const cuts = [0];
  let stop = 1;
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1] as MapPoint;
    const b = road[i] as MapPoint;
    const start = lengths[i - 1] ?? 0;
    const end = lengths[i] ?? 0;
    // Stops that fall inside this piece (the last one is the road's end).
    while (stop < count - 1 && (stop * total) / (count - 1) < end) {
      const t = ((stop * total) / (count - 1) - start) / (end - start || 1);
      points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      cuts.push(points.length - 1);
      stop += 1;
    }
    points.push(b);
  }
  cuts.push(points.length - 1);
  return { points, cuts };
}
