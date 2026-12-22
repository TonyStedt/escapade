import { ROAD, SCREEN_W } from '../core/config';
import type { Framebuffer } from './framebuffer';
import { C } from './palette';

/** Colour and the scanline where it ends. Bands get narrower towards the horizon. */
const BANDS = [
  [C.sky0, 34],
  [C.sky1, 58],
  [C.sky2, 76],
  [C.sky3, 90],
  [C.sky4, 100],
  [C.sky5, 107],
  [C.sky6, ROAD.horizon],
] as const;

export function drawSky(fb: Framebuffer): void {
  let y = 0;
  for (const [color, end] of BANDS) {
    fb.rect(0, y, SCREEN_W, end - y, color);
    y = end;
  }
}
