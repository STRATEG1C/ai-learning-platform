/**
 * The shape of a course's map, in map units (spec §4.3.1). The top of every region is reserved
 * for the course banner.
 */
export const MAP_WIDTH = 1000;
/** Leaves room for the "You are here" pin (~50px) under the banner. */
export const MAP_MIN_Y = 220;
/** The same without a banner (a course's own page): room for the pin only. */
export const MAP_MIN_Y_BARE = 140;
/** The part at the top of every region that belongs to the banner (in map units). */
export const MAP_BANNER_HEIGHT = 140;
