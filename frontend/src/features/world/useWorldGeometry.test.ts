import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { zonePaths, type Bounds, type Zone } from './geometry/worldGeometry';

const WORLD: Bounds = { minX: 0, minY: 0, maxX: 1200, maxY: 800 };
const ZONES: Zone[] = [
  { id: 'a', x: 300, y: 400, r: 120 },
  { id: 'b', x: 700, y: 400, r: 140 },
];

/** A fresh copy of the module, so its in-memory cache starts empty, as after a page load. */
async function freshHook() {
  vi.resetModules();
  const module = await import('./useWorldGeometry');
  return module;
}

beforeEach(() => localStorage.clear());

describe('useWorldGeometry', () => {
  it('computes the geometry right away where there are no workers, and stores it', async () => {
    const { useWorldGeometry, WORLD_GEOMETRY_STORAGE_KEY } = await freshHook();
    const { result } = renderHook(() => useWorldGeometry(WORLD, ZONES));
    expect(result.current?.outlines).toEqual(zonePaths(ZONES));
    expect(localStorage.getItem(WORLD_GEOMETRY_STORAGE_KEY)).toContain('"outlines"');
  });

  it('reads the stored geometry on the next page load instead of computing it again', async () => {
    const first = await freshHook();
    renderHook(() => first.useWorldGeometry(WORLD, ZONES));
    const key = first.WORLD_GEOMETRY_STORAGE_KEY;
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(key, JSON.stringify({ ...stored, outlines: ['M 0 0 Z', 'M 1 1 Z'] }));

    const second = await freshHook();
    const { result } = renderHook(() => second.useWorldGeometry(WORLD, ZONES));
    expect(result.current?.outlines).toEqual(['M 0 0 Z', 'M 1 1 Z']);
  });

  it('computes again when the zones change', async () => {
    const first = await freshHook();
    renderHook(() => first.useWorldGeometry(WORLD, ZONES));
    const key = first.WORLD_GEOMETRY_STORAGE_KEY;
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(key, JSON.stringify({ ...stored, outlines: ['M 0 0 Z', 'M 1 1 Z'] }));

    const moved = [ZONES[0], { id: 'b', x: 760, y: 420, r: 140 }] as Zone[];
    const second = await freshHook();
    const { result } = renderHook(() => second.useWorldGeometry(WORLD, moved));
    expect(result.current?.outlines).toEqual(zonePaths(moved));
  });
});
