import { useMemo } from 'react';
import { MAP_BANNER_HEIGHT } from '@/domain/mapBounds';
import { DESKTOP_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/useMediaQuery';
import type { LessonMeta, Course } from '@/domain/types';
import type { ArtRegion } from './art/ArtLayer';
import { DEFAULT_DENSITY } from './geometry/decorationKinds';
import { bannerKeepOutPx } from './geometry/bannerHeight';
import { placeDecorations } from './geometry/decorations';
import { computeLayout } from './geometry/layout';
import { createProjection, type PixelPoint } from './geometry/projection';
import { routeSegments } from './geometry/route';
import { sampleRoute } from './geometry/sampleRoute';

export interface MapNodeModel {
  lesson: LessonMeta;
  /** Pixels from the top-left corner of the whole map. */
  px: number;
  py: number;
}

export interface MapRegionModel {
  course: Course;
  top: number;
  height: number;
  nodes: MapNodeModel[];
}

export interface MapModel {
  height: number;
  regions: MapRegionModel[];
  /** The art for each region: same order as `regions`. */
  art: ArtRegion[];
  /** Every lesson in course order. */
  route: MapNodeModel[];
  /** One path per pair of neighbours in `route`. */
  segments: string[];
}

/**
 * Everything the map draws that depends on the content and the width, and nothing that depends
 * on progress, hover or focus. It is rebuilt when the width or the content changes only.
 */
export function useMapModel(
  courses: Course[],
  lessons: LessonMeta[],
  width: number | null,
): MapModel | null {
  const layout = useMemo(() => computeLayout(courses, lessons), [courses, lessons]);
  const withSummary = useMediaQuery(DESKTOP_QUERY);
  return useMemo(() => {
    if (width === null) return null;
    const projection = createProjection(width);

    const regions: MapRegionModel[] = courses.map((course, index) => {
      const region = layout.regions[index];
      const nodes: MapNodeModel[] = [];
      for (const lesson of lessons) {
        if (lesson.courseId !== course.id) continue;
        const position = layout.positions.get(lesson.id);
        if (position) nodes.push({ lesson, ...projection.project(position) });
      }
      return {
        course,
        top: projection.project({ x: 0, y: region?.top ?? 0 }).py,
        height: (region?.height ?? 0) * projection.sy,
        nodes,
      };
    });

    const route = regions.flatMap((region) => region.nodes);
    const routePoints: PixelPoint[] = route.map(({ px, py }) => ({ px, py }));
    const avoid = [...routePoints, ...sampleRoute(routePoints)];
    // The banner has a fixed pixel size, so measure it in pixels, not in map units.
    const bannerPx = Math.max(MAP_BANNER_HEIGHT * projection.sy, bannerKeepOutPx({ withSummary }));

    const art = regions.map((region): ArtRegion => ({
      courseId: region.course.id,
      biome: region.course.biome,
      top: region.top,
      height: region.height,
      decorations: placeDecorations({
        biome: region.course.biome,
        regionPx: { top: region.top, height: region.height, width },
        bannerPx,
        avoid,
        seed: region.course.id,
        density: DEFAULT_DENSITY[region.course.biome],
      }),
    }));

    return {
      height: projection.height(layout.totalHeight),
      regions,
      art,
      route,
      segments: routeSegments(routePoints),
    };
  }, [layout, courses, lessons, width, withSummary]);
}
