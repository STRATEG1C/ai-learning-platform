import type { Bounds } from './worldGeometry';

/** Screen = world × scale + (x, y). */
export interface View {
  scale: number;
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Zooming in goes up to this many times the "fit everything" scale; out to this fraction. */
export const MAX_ZOOM = 5;
export const MIN_ZOOM = 0.75;
const FIT_PADDING = 0.04;

export function fitScale(bounds: Bounds, size: Size): number {
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;
  if (width <= 0 || height <= 0 || size.width <= 0 || size.height <= 0) return 1;
  return Math.min(size.width / width, size.height / height) * (1 - FIT_PADDING * 2);
}

/** The whole of `bounds`, centred. */
export function fitView(bounds: Bounds, size: Size): View {
  const scale = fitScale(bounds, size);
  return {
    scale,
    x: size.width / 2 - ((bounds.minX + bounds.maxX) / 2) * scale,
    y: size.height / 2 - ((bounds.minY + bounds.maxY) / 2) * scale,
  };
}

/**
 * Keeps the zoom in range and the land on screen: the centre of the screen never leaves `bounds`,
 * so you can't lose the map by dragging it away.
 */
export function clampView(view: View, bounds: Bounds, size: Size): View {
  const base = fitScale(bounds, size);
  const scale = Math.min(Math.max(view.scale, base * MIN_ZOOM), base * MAX_ZOOM);
  const clampAxis = (offset: number, screen: number, min: number, max: number) =>
    Math.min(Math.max(offset, screen / 2 - max * scale), screen / 2 - min * scale);
  return {
    scale,
    x: clampAxis(view.x, size.width, bounds.minX, bounds.maxX),
    y: clampAxis(view.y, size.height, bounds.minY, bounds.maxY),
  };
}

/** Zooms by `factor` around a screen point, which stays where it is. */
export function zoomAt(view: View, factor: number, px: number, py: number): View {
  const scale = view.scale * factor;
  return {
    scale,
    x: px - (px - view.x) * factor,
    y: py - (py - view.y) * factor,
  };
}

/** Moves the view the least so the world point sits inside the screen with `margin` around it. */
export function reveal(view: View, wx: number, wy: number, size: Size, margin: number): View {
  const sx = wx * view.scale + view.x;
  const sy = wy * view.scale + view.y;
  const shift = (s: number, screen: number) =>
    s < margin ? margin - s : s > screen - margin ? screen - margin - s : 0;
  return { ...view, x: view.x + shift(sx, size.width), y: view.y + shift(sy, size.height) };
}
