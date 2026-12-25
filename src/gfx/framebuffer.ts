import { SCREEN_H, SCREEN_W, TILE } from '../core/config';
import type { Sprite } from './bitmap';
import { GLYPHS } from './font';
import { C, createPalette } from './palette';

/**
 * The 320x224 screen as palette indices. Everything is drawn here; Display
 * converts it to RGBA once per frame. All drawing is clipped to the screen.
 */
export class Framebuffer {
  readonly pixels = new Uint8Array(SCREEN_W * SCREEN_H);
  readonly palette = createPalette();
  /** 0 is black, 1 is normal. For fades between screens. */
  brightness = 1;

  /** Horizontal run on row y from x0 up to, not including, x1. */
  span(x0: number, x1: number, y: number, color: number): void {
    const a = Math.max(0, Math.round(x0));
    const b = Math.min(SCREEN_W, Math.round(x1));
    if (a < b && y >= 0 && y < SCREEN_H) this.pixels.fill(color, y * SCREEN_W + a, y * SCREEN_W + b);
  }

  rect(x: number, y: number, w: number, h: number, color: number): void {
    const top = Math.round(y);
    for (let i = 0; i < h; i++) this.span(x, x + w, top + i, color);
  }

  /** @param clip rows from here down are not drawn */
  line(x0: number, y0: number, x1: number, y1: number, color: number, clip = SCREEN_H): void {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      if (y < clip) this.span(x, x + 1, y, color);
    }
  }

  /**
   * Draw a sprite with its bottom centre at (x, y), nearest-neighbour scaled.
   * @param clip rows from here down are not drawn
   */
  sprite(s: Sprite, x: number, y: number, scale = 1, flip = false, clip = SCREEN_H): void {
    const w = Math.round(s.w * scale);
    const h = Math.round(s.h * scale);
    if (w < 1 || h < 1) return;
    const left = Math.round(x - w / 2);
    const top = Math.round(y) - h;
    const x0 = Math.max(0, -left);
    const x1 = Math.min(w, SCREEN_W - left);
    const y1 = Math.min(h, SCREEN_H - top, clip - top);
    for (let dy = Math.max(0, -top); dy < y1; dy++) {
      const src = Math.floor((dy * s.h) / h) * s.w;
      const dst = (top + dy) * SCREEN_W + left;
      for (let dx = x0; dx < x1; dx++) {
        const sx = Math.floor((dx * s.w) / w);
        const color = s.data[src + (flip ? s.w - 1 - sx : sx)];
        if (color !== 0) this.pixels[dst + dx] = color;
      }
    }
  }

  /** Draw a full-width layer that repeats sideways, starting `offset` pixels into it. */
  layer(s: Sprite, offset: number, top: number): void {
    const start = ((Math.floor(offset) % s.w) + s.w) % s.w;
    for (let sy = Math.max(0, -top); sy < s.h && top + sy < SCREEN_H; sy++) {
      const src = sy * s.w;
      const dst = (top + sy) * SCREEN_W;
      for (let x = 0; x < SCREEN_W; x++) {
        const color = s.data[src + ((start + x) % s.w)];
        if (color !== 0) this.pixels[dst + x] = color;
      }
    }
  }

  /** Text with its top-left at (x, y) and a drop shadow, at an integer scale. */
  text(text: string, x: number, y: number, color: number, scale = 1): void {
    this.glyphs(text, x + scale, y + scale, C.textShadow, scale);
    this.glyphs(text, x, y, color, scale);
  }

  /** Text whose last character ends at x. */
  textRight(text: string, x: number, y: number, color: number, scale = 1): void {
    this.text(text, x - text.length * TILE * scale, y, color, scale);
  }

  textCentered(text: string, y: number, color: number, scale = 1): void {
    this.text(text, Math.floor((SCREEN_W - text.length * TILE * scale) / 2), y, color, scale);
  }

  private glyphs(text: string, x: number, y: number, color: number, scale: number): void {
    for (let i = 0; i < text.length; i++) {
      const rows = GLYPHS[text[i].toUpperCase()];
      if (!rows) continue;
      rows.forEach((row, gy) => {
        for (let gx = 0; gx < row.length; gx++) {
          if (row[gx] !== '#') continue;
          this.rect(x + (i * TILE + gx) * scale, y + gy * scale, scale, scale, color);
        }
      });
    }
  }
}
