import { describe, expect, it } from 'vitest';
import { DECORATION_KINDS } from './decorationKinds';
import {
  DECORATION_CLEARANCE,
  MAX_DECORATIONS_PER_REGION,
  placeDecorations,
  type PlaceDecorationsOptions,
} from './decorations';
import { hashString, mulberry32 } from './hash';

const options: PlaceDecorationsOptions = {
  biome: 'meadow',
  regionPx: { top: 500, height: 1200, width: 800 },
  bannerPx: 130,
  avoid: [
    { px: 200, py: 800 },
    { px: 600, py: 1000 },
    { px: 400, py: 1400 },
  ],
  seed: 'python-basics',
  density: 14,
};

describe('placeDecorations', () => {
  const result = placeDecorations(options);

  it('places some decorations', () => {
    expect(result.length).toBeGreaterThan(5);
  });

  it('is the same for the same input', () => {
    expect(placeDecorations(options)).toEqual(result);
    expect(placeDecorations({ ...options, avoid: [...options.avoid] })).toEqual(result);
  });

  it('is different for another seed', () => {
    expect(placeDecorations({ ...options, seed: 'mysql-basics' })).not.toEqual(result);
  });

  it('keeps 70px away from every avoid point', () => {
    for (const d of result) {
      for (const p of options.avoid) {
        expect(Math.hypot(d.px - p.px, d.py - p.py)).toBeGreaterThanOrEqual(DECORATION_CLEARANCE);
      }
    }
  });

  it('keeps 70px away from other decorations', () => {
    result.forEach((a, i) => {
      result.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.px - b.px, a.py - b.py)).toBeGreaterThanOrEqual(DECORATION_CLEARANCE);
      });
    });
  });

  it('stays out of the banner area and inside the region', () => {
    for (const d of result) {
      expect(d.py).toBeGreaterThanOrEqual(500 + 130);
      expect(d.py).toBeLessThanOrEqual(500 + 1200);
      expect(d.px).toBeGreaterThanOrEqual(0);
      expect(d.px).toBeLessThanOrEqual(800);
    }
  });

  it('only uses the kinds of the biome', () => {
    for (const d of result) expect(DECORATION_KINDS.meadow as readonly string[]).toContain(d.kind);
    const mines = placeDecorations({ ...options, biome: 'mines' });
    for (const d of mines) expect(DECORATION_KINDS.mines as readonly string[]).toContain(d.kind);
  });

  it('gives sensible scales', () => {
    for (const d of result) {
      expect(d.scale).toBeGreaterThanOrEqual(0.8);
      expect(d.scale).toBeLessThanOrEqual(1.3);
    }
  });

  it('never goes over the cap, even for a huge region or a high density', () => {
    const big = placeDecorations({
      ...options,
      regionPx: { top: 0, height: 20000, width: 2000 },
      density: 500,
    });
    expect(big.length).toBeLessThanOrEqual(MAX_DECORATIONS_PER_REGION);
    expect(big.length).toBe(MAX_DECORATIONS_PER_REGION);
  });

  it('places fewer when the density is lower', () => {
    expect(placeDecorations({ ...options, density: 3 }).length).toBeLessThan(result.length);
    expect(placeDecorations({ ...options, density: 0 })).toEqual([]);
  });

  it('copes with a region too small for anything', () => {
    expect(placeDecorations({ ...options, regionPx: { top: 0, height: 100, width: 300 } })).toEqual(
      [],
    );
  });
});

describe('hashString and mulberry32', () => {
  it('hash is stable and differs between texts', () => {
    expect(hashString('1.03')).toBe(hashString('1.03'));
    expect(hashString('1.03')).not.toBe(hashString('1.04'));
  });

  it('the generator repeats for a seed and stays in [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i += 1) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
