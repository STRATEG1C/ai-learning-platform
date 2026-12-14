import { MAP_BOTTOM_MARGIN, MAP_MAX_X, MAP_MIN_X, MAP_MIN_Y } from '@/domain/mapBounds';
import type { LessonId, LessonMeta, Course } from '@/domain/types';
import { hashString } from './hash';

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
}

const LEFT_X = 250;
const RIGHT_X = 750;
/**
 * Free space below the last automatic node, in map units. More than `MAP_BOTTOM_MARGIN`: the
 * node's caption (up to two lines of title) must end above the next course's banner, also on a
 * phone, where 160 units are about 88px.
 */
export const AUTO_BOTTOM_MARGIN = 160;
/** How far (in map units) the hash may move an automatic node away from its side. */
const JITTER = 60;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** A number between -JITTER and +JITTER that only depends on the lesson id. */
function jitterFor(id: LessonId): number {
  return ((hashString(id) % 2001) / 1000 - 1) * JITTER;
}

/**
 * Places every lesson on the map (spec §4.3.4).
 * - A lesson with `map` keeps it, moved into the allowed area.
 * - Any other lesson snakes left and right (the side farther from the lesson before it) and
 *   gets an even share of the course's height, ending `AUTO_BOTTOM_MARGIN` above its bottom. The same input always gives the same output.
 */
export function computeLayout(courses: Course[], lessons: LessonMeta[]): MapLayout {
  const positions = new Map<LessonId, MapPoint>();
  const regions: MapRegion[] = [];
  let top = 0;

  for (const course of courses) {
    const inCourse = lessons.filter((lesson) => lesson.courseId === course.id);
    const minY = MAP_MIN_Y;
    const maxY = Math.max(minY, course.mapHeight - MAP_BOTTOM_MARGIN);
    const autoMaxY = Math.max(minY, course.mapHeight - AUTO_BOTTOM_MARGIN);
    const count = inCourse.length;
    let previousX: number | null = null;

    inCourse.forEach((lesson, index) => {
      let x: number;
      let y: number;
      if (lesson.map) {
        x = clamp(lesson.map.x, MAP_MIN_X, MAP_MAX_X);
        y = clamp(lesson.map.y, minY, maxY);
      } else {
        const farLeft =
          previousX === null || Math.abs(previousX - LEFT_X) >= Math.abs(previousX - RIGHT_X);
        x = clamp((farLeft ? LEFT_X : RIGHT_X) + jitterFor(lesson.id), MAP_MIN_X, MAP_MAX_X);
        y = count > 1 ? minY + (index * (autoMaxY - minY)) / (count - 1) : minY;
      }
      previousX = x;
      positions.set(lesson.id, { x, y: top + y });
    });

    regions.push({ courseId: course.id, top, height: course.mapHeight });
    top += course.mapHeight;
  }

  return { positions, regions, totalHeight: top };
}
