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
/** Clouds turn a little slower than the hills, which gives the sky depth. */
const CLOUD_PARALLAX = 0.7;
/** Bottom of the cloud layer above the horizon. */
const CLOUD_GAP = 18;

const CLOUDS = paintClouds();

/** What stands on the horizon. All share the colours hillFar, hillNear and hillCap. */
export type HorizonName =
  | 'hills' | 'mesas' | 'dunes' | 'peaks' | 'cloudtops'
  | 'scrub' | 'temples' | 'plain' | 'harbor' | 'vineyards' | 'ranges' | 'downs' | 'skyline' | 'forest';

/**
 * @param heading direction of view in radians
 * @param sunk    how far the horizon layer has sunk out of sight, 0 to 1
 */
export function drawSky(fb: Framebuffer, horizon: number, heading: number, layer: HorizonName, sunk: number): void {
  const base = Math.ceil(horizon);
  const shift = base - ROAD.horizon;
  let y = 0;
  for (const [color, end] of BANDS) {
    fb.rect(0, y, SCREEN_W, end + shift - y, color);
    y = Math.max(0, end + shift);
  }
  const turn = heading * ROAD.nearZ;
  fb.layer(CLOUDS, turn * CLOUD_PARALLAX, base - CLOUD_GAP - CLOUD_H);
  const hills = HORIZONS[layer];
  fb.layer(hills, turn, base - hills.h + Math.round(sunk * hills.h));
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

/** Whole numbers of waves around the panorama, so the layers repeat cleanly. */
const wave = (x: number, n: number, phase: number) => Math.sin((x / PANORAMA) * Math.PI * 2 * n + phase);

/** Two ranges, given by their heights at each column, and how much of the top is capped. */
function paintRanges(h: number, far: (x: number) => number, near: (x: number) => number, cap?: (x: number) => number): Sprite {
  const b = new Bitmap(PANORAMA, h);
  for (let x = 0; x < PANORAMA; x++) {
    const [f, n] = [far(x), near(x)];
    for (let y = 0; y < h; y++) {
      const up = h - y;
      if (up <= n) b.set(x, y, C.hillNear);
      else if (up <= f) b.set(x, y, cap && up > cap(x) ? C.hillCap : C.hillFar);
    }
  }
  return b.finish();
}

/** Flat-topped rocks: heights jump between levels at fixed places. */
function mesaHeights(seed: number, low: number, high: number): (x: number) => number {
  const heights = new Float64Array(PANORAMA).fill(low);
  const rng = new Rng(seed);
  for (let x = 10; x < PANORAMA - 90; x += rng.range(60, 130)) {
    const width = rng.range(26, 74);
    const top = rng.range(low + 4, high);
    // Steep sides with a step of rubble at the foot.
    for (let i = -6; i <= width + 6; i++) {
      const edge = Math.min(i, width - i);
      heights[x + 6 + i] = edge < 0 ? low + (6 + edge) * 0.7 : edge < 2 ? top - 3 : top;
    }
  }
  return (x) => heights[x];
}

/** Sharp mountains: the highest of several cones. */
function peakHeights(seed: number, high: number): (x: number) => number {
  const rng = new Rng(seed);
  const cones = Array.from({ length: 26 }, (_, i) => ({ at: i * 39.4 + rng.range(-12, 12), top: rng.range(high * 0.45, high) }));
  return (x) =>
    Math.max(
      ...cones.map(({ at, top }) => {
        const d = Math.abs(((x - at + PANORAMA * 1.5) % PANORAMA) - PANORAMA / 2);
        return top - d * 0.72 + ((x * 7) % 3) * 0.5;
      }),
      3,
    );
}

/** Things standing on a range at scattered places: `shape` gives the height at an offset from the middle. */
function dotted(seed: number, gap: readonly [number, number], half: number, shape: (dx: number, size: number) => number): (x: number) => number {
  const heights = new Float64Array(PANORAMA);
  const rng = new Rng(seed);
  for (let at = half + 4; at < PANORAMA - half - 4; at += rng.range(gap[0], gap[1])) {
    const size = 0.7 + rng.next() * 0.6;
    for (let dx = -half; dx <= half; dx++) heights[at + dx] = Math.max(heights[at + dx], shape(dx, size));
  }
  return (x) => heights[x];
}

/** Blocks of buildings of random height. */
function cityHeights(seed: number, low: number, high: number): (x: number) => number {
  const heights = new Float64Array(PANORAMA);
  const rng = new Rng(seed);
  for (let x = 0; x < PANORAMA; ) {
    const width = rng.range(7, 19);
    const tall = 0.4 + 0.6 * Math.abs(Math.sin((x / PANORAMA) * Math.PI * 4));
    heights.fill(low + (rng.range(0, high - low) * tall), x, x + width);
    x += width;
  }
  return (x) => heights[x];
}

const rolling = (x: number) => 7 + wave(x, 4, 1) * 4 + wave(x, 9, 3) * 2;
const cypresses = dotted(4, [9, 46], 1, (dx, size) => (dx ? 5 : 8) * size);
/** Columns with a roof on top. */
const temples = dotted(11, [70, 170], 9, (dx) => (Math.abs(dx) > 7 ? 1 : 9 - Math.abs(dx) * 0.4));
const clumps = dotted(7, [12, 70], 5, (dx, size) => Math.sqrt(26 - dx * dx) * size);
const houses = dotted(9, [7, 20], 3, (_, size) => 5 * size);
const firs = (x: number) => 9 + wave(x, 5, 0) * 3 + (3 - Math.abs((x % 7) - 3)) * 1.4 + ((x * 11) % 5) * 0.4;
const lowPeaks = peakHeights(17, 15);

const farPeaks = peakHeights(5, 36);
const peakHeightsLow = peakHeights(12, 27);
const HORIZONS: Record<HorizonName, Sprite> = {
  hills: paintRanges(
    20,
    (x) => 8 + wave(x, 5, 0) * 4 + wave(x, 13, 1) * 3 + wave(x, 31, 2) * 1.5,
    (x) => 2 + wave(x, 4, 2) * 4 + wave(x, 11, 4) * 2 + wave(x, 29, 0),
  ),
  mesas: paintRanges(30, mesaHeights(3, 5, 28), mesaHeights(8, 1, 13)),
  dunes: paintRanges(
    14,
    (x) => 6 + Math.abs(wave(x, 6, 0)) * 6 + wave(x, 17, 1),
    (x) => 1 + Math.abs(wave(x, 9, 1)) * 5,
  ),
  peaks: paintRanges(38, farPeaks, (x) => 5 + wave(x, 9, 0) * 3 + wave(x, 23, 2) * 2, (x) => 19 + ((x * 5) % 7)),
  cloudtops: paintRanges(
    30,
    (x) => Math.max(peakHeightsLow(x), 4 + Math.abs(wave(x, 21, 1)) * 5),
    (x) => 3 + Math.abs(wave(x, 13, 0)) * 5 + Math.abs(wave(x, 31, 2)) * 3,
    (x) => 14 + ((x * 5) % 5),
  ),
  scrub: paintRanges(18, mesaHeights(21, 6, 15), (x) => 2 + wave(x, 7, 0) * 1.5 + clumps(x) * 0.4),
  temples: paintRanges(26, (x) => rolling(x) + 4 + temples(x), (x) => 3 + wave(x, 6, 2) * 2 + cypresses(x)),
  plain: paintRanges(12, (x) => 4 + wave(x, 3, 0) + clumps(x), (x) => 1.5 + wave(x, 5, 1) * 0.6),
  // White houses on the slopes above the bay.
  harbor: paintRanges(
    30,
    (x) => 12 + wave(x, 3, 0) * 7 + houses(x),
    (x) => 3 + wave(x, 5, 1) * 2,
    (x) => (houses(x) ? 12 + wave(x, 3, 0) * 7 : 99),
  ),
  vineyards: paintRanges(24, (x) => rolling(x) + 5 + cypresses((x + 300) % PANORAMA), (x) => 3 + wave(x, 5, 2) * 2 + cypresses(x)),
  ranges: paintRanges(16, lowPeaks, (x) => 1 + Math.abs(wave(x, 7, 0)) * 1.5),
  downs: paintRanges(30, (x) => 15 + wave(x, 5, 0) * 7 + wave(x, 8, 2) * 5, (x) => 7 + wave(x, 6, 1) * 4 + wave(x, 11, 0) * 2),
  skyline: paintRanges(40, cityHeights(4, 8, 38), cityHeights(13, 3, 16)),
  forest: paintRanges(34, peakHeights(23, 33), firs, (x) => 23 + ((x * 5) % 5)),
};
