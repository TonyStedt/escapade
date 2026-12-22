import { TILE } from '../core/config';
import { GLYPHS } from './font';

/** An indexed image: one palette index per pixel, 0 = transparent. */
export interface Sprite {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8Array;
}

export type Point = readonly [x: number, y: number];

/** The original's sprites have at most 15 colours plus transparent. */
const MAX_COLORS = 15;

/**
 * A small canvas for drawing sprites in code, in whole pixels and palette
 * indices. Shapes cover every pixel whose centre is inside them.
 */
export class Bitmap implements Sprite {
  readonly data: Uint8Array;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8Array(w * h);
  }

  set(x: number, y: number, color: number): void {
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.data[y * this.w + x] = color;
  }

  /** Filled polygon (even-odd rule). */
  poly(points: readonly Point[], color: number): void {
    this.scan(points, (x, y) => this.set(x, y, color));
  }

  /** Visit every pixel of a polygon. */
  scan(points: readonly Point[], visit: (x: number, y: number) => void): void {
    for (let y = 0; y < this.h; y++) {
      const cy = y + 0.5;
      const xs: number[] = [];
      points.forEach(([x0, y0], i) => {
        const [x1, y1] = points[(i + 1) % points.length];
        if (y0 <= cy !== y1 <= cy) xs.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const end = Math.min(this.w, xs[i + 1] - 0.5);
        for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < end; x++) visit(x, y);
      }
    }
  }

  /** A line of the given thickness. */
  line(x0: number, y0: number, x1: number, y1: number, color: number, width = 1): void {
    const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    for (let i = 0; i <= steps; i++) {
      const x = Math.floor(x0 + ((x1 - x0) * i) / steps - (width - 1) / 2);
      const y = Math.floor(y0 + ((y1 - y0) * i) / steps - (width - 1) / 2);
      this.rect(x, y, width, width, color);
    }
  }

  rect(x: number, y: number, w: number, h: number, color: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
  }

  /** Text in the game font, for signs. */
  text(text: string, x: number, y: number, color: number, scale = 1): void {
    [...text].forEach((ch, i) =>
      GLYPHS[ch]?.forEach((row, gy) =>
        [...row].forEach((dot, gx) => {
          if (dot === '#') this.rect(x + (i * TILE + gx) * scale, y + gy * scale, scale, scale, color);
        }),
      ),
    );
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: number): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, color);
      }
    }
  }

  /** Check the colour limit and return the finished sprite. */
  finish(): Sprite {
    const used = new Set(this.data);
    used.delete(0);
    if (used.size > MAX_COLORS) throw new Error(`Sprite uses ${used.size} colours`);
    return this;
  }
}
