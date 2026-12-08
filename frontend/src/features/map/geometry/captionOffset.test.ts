import { describe, expect, it } from 'vitest';
import { CAPTION_MARGIN, captionOffset } from './captionOffset';

describe('captionOffset', () => {
  it('does not move a caption that fits', () => {
    expect(captionOffset(187, 120, 375, CAPTION_MARGIN)).toBe(0);
  });

  it('does not move a caption that just touches the margin', () => {
    expect(captionOffset(68, 120, 375, 8)).toBe(0);
    expect(captionOffset(375 - 68, 120, 375, 8)).toBe(0);
  });

  it('moves a caption near the left edge right, just enough', () => {
    // x = 80 of 1000 on a 375px phone is 30px; the caption would start at -30.
    expect(captionOffset(30, 120, 375, 8)).toBe(38);
  });

  it('moves a caption near the right edge left, just enough', () => {
    // 345 + 60 = 405 would end 38px past 375 - 8.
    expect(captionOffset(345, 120, 375, 8)).toBe(-38);
  });

  it('starts a caption wider than the map at the left margin', () => {
    const offset = captionOffset(100, 400, 300, 8);
    expect(100 - 400 / 2 + offset).toBe(8);
  });

  it('uses the default margin', () => {
    expect(captionOffset(0, 100, 1000)).toBe(50 + CAPTION_MARGIN);
  });
});
