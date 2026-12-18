import { useMemo, type CSSProperties } from 'react';
import type { PixelCanvas } from './pixels';

interface PixelArtProps {
  canvas: PixelCanvas;
  className?: string;
  style?: CSSProperties;
  /** Fill the box and cut off what doesn't fit (a wide scene in a narrow box), instead of shrinking. */
  slice?: boolean;
  /** Accessible name; without it the picture is decorative. */
  label?: string;
}

/** A pixel canvas as crisp SVG: one rectangle per run of same-colored pixels. */
export function PixelArt({ canvas, className, style, slice = false, label }: PixelArtProps) {
  const runs = useMemo(() => canvas.runs(), [canvas]);
  return (
    <svg
      className={className}
      style={style}
      viewBox={`0 0 ${canvas.width} ${canvas.height}`}
      shapeRendering="crispEdges"
      preserveAspectRatio={slice ? 'xMidYMid slice' : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {runs.map((run) => (
        <rect
          key={`${run.x}-${run.y}`}
          x={run.x}
          y={run.y}
          width={run.width}
          height={1}
          fill={run.color}
        />
      ))}
    </svg>
  );
}
