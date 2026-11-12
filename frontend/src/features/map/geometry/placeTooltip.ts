export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export type TooltipSide = 'above' | 'below';

export interface TooltipPlacement {
  /** Where the top-left corner of the tooltip goes, in the same coordinates as the input rects. */
  left: number;
  top: number;
  side: TooltipSide;
}

/** Space between the node and the tooltip. */
export const TOOLTIP_GAP = 10;
/** Space kept between the tooltip and the edge of the container or viewport. */
export const TOOLTIP_MARGIN = 8;

/**
 * Where to put a tooltip (or lesson card) for a node. All rects are in viewport coordinates.
 * - Above the node, unless there is no room above in the viewport: then below it (when below
 *   has more room).
 * - Centered on the node, then shifted sideways so it stays inside the map container.
 */
export function placeTooltip(
  nodeRect: Rect,
  tooltipSize: Size,
  containerRect: Rect,
  viewport: Size,
): TooltipPlacement {
  const spaceAbove = nodeRect.top - TOOLTIP_GAP - TOOLTIP_MARGIN;
  const spaceBelow =
    viewport.height - (nodeRect.top + nodeRect.height) - TOOLTIP_GAP - TOOLTIP_MARGIN;
  const fitsAbove = spaceAbove >= tooltipSize.height;
  // Above is the default. When it does not fit, go below, unless below is even tighter.
  const side: TooltipSide =
    fitsAbove || (spaceBelow < tooltipSize.height && spaceBelow < spaceAbove) ? 'above' : 'below';
  const top =
    side === 'above'
      ? nodeRect.top - TOOLTIP_GAP - tooltipSize.height
      : nodeRect.top + nodeRect.height + TOOLTIP_GAP;

  const centered = nodeRect.left + nodeRect.width / 2 - tooltipSize.width / 2;
  const minLeft = containerRect.left + TOOLTIP_MARGIN;
  const maxLeft = containerRect.left + containerRect.width - TOOLTIP_MARGIN - tooltipSize.width;
  // A tooltip wider than the container starts at the left edge.
  const left = Math.max(minLeft, Math.min(centered, maxLeft));
  return { left, top, side };
}
