/** A tiny pixel canvas for the avatar: sprites draw into it, then it becomes SVG rectangles. */

/** `#rrggbb`, or `#rrggbbaa` for a see-through pixel. */
export type Color = string;

export interface PixelRun {
  x: number;
  y: number;
  width: number;
  color: Color;
}

export class PixelCanvas {
  readonly pixels: (Color | null)[];
  /** Moves everything drawn after it is set, for example to lift the hero onto a hoverboard. */
  dx = 0;
  dy = 0;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.pixels = new Array<Color | null>(width * height).fill(null);
  }

  get(x: number, y: number): Color | null {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.pixels[y * this.width + x] ?? null;
  }

  set(x: number, y: number, color: Color | null): void {
    const px = x + this.dx;
    const py = y + this.dy;
    if (px < 0 || py < 0 || px >= this.width || py >= this.height) return;
    this.pixels[py * this.width + px] = color;
  }

  rect(x: number, y: number, width: number, height: number, color: Color): void {
    for (let row = y; row < y + height; row++) {
      for (let col = x; col < x + width; col++) this.set(col, row, color);
    }
  }

  /** A rectangle with its four corner pixels left out. */
  round(x: number, y: number, width: number, height: number, color: Color): void {
    this.rect(x + 1, y, width - 2, height, color);
    this.rect(x, y + 1, 1, height - 2, color);
    this.rect(x + width - 1, y + 1, 1, height - 2, color);
  }

  /** A rectangle whose right column is darker, as if lit from the left. */
  shaded(x: number, y: number, width: number, height: number, color: Color, shade: Color): void {
    this.rect(x, y, width, height, color);
    if (width > 1) this.rect(x + width - 1, y, 1, height, shade);
  }

  /** Draws rows of characters; each character is a key of `palette`, and any other is empty. */
  grid(x: number, y: number, rows: readonly string[], palette: Record<string, Color>): void {
    rows.forEach((row, rowIndex) => {
      [...row].forEach((char, colIndex) => {
        const color = palette[char];
        if (color) this.set(x + colIndex, y + rowIndex, color);
      });
    });
  }

  /** The same rows, flipped left to right. */
  gridFlipped(x: number, y: number, rows: readonly string[], palette: Record<string, Color>): void {
    this.grid(
      x,
      y,
      rows.map((row) => [...row].reverse().join('')),
      palette,
    );
  }

  /** Colors every empty pixel that touches a drawn one (not diagonally): the classic sprite outline. */
  outline(color: Color): void {
    const edge: number[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== null) continue;
        const touches = [
          this.get(x - 1, y),
          this.get(x + 1, y),
          this.get(x, y - 1),
          this.get(x, y + 1),
        ].some((neighbor) => neighbor !== null && !isSeeThrough(neighbor));
        if (touches) edge.push(y * this.width + x);
      }
    }
    for (const index of edge) this.pixels[index] = color;
  }

  /** Colors the empty pixels within `distance` steps of a drawn one: a glow around the sprite. */
  halo(distance: number, color: Color): void {
    const near = new Set<number>();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== null) continue;
        search: for (let oy = -distance; oy <= distance; oy++) {
          for (let ox = -distance; ox <= distance; ox++) {
            if (Math.abs(ox) + Math.abs(oy) > distance) continue;
            if (this.get(x + ox, y + oy) !== null) {
              near.add(y * this.width + x);
              break search;
            }
          }
        }
      }
    }
    for (const index of near) this.pixels[index] = color;
  }

  /**
   * Draws `top` over this canvas, its top-left corner at (x, y). Its solid pixels win; its
   * see-through pixels are mixed in.
   */
  stamp(top: PixelCanvas, x = 0, y = 0): void {
    for (let row = 0; row < top.height; row++) {
      for (let col = 0; col < top.width; col++) {
        const color = top.get(col, row);
        const px = x + col;
        const py = y + row;
        if (color === null || px < 0 || py < 0 || px >= this.width || py >= this.height) continue;
        const index = py * this.width + px;
        const below = this.pixels[index] ?? null;
        this.pixels[index] = isSeeThrough(color) && below !== null ? mix(below, color) : color;
      }
    }
  }

  /** A new canvas with only the given box of this one. */
  crop(box: { x: number; y: number; width: number; height: number }): PixelCanvas {
    const result = new PixelCanvas(box.width, box.height);
    for (let y = 0; y < box.height; y++) {
      for (let x = 0; x < box.width; x++) result.set(x, y, this.get(box.x + x, box.y + y));
    }
    return result;
  }

  /** The smallest box around the drawn pixels, or null when nothing is drawn. */
  bounds(): { x: number; y: number; width: number; height: number } | null {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) === null) continue;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    if (maxX < 0) return null;
    return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  }

  /** Each row cut into runs of one color, so the SVG needs few rectangles. */
  runs(): PixelRun[] {
    const result: PixelRun[] = [];
    for (let y = 0; y < this.height; y++) {
      let x = 0;
      while (x < this.width) {
        const color = this.get(x, y);
        let end = x + 1;
        while (end < this.width && this.get(end, y) === color) end++;
        if (color !== null) result.push({ x, y, width: end - x, color });
        x = end;
      }
    }
    return result;
  }
}

function isSeeThrough(color: Color): boolean {
  return color.length === 9;
}

/** `top` (with alpha) over `below`; the result keeps the alpha of `below`. */
function mix(below: Color, top: Color): Color {
  const channel = (color: Color, index: number) =>
    parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);
  const alpha = channel(top, 3) / 255;
  const rgb = [0, 1, 2].map((index) =>
    Math.round(channel(top, index) * alpha + channel(below, index) * (1 - alpha))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${rgb.join('')}${below.slice(7)}`;
}
