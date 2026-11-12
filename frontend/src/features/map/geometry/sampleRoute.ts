import { catmullRomPieces, type CubicPiece } from './route';
import type { PixelPoint } from './projection';

function pointAt({ from, c1, c2, to }: CubicPiece, t: number): PixelPoint {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    px: a * from.px + b * c1.px + c * c2.px + d * to.px,
    py: a * from.py + b * c1.py + c * c2.py + d * to.py,
  };
}

/** Roughly how long a piece is: the length of its control polygon, which is slightly too long. */
function approximateLength({ from, c1, c2, to }: CubicPiece): number {
  const dist = (a: PixelPoint, b: PixelPoint) => Math.hypot(b.px - a.px, b.py - a.py);
  return (dist(from, c1) + dist(c1, c2) + dist(c2, to) + dist(from, to)) / 2;
}

/** Points about every `step` pixels along the route (both ends included), for avoiding it. */
export function sampleRoute(points: PixelPoint[], step = 40, tension = 0.5): PixelPoint[] {
  const first = points[0];
  if (!first) return [];
  const samples: PixelPoint[] = [first];
  for (const piece of catmullRomPieces(points, tension)) {
    const parts = Math.max(1, Math.ceil(approximateLength(piece) / step));
    for (let i = 1; i <= parts; i += 1) samples.push(pointAt(piece, i / parts));
  }
  return samples;
}
