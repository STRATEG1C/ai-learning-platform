import { describe, expect, it } from 'vitest';
import { bannerBottomPx, bannerKeepOutPx } from './bannerHeight';

describe('bannerHeight', () => {
  it('covers the whole phone banner, which is taller than 140 map units at the minimum scale', () => {
    // 140 units × 0.55 (the smallest vertical scale) = 77px: less than the real banner.
    expect(bannerBottomPx({ withSummary: false })).toBeGreaterThan(77);
    expect(bannerKeepOutPx({ withSummary: false })).toBeGreaterThan(
      bannerBottomPx({ withSummary: false }),
    );
  });

  it('is taller when the summary line is shown', () => {
    expect(bannerKeepOutPx({ withSummary: true })).toBeGreaterThan(
      bannerKeepOutPx({ withSummary: false }) + 20,
    );
  });
});
