/** Space kept between a node's caption and the left or right edge of the map. */
export const CAPTION_MARGIN = 8;

/**
 * How far (in pixels) to shift a caption that is centered under a node at `px`, so that it stays
 * at least `margin` inside a map that is `mapWidth` wide. Positive moves it right, negative left.
 * It moves as little as needed, and not at all when the caption already fits. A caption wider
 * than the map starts at the left margin.
 */
export function captionOffset(
  px: number,
  captionWidth: number,
  mapWidth: number,
  margin: number = CAPTION_MARGIN,
): number {
  const left = px - captionWidth / 2;
  const minLeft = margin;
  const maxLeft = mapWidth - margin - captionWidth;
  const clamped = Math.max(minLeft, Math.min(left, maxLeft));
  return clamped - left;
}
