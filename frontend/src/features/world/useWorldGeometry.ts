import { useEffect, useMemo, useState } from 'react';
import hashSource from '@/features/map/geometry/hash.ts?raw';
import { hashString } from '@/features/map/geometry/hash';
import geometrySource from './geometry/worldGeometry.ts?raw';
import {
  computeWorldGeometry,
  type Bounds,
  type WorldGeometry,
  type Zone,
} from './geometry/worldGeometry';
import type { WorldGeometryRequest } from './geometry/worldGeometry.worker';

export const WORLD_GEOMETRY_STORAGE_KEY = 'pj-world-geometry';

/** Changes whenever the code that computes the geometry does, so an edit never shows a stale map. */
const CODE_VERSION = hashString(geometrySource + hashSource).toString(36);

interface Stored extends WorldGeometry {
  input: string;
}

/** Geometry computed or read in this session, by input: coming back to the map is instant. */
const memory = new Map<string, WorldGeometry>();

/** Everything the geometry depends on, as one string: equal strings give equal geometry. */
function inputOf(world: Bounds, zones: Zone[]): string {
  return JSON.stringify({ v: CODE_VERSION, world, zones });
}

function readStored(input: string): WorldGeometry | null {
  try {
    const raw = localStorage.getItem(WORLD_GEOMETRY_STORAGE_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<Stored>;
    if (stored.input !== input || !Array.isArray(stored.outlines) || !Array.isArray(stored.wild)) {
      return null;
    }
    return { outlines: stored.outlines, wild: stored.wild };
  } catch {
    return null;
  }
}

/** Only the latest geometry is kept: an older one is never needed again. */
function store(input: string, geometry: WorldGeometry) {
  memory.set(input, geometry);
  try {
    const stored: Stored = { input, ...geometry };
    localStorage.setItem(WORLD_GEOMETRY_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* kept in memory only */
  }
}

function cached(input: string): WorldGeometry | null {
  const known = memory.get(input);
  if (known) return known;
  const stored = readStored(input);
  if (stored) memory.set(input, stored);
  return stored;
}

/** Computes off the main thread, so a loader can animate meanwhile. */
function computeInWorker(request: WorldGeometryRequest): Promise<WorldGeometry> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./geometry/worldGeometry.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<WorldGeometry>) => {
      resolve(event.data);
      worker.terminate();
    };
    worker.onerror = (event) => {
      reject(new Error(event.message));
      worker.terminate();
    };
    worker.postMessage(request);
  });
}

/** Lets the loader paint, then computes on the main thread: for when a worker can't run. */
function computeLater(request: WorldGeometryRequest): Promise<WorldGeometry> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(computeWorldGeometry(request.world, request.zones)), 0);
  });
}

/**
 * The zone outlines and the wild decorations for these zones: null while they are first computed.
 * They are cached in memory and in localStorage, so only the first visit (or one after the zones
 * or the geometry code change) waits for them. Where there are no workers (tests), they are
 * computed right away instead.
 */
export function useWorldGeometry(world: Bounds, zones: Zone[]): WorldGeometry | null {
  const input = useMemo(() => inputOf(world, zones), [world, zones]);
  const ready = useMemo(() => {
    const known = cached(input);
    if (known || typeof Worker !== 'undefined') return known;
    const geometry = computeWorldGeometry(world, zones);
    store(input, geometry);
    return geometry;
  }, [input, world, zones]);
  const [computed, setComputed] = useState<{ input: string; geometry: WorldGeometry } | null>(null);

  useEffect(() => {
    if (ready) return;
    let cancelled = false;
    const request: WorldGeometryRequest = { world, zones };
    computeInWorker(request)
      .catch(() => computeLater(request))
      .then((geometry) => {
        store(input, geometry);
        if (!cancelled) setComputed({ input, geometry });
      });
    return () => {
      cancelled = true;
    };
  }, [ready, input, world, zones]);

  return ready ?? (computed?.input === input ? computed.geometry : null);
}
