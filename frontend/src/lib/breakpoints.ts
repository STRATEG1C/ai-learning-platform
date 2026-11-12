/**
 * The width where the header switches from the phone layout (menu button) to the desktop one.
 * Header.module.css and PhoneHeader.module.css mention it in comments; keep them in sync.
 */
export const DESKTOP_HEADER_MIN_WIDTH = 768;
export const DESKTOP_HEADER_QUERY = `(min-width: ${DESKTOP_HEADER_MIN_WIDTH}px)`;
