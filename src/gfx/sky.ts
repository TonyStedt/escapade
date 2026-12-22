import { ROAD, SCREEN_W } from '../core/config';
import { Rng } from '../core/rng';
import { Bitmap, type Sprite } from './bitmap';
import type { Framebuffer } from './framebuffer';
import { C } from './palette';

/** Colour and the scanline where it ends on level road. Narrower towards the horizon. */
const BANDS = [
  [C.sky0, 34],
  [C.sky1, 58],
  [C.sky2, 76],
  [C.sky3, 90],
  [C.sky4, 100],
  [C.sky5, 107],
  [C.sky6, ROAD.horizon],
] as const;

/** Width of the background layers. A full turn is about 1005 px at this field of view. */
const PANORAMA = 1024;
const CLOUD_H = 44;
const HILL_H = 20;
/** Clouds turn a little slower than the hills, which gives the sky depth. */
const CLOUD_PARALLAX = 0.7;
/** Bottom of the cloud layer above the horizon. */
const CLOUD_GAP = 18;

const CLOUDS = paintClouds();
const HILLS = paintHills();

/** @param heading direction of view in radians */
export function drawSky(fb: Framebuffer, horizon: number, heading: number): void {
  const base = Math.ceil(horizon);
  const shift = base - ROAD.horizon;
  let y = 0;
  for (const [color, end] of BANDS) {
    fb.rect(0, y, SCREEN_W, end + shift - y, color);
    y = Math.max(0, end + shift);
  }
  const turn = heading * ROAD.nearZ;
  fb.layer(CLOUDS, turn * CLOUD_PARALLAX, base - CLOUD_GAP - CLOUD_H);
  fb.layer(HILLS, turn, base - HILL_H);
}

/** Flat-bottomed cumulus clouds, scattered with a fixed seed. */
function paintClouds(): Sprite {
  const b = new Bitmap(PANORAMA, CLOUD_H);
  const rng = new Rng();
  for (let x = 30; x < PANORAMA - 80; x += rng.range(70, 130)) {
    const width = rng.range(24, 64);
    const floor = rng.range(16, CLOUD_H - 2);
    const puffs = Math.ceil(width / 9);
    for (const [color, drop] of [[C.cloudShade, 0], [C.cloud, -2]] as const) {
      const shape = new Rng(x);
      for (let i = 0; i <= puffs; i++) {
        const t = i / puffs;
        const r = 3 + Math.sin(t * Math.PI) * shape.range(5, 9);
        b.ellipse(x + t * width, floor + drop, r * 1.3, r, color);
      }
    }
    // Cut the base off flat.
    for (let y = floor + 1; y < CLOUD_H; y++) {
      for (let px = x - 14; px < x + width + 14; px++) b.set(px, y, 0);
    }
  }
  return b.finish();
}

/** Two ranges of distant hills. Whole numbers of waves, so the layer repeats cleanly. */
function paintHills(): Sprite {
  const b = new Bitmap(PANORAMA, HILL_H);
  const wave = (x: number, n: number, phase: number) => Math.sin((x / PANORAMA) * Math.PI * 2 * n + phase);
  for (let x = 0; x < PANORAMA; x++) {
    const far = 8 + wave(x, 5, 0) * 4 + wave(x, 13, 1) * 3 + wave(x, 31, 2) * 1.5;
    const near = 2 + wave(x, 4, 2) * 4 + wave(x, 11, 4) * 2 + wave(x, 29, 0);
    for (let y = 0; y < HILL_H; y++) {
      const up = HILL_H - y;
      if (up <= near) b.set(x, y, C.hillNear);
      else if (up <= far) b.set(x, y, C.hillFar);
    }
  }
  return b.finish();
}
