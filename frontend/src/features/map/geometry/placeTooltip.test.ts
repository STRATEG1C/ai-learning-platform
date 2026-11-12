import { describe, expect, it } from 'vitest';
import { placeTooltip, TOOLTIP_GAP, TOOLTIP_MARGIN } from './placeTooltip';

const viewport = { width: 1000, height: 800 };
const container = { left: 60, top: -400, width: 880, height: 3000 };
const tip = { width: 280, height: 140 };
const node = (left: number, top: number) => ({ left, top, width: 52, height: 52 });

describe('placeTooltip', () => {
  it('goes above the node by default, centered on it', () => {
    const result = placeTooltip(node(474, 400), tip, container, viewport);
    expect(result.side).toBe('above');
    expect(result.top).toBe(400 - TOOLTIP_GAP - tip.height);
    expect(result.left).toBe(474 + 26 - 140);
  });

  it('flips below when there is no room above in the viewport', () => {
    const result = placeTooltip(node(474, 100), tip, container, viewport);
    expect(result.side).toBe('below');
    expect(result.top).toBe(100 + 52 + TOOLTIP_GAP);
  });

  it('flips below when the tooltip would touch the top edge', () => {
    // Needs gap + height + margin = 158 above the node.
    expect(placeTooltip(node(474, 158), tip, container, viewport).side).toBe('above');
    expect(placeTooltip(node(474, 157), tip, container, viewport).side).toBe('below');
  });

  it('stays above when below is even tighter', () => {
    const result = placeTooltip(node(474, 700), { width: 280, height: 700 }, container, viewport);
    expect(result.side).toBe('above');
  });

  it('shifts right to stay inside the container at the left edge', () => {
    const result = placeTooltip(node(70, 400), tip, container, viewport);
    expect(result.left).toBe(container.left + TOOLTIP_MARGIN);
  });

  it('shifts left to stay inside the container at the right edge', () => {
    const result = placeTooltip(node(900, 400), tip, container, viewport);
    expect(result.left + tip.width).toBe(container.left + container.width - TOOLTIP_MARGIN);
  });

  it('starts at the left edge when the container is narrower than the tooltip', () => {
    const narrow = { left: 0, top: 0, width: 200, height: 1000 };
    expect(placeTooltip(node(80, 400), tip, narrow, viewport).left).toBe(TOOLTIP_MARGIN);
  });

  it('works on a phone-sized container', () => {
    const phone = { left: 16, top: 0, width: 343, height: 2000 };
    const result = placeTooltip(node(30, 500), { width: 300, height: 120 }, phone, {
      width: 375,
      height: 700,
    });
    expect(result.left).toBeGreaterThanOrEqual(phone.left + TOOLTIP_MARGIN);
    expect(result.left + 300).toBeLessThanOrEqual(phone.left + phone.width - TOOLTIP_MARGIN);
  });
});
