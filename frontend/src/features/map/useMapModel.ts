import { useMemo } from 'react';
import { MAP_BANNER_HEIGHT, MAP_MIN_Y_BARE } from '@/domain/mapBounds';
import { DESKTOP_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/useMediaQuery';
import type { LessonMeta, Course } from '@/domain/types';
import type { ArtRegion } from './art/ArtLayer';
import { DEFAULT_DENSITY } from './geometry/decorationKinds';
import { bannerKeepOutPx } from './geometry/bannerHeight';
import { placeDecorations } from './geometry/decorations';
import { computeLayout, type MapPoint } from './geometry/layout';
import { createProjection, type PixelPoint } from './geometry/projection';
import { catmullRomPieces, pieceCommand } from './geometry/route';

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
  banners = true,
): MapModel | null {
  const layout = useMemo(
    () => computeLayout(courses, lessons, { banners }),
    [courses, lessons, banners],
  );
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
    const legs = layout.legs.map((leg) => leg.map((point) => projection.project(point)));
    // Every few points of the road is enough to keep decorations off it.
    const avoid = legs.flatMap((leg) => leg.filter((_, i) => i % 4 === 0));
    // The banner has a fixed pixel size, so measure it in pixels, not in map units.
    // Without a banner, the strip above the first lesson is kept for the "You are here" pin.
    const bannerPx = banners
      ? Math.max(MAP_BANNER_HEIGHT * projection.sy, bannerKeepOutPx({ withSummary }))
      : (MAP_MIN_Y_BARE - 40) * projection.sy;

    const line = (points: MapPoint[]) =>
      points
        .map((p, i) => {
          const { px, py } = projection.project(p);
          return `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
        })
        .join(' ');

    const art = regions.map((region, index): ArtRegion => ({
      courseId: region.course.id,
      biome: region.course.biome,
      top: region.top,
      height: region.height,
      zones: (layout.regions[index]?.zones ?? []).map((zone) => `${line(zone)} Z`),
      dividers: (layout.regions[index]?.dividers ?? []).map(line),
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
      segments: legs.map(smoothPath),
    };
  }, [layout, courses, lessons, width, withSummary, banners]);
}

/** A smooth SVG path through the points. */
function smoothPath(points: PixelPoint[]): string {
  const [first] = points;
  if (!first) return '';
  const curves = catmullRomPieces(points).map(pieceCommand).join(' ');
  return `M ${first.px.toFixed(2)} ${first.py.toFixed(2)} ${curves}`;
}
