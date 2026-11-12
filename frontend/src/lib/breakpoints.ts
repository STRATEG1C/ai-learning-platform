/**
 * The width where the header switches from the phone layout (menu button) to the desktop one.
 * Header.module.css and PhoneHeader.module.css mention it in comments; keep them in sync.
 */
export const DESKTOP_HEADER_MIN_WIDTH = 768;
export const DESKTOP_HEADER_QUERY = `(min-width: ${DESKTOP_HEADER_MIN_WIDTH}px)`;

/** The desktop layout (table of contents sidebar, banner summary). Mirrors `min-width: 1024px` in the CSS modules. */
export const DESKTOP_MIN_WIDTH = 1024;
export const DESKTOP_QUERY = `(min-width: ${DESKTOP_MIN_WIDTH}px)`;

/**
 * The lesson page puts the table of contents in a right column from this width up. Below it, the
 * table of contents is the collapsible block above the content. Mirrors `min-width: 1440px` in
 * LessonPage.module.css and Toc.module.css.
 */
export const LESSON_TOC_BREAKPOINT = 1440;
export const LESSON_TOC_QUERY = `(min-width: ${LESSON_TOC_BREAKPOINT}px)`;
