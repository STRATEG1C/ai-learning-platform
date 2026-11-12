import { describe, expect, it } from 'vitest';
import { createProjection } from './projection';

describe('createProjection', () => {
  it('scales x and y the same at 1000px', () => {
    const p = createProjection(1000);
    expect(p.sx).toBe(1);
    expect(p.sy).toBe(1);
  });

  it('scales y less than 1 but not below 0.55 at 640px', () => {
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

  it('can be larger than 1 on wide containers', () => {
    expect(createProjection(1200).sy).toBeCloseTo(1.2);
  });

  it('projects a point', () => {
    expect(createProjection(500).project({ x: 400, y: 1000 })).toEqual({ px: 200, py: 550 });
    expect(createProjection(1000).project({ x: 400, y: 1000 })).toEqual({ px: 400, py: 1000 });
  });

  it('gives the pixel height of the whole map', () => {
    expect(createProjection(1000).height(2600)).toBe(2600);
    expect(createProjection(320).height(2600)).toBeCloseTo(1430);
  });
});
