import { ROAD, SCREEN_H, SCREEN_W } from '../core/config';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';

const ROWS = SCREEN_H - ROAD.horizon;

/** Half widths from the centre line, in u. */
const EDGE_LINE = (ROAD.lanes * ROAD.lane) / 2;
const PAVED = EDGE_LINE + ROAD.shoulder;
/** Centre of the road to the outer edge of the rumble strip. */
export const ROAD_HALF_WIDTH = PAVED + ROAD.rumble;

/** Size of things on scanline y relative to the bottom scanline, 0 to 1. */
export function scaleAt(y: number): number {
  return (y + 1 - ROAD.horizon) / ROWS;
}

/** True for the first `on` units of every `period`. */
function repeats(z: number, on: number, period: number): boolean {
  return ((z % period) + period) % period < on;
}

/**
 * Draws a flat, straight road one scanline at a time.
 * @param distance how far the camera has travelled, in u
 * @param cameraX  camera position across the road, in u from the centre
 */
export function drawRoad(fb: Framebuffer, distance: number, cameraX: number): void {
  for (let y = ROAD.horizon; y < SCREEN_H; y++) {
    const s = scaleAt(y);
    const depth = ROAD.nearZ / s;
    const z = distance + depth;
    // Road length covered by this scanline. Once a pattern is finer than about
    // two scanlines it would shimmer, so it is replaced by its average colour.
    const step = depth / (s * ROWS);
    const plain = step * 2 > ROAD.band;
    const light = repeats(z, ROAD.band, ROAD.band * 2);

    const center = SCREEN_W / 2 - cameraX * s;
    const strip = (from: number, to: number, color: number) =>
      fb.span(center + from * s, center + to * s, y, color);

    fb.span(0, SCREEN_W, y, plain ? C.groundFar : light ? C.groundA : C.groundB);

    const rumble =
      step * 2 > ROAD.rumbleBand
        ? C.rumbleFar
        : repeats(z, ROAD.rumbleBand, ROAD.rumbleBand * 2)
          ? C.rumbleA
          : C.rumbleB;
    strip(-ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, rumble);
    strip(-PAVED, PAVED, plain ? C.roadFar : light ? C.roadA : C.roadB);

    strip(-EDGE_LINE - ROAD.edgeLine, -EDGE_LINE, C.roadLine);
    strip(EDGE_LINE, EDGE_LINE + ROAD.edgeLine, C.roadLine);
    if (!plain && repeats(z, ROAD.dash, ROAD.dashPeriod)) {
      for (let lane = 1; lane < ROAD.lanes; lane++) {
        const x = -EDGE_LINE + lane * ROAD.lane;
        strip(x - ROAD.laneLine / 2, x + ROAD.laneLine / 2, C.roadLine);
      }
    }
  }
}
