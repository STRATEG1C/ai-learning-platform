import type { PixelPoint } from './projection';

/** One cubic Bézier piece: from `from` to `to` with two control points. */
export interface CubicPiece {
  from: PixelPoint;
  c1: PixelPoint;
  c2: PixelPoint;
  to: PixelPoint;
}

/**
 * Catmull-Rom spline through the points, as one cubic Bézier piece per pair of neighbours.
 * The first and last piece use the end points themselves as the missing neighbours.
 */
export function catmullRomPieces(points: PixelPoint[], tension = 0.5): CubicPiece[] {
  const pieces: CubicPiece[] = [];
  // With tension 0.5 this is the standard uniform Catmull-Rom (control offset = (next - previous) / 6).
  const k = tension / 3;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (!p1 || !p2) continue;
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    pieces.push({
      from: p1,
      c1: { px: p1.px + (p2.px - p0.px) * k, py: p1.py + (p2.py - p0.py) * k },
      c2: { px: p2.px - (p3.px - p1.px) * k, py: p2.py - (p3.py - p1.py) * k },
      to: p2,
    });
  }
  return pieces;
}

const n = (value: number) => Number(value.toFixed(2));

/** The SVG `C` command for a piece (no starting `M`). */
export function pieceCommand({ c1, c2, to }: CubicPiece): string {
  return `C ${n(c1.px)} ${n(c1.py)}, ${n(c2.px)} ${n(c2.py)}, ${n(to.px)} ${n(to.py)}`;
}

/**
 * One SVG path string per pair of consecutive points, so each part of the route can be styled
 * on its own. `n` points give `n - 1` strings; fewer than two points give none.
 */
export function routeSegments(points: PixelPoint[], tension = 0.5): string[] {
  return catmullRomPieces(points, tension).map(
    (piece) => `M ${n(piece.from.px)} ${n(piece.from.py)} ${pieceCommand(piece)}`,
  );
}
