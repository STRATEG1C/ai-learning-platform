/**
 * The real pixel height of a section banner, computed from the same values as
 * `SectionBanner.module.css` (keep them in sync). It is pure so the keep-out area stays testable.
 */

const REM = 16;
const SPACE_1 = 0.25 * REM;
const SPACE_2 = 0.5 * REM;
const SPACE_3 = 0.75 * REM;
const LINE_HEIGHT = 1.6;
const BORDER = 2;
const NUMBER_BADGE = 1.75 * REM;
const TEXT_XS = 0.75 * REM;
const TEXT_SM = 0.875 * REM;
/** The box shadow under the banner (`0 3px 0 0`). */
const SHADOW = 3;
/** Extra space between the banner and the first decoration. */
const BREATHING_ROOM = SPACE_2;

export interface BannerHeightOptions {
  /** True where the banner shows its summary line (the desktop layout). */
  withSummary: boolean;
}

/** From the top of the region to the bottom of the banner, shadow included. */
export function bannerBottomPx({ withSummary }: BannerHeightOptions): number {
  const headRow = NUMBER_BADGE;
  const meterRow = TEXT_XS * LINE_HEIGHT;
  const summaryRow = withSummary ? SPACE_1 + TEXT_SM * LINE_HEIGHT : 0;
  const inner = headRow + SPACE_1 + meterRow + summaryRow;
  const height = BORDER * 2 + SPACE_2 * 2 + inner;
  return SPACE_3 + height + SHADOW;
}

/** The top part of a region that decorations must stay out of. */
export function bannerKeepOutPx(options: BannerHeightOptions): number {
  return Math.ceil(bannerBottomPx(options) + BREATHING_ROOM);
}
