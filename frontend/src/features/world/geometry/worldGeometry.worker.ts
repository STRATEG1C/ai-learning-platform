import { computeWorldGeometry, type Bounds, type WorldGeometry, type Zone } from './worldGeometry';

export interface WorldGeometryRequest {
  world: Bounds;
  zones: Zone[];
}

/** Computes the world geometry off the main thread, so the page stays responsive meanwhile. */
self.onmessage = (event: MessageEvent<WorldGeometryRequest>) => {
  const { world, zones } = event.data;
  const result: WorldGeometry = computeWorldGeometry(world, zones);
  self.postMessage(result);
};
