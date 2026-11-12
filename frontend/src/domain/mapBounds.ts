/**
 * The area of a section's map where lesson nodes may sit, in map units (spec §4.3.1).
 * The top of every region is reserved for the section banner.
 */
export const MAP_WIDTH = 1000;
export const MAP_MIN_X = 80;
export const MAP_MAX_X = 920;
/** Leaves room for the "You are here" pin (~50px) under the banner. */
export const MAP_MIN_Y = 220;
/** Free space kept below the last node: nodes stay above `mapHeight - MAP_BOTTOM_MARGIN`. */
export const MAP_BOTTOM_MARGIN = 80;
/** The part at the top of every region that belongs to the banner (in map units). */
export const MAP_BANNER_HEIGHT = 140;
