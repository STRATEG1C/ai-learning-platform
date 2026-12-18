import { describe, expect, it } from 'vitest';
import { clampView, fitScale, fitView, MAX_ZOOM, MIN_ZOOM, reveal, zoomAt } from './view';

const bounds = { minX: 0, minY: 0, maxX: 2000, maxY: 1000 };
const size = { width: 1000, height: 1000 };

describe('fitView', () => {
  it('fits the whole box and centres it', () => {
    const view = fitView(bounds, size);
    expect(view.scale).toBeCloseTo(0.46); // 1000 / 2000, minus the padding
    expect(view.x + 1000 * view.scale).toBeCloseTo(500);
    expect(view.y + 500 * view.scale).toBeCloseTo(500);
  });
});

describe('zoomAt', () => {
  it('keeps the point under the cursor in place', () => {
    const view = { scale: 0.5, x: 10, y: 20 };
    const next = zoomAt(view, 2, 300, 400);
    const worldX = (300 - view.x) / view.scale;
    expect(worldX * next.scale + next.x).toBeCloseTo(300);
    expect(next.scale).toBe(1);
  });
});

describe('clampView', () => {
  const base = fitScale(bounds, size);

  it('keeps the zoom between the limits', () => {
    expect(clampView({ scale: 100, x: 0, y: 0 }, bounds, size).scale).toBeCloseTo(base * MAX_ZOOM);
    expect(clampView({ scale: 0.001, x: 0, y: 0 }, bounds, size).scale).toBeCloseTo(
      base * MIN_ZOOM,
    );
  });

  it('never lets the centre of the screen leave the land', () => {
    const far = clampView({ scale: base, x: 99999, y: -99999 }, bounds, size);
    const centreX = (500 - far.x) / far.scale;
    const centreY = (500 - far.y) / far.scale;
    expect(centreX).toBeCloseTo(bounds.minX);
    expect(centreY).toBeCloseTo(bounds.maxY);
  });

  it('leaves a view that is already fine alone', () => {
    const view = fitView(bounds, size);
    expect(clampView(view, bounds, size)).toEqual(view);
  });
});

describe('reveal', () => {
  it('moves the least so the point is inside the margin', () => {
    const view = { scale: 1, x: 0, y: 0 };
    expect(reveal(view, 1200, 500, size, 80)).toEqual({ scale: 1, x: -280, y: 0 });
    expect(reveal(view, 500, 500, size, 80)).toEqual(view);
  });
});
