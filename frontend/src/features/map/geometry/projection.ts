import { MAP_WIDTH } from '@/domain/mapBounds';
import type { MapPoint } from './layout';

export interface PixelPoint {
  px: number;
  py: number;
}

export interface Projection {
  sx: number;
  sy: number;
  project(point: MapPoint): PixelPoint;
  /** Pixel height of a map that is `totalHeightUnits` tall. */
  height(totalHeightUnits: number): number;
}

/** The smallest vertical scale. On narrow screens the map stretches instead of crowding. */
export const MIN_SCALE_Y = 0.55;
/** The largest vertical scale. A wide map gets wider, not much taller. */
export const MAX_SCALE_Y = 0.8;

/** Turns map units into pixels for a container of the given width (spec §4.3.1). */
export function createProjection(containerWidth: number): Projection {
  const sx = containerWidth / MAP_WIDTH;
  const sy = Math.min(Math.max(sx, MIN_SCALE_Y), MAX_SCALE_Y);
  return {
    sx,
    sy,
    project: ({ x, y }) => ({ px: x * sx, py: y * sy }),
    height: (totalHeightUnits) => totalHeightUnits * sy,
  };
}
