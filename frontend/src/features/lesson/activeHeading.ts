export interface HeadingPosition {
  id: string;
  /** Distance from the top of the viewport (`getBoundingClientRect().top`). */
  top: number;
}

/**
 * The heading that is being read: the last one whose top has reached `threshold`.
 * Before the first heading gets there, it is the first one. At the end of the page it is the last
 * one, so short final sections can become active too.
 */
export function activeHeadingId(
  headings: readonly HeadingPosition[],
  threshold: number,
  atBottom: boolean,
): string | null {
  if (headings.length === 0) return null;
  if (atBottom) return headings[headings.length - 1]?.id ?? null;
  let active = headings[0];
  for (const heading of headings) {
    if (heading.top <= threshold) active = heading;
  }
  return active?.id ?? null;
}

/** How far below the sticky offset a heading counts as "reached". */
export const ACTIVE_OFFSET_PX = 80;

/** Converts a CSS length such as `1.5rem` or `24px` to pixels (0 when it is not one). */
export function lengthToPx(value: string, rootFontSize: number): number {
  const text = value.trim();
  const number = parseFloat(text);
  if (Number.isNaN(number)) return 0;
  return text.endsWith('rem') ? number * rootFontSize : number;
}
