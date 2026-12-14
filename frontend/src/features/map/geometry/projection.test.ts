import { describe, expect, it } from 'vitest';
import { createProjection } from './projection';

describe('createProjection', () => {
  it('caps y at 0.8 at 1000px', () => {
    const p = createProjection(1000);
    expect(p.sx).toBe(1);
    expect(p.sy).toBe(0.8);
  });

  it('scales y with x between 0.55 and 0.8 at 640px', () => {
    const p = createProjection(640);
    expect(p.sx).toBeCloseTo(0.64);
    expect(p.sy).toBeCloseTo(0.64);
  });

  it('stretches vertically at 320px: sx 0.32, sy 0.55', () => {
    const p = createProjection(320);
    expect(p.sx).toBeCloseTo(0.32);
    expect(p.sy).toBe(0.55);
  });

  it('never lets sy go below 0.55', () => {
    for (const width of [0, 100, 320, 500, 549, 550]) {
      expect(createProjection(width).sy).toBeGreaterThanOrEqual(0.55);
    }
  });

  it('never lets sy go above 0.8 on wide containers', () => {
    expect(createProjection(1200).sy).toBe(0.8);
  });

  it('projects a point', () => {
    expect(createProjection(500).project({ x: 400, y: 1000 })).toEqual({ px: 200, py: 550 });
    expect(createProjection(1000).project({ x: 400, y: 1000 })).toEqual({ px: 400, py: 800 });
  });

  it('gives the pixel height of the whole map', () => {
    expect(createProjection(1000).height(2600)).toBe(2080);
    expect(createProjection(320).height(2600)).toBeCloseTo(1430);
  });
});
