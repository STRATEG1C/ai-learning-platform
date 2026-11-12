import { describe, expect, it } from 'vitest';
import { regionPath, WAVE_AMPLITUDE } from './wave';

const base = { width: 800, top: 500, height: 700, seed: 'mysql-basics', wavy: true, bleed: 24 };

describe('regionPath', () => {
  it('is a straight rectangle when not wavy', () => {
    expect(regionPath({ ...base, wavy: false })).toBe('M 0 500 H 800 V 1224 H 0 Z');
  });

  it('has 3 or 4 curves on top', () => {
    for (const seed of ['a', 'b', 'c', 'python-basics', 'mysql-basics', 'x1', 'x2', 'x3']) {
      const curves = regionPath({ ...base, seed }).match(/ C /g) ?? [];
      expect([3, 4]).toContain(curves.length);
    }
  });

  it('is the same for the same seed and different for another', () => {
    expect(regionPath(base)).toBe(regionPath(base));
    expect(regionPath({ ...base, seed: 'python-basics' })).not.toBe(regionPath(base));
  });

  it('stays within the wave amplitude around the top', () => {
    const numbers = (regionPath(base).match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    // The first y is right after "M 0".
    expect(Math.abs((numbers[1] ?? 0) - 500)).toBeLessThanOrEqual(WAVE_AMPLITUDE);
  });

  it('ends with the sides and the bottom, including the bleed', () => {
    expect(regionPath(base)).toMatch(/V 1224 H 0 Z$/);
  });
});
