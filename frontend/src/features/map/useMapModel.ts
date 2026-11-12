import { useMemo } from 'react';
import { MAP_BANNER_HEIGHT } from '@/domain/mapBounds';
import { DESKTOP_QUERY } from '@/lib/breakpoints';
import { useMediaQuery } from '@/lib/useMediaQuery';
import type { LessonMeta, Section } from '@/domain/types';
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
  section: Section;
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
  sections: Section[],
  lessons: LessonMeta[],
  width: number | null,
): MapModel | null {
  const layout = useMemo(() => computeLayout(sections, lessons), [sections, lessons]);
  const withSummary = useMediaQuery(DESKTOP_QUERY);
  return useMemo(() => {
    if (width === null) return null;
    const projection = createProjection(width);

    const regions: MapRegionModel[] = sections.map((section, index) => {
      const region = layout.regions[index];
      const nodes: MapNodeModel[] = [];
      for (const lesson of lessons) {
        if (lesson.sectionId !== section.id) continue;
        const position = layout.positions.get(lesson.id);
        if (position) nodes.push({ lesson, ...projection.project(position) });
      }
      return {
        section,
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
      sectionId: region.section.id,
      biome: region.section.biome,
      top: region.top,
      height: region.height,
      decorations: placeDecorations({
        biome: region.section.biome,
        regionPx: { top: region.top, height: region.height, width },
        bannerPx,
        avoid,
        seed: region.section.id,
        density: DEFAULT_DENSITY[region.section.biome],
      }),
    }));

    return {
      height: projection.height(layout.totalHeight),
      regions,
      art,
      route,
      segments: routeSegments(routePoints),
    };
  }, [layout, sections, lessons, width, withSummary]);
}
