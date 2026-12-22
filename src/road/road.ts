import { ROAD, SCREEN_H, SCREEN_W } from '../core/config';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';
import type { Track } from './track';

const FOCAL = ROAD.nearZ;
/** Nearest distance drawn, in u. Anything closer is below the screen. */
const NEAR = 50;

/** Where something standing on the road or beside it appears on screen. */
export interface Placed {
  /** Screen position of its foot. */
  x: number;
  y: number;
  /** Screen pixels per u. */
  scale: number;
  /** Direction of the road there, seen from the camera: sideways u per u ahead. */
  heading: number;
  /** Rows from here down are hidden behind nearer ground. */
  clip: number;
}

/** Edge line to the outer edge of the rumble strip, in u. */
export const VERGE = ROAD.shoulder + ROAD.rumble;

/** True for the first `on` units of every `period`. */
function repeats(z: number, on: number, period: number): boolean {
  return ((z % period) + period) % period < on;
}

/**
 * The road as seen from the camera. `project` works out which bit of road each
 * scanline shows, walking from near to far so that crests hide what is behind
 * them. `draw` then paints the scanlines.
 */
export class RoadView {
  /** Scanline of the horizon. Moves as the camera tilts on slopes. */
  horizon: number = ROAD.horizon;
  /** Topmost scanline that shows ground. */
  top = SCREEN_H;

  // Per scanline: distance ahead, the road's sideways offset and its edge, in u.
  private readonly depth = new Float64Array(SCREEN_H);
  private readonly offset = new Float64Array(SCREEN_H);
  private readonly edge = new Float64Array(SCREEN_H);
  // Per segment ahead: start, sideways offset, heading, height, and the topmost
  // row covered by nearer ground.
  private readonly segments = Array.from({ length: ROAD.drawSegments + 1 }, () => ({
    start: 0,
    x: 0,
    heading: 0,
    height: 0,
    clip: SCREEN_H,
  }));
  /** Screen column straight ahead of the camera. */
  readonly centerX = SCREEN_W / 2;
  private distance = 0;
  private cameraX = 0;

  /** Distance along the road of the camera. */
  get cameraZ(): number {
    return this.distance;
  }

  /**
   * @param distance how far the camera has travelled, in u
   * @param cameraX  camera position across the road, in u from the centre
   */
  project(track: Track, distance: number, cameraX: number): void {
    this.distance = distance;
    this.cameraX = cameraX;
    this.horizon = ROAD.horizon + pitchAt(track, distance) * FOCAL;
    this.top = SCREEN_H;

    // Everything is relative to the camera: sideways offset, heading and height.
    let x = 0;
    let heading = 0;
    let height = 0;
    let z = distance;
    for (const segment of this.segments) {
      const end = (Math.floor(z / ROAD.segment) + 1) * ROAD.segment;
      const length = end - z;
      const bend = track.bendAt(z);
      const slope = track.slopeAt(z);
      const near = Math.max(z - distance, NEAR);
      const far = end - distance;
      segment.start = z;
      segment.x = x;
      segment.heading = heading;
      segment.height = height;
      segment.clip = this.top;
      if (far > near) {
        const start = z - distance;
        const y0 = this.screenY(near, height + slope * (near - start));
        const y1 = this.screenY(far, height + slope * length);
        // Rows whose centre is between the two ends and not hidden by nearer road.
        const first = Math.max(0, Math.ceil(y1 - 0.5));
        for (let y = Math.min(this.top, Math.ceil(y0 - 0.5)) - 1; y >= first; y--) {
          // Along a plane, the inverse of the distance is linear on screen.
          const t = (y + 0.5 - y0) / (y1 - y0);
          const depth = 1 / (1 / near + t * (1 / far - 1 / near));
          const d = depth - start;
          this.depth[y] = depth;
          this.offset[y] = x + heading * d + (bend * d * d) / 2;
          this.edge[y] = track.edgeAt(z);
          this.top = y;
        }
      }
      x += heading * length + (bend * length * length) / 2;
      heading += bend * length;
      height += slope * length;
      z = end;
    }
  }

  /**
   * Find the screen position of a point beside the road.
   * @param z distance along the road, in the same count as the camera's
   * @param x u from the centre of the road
   */
  place(track: Track, z: number, x: number): Placed | null {
    const depth = z - this.distance;
    const segment = this.segments[Math.floor(z / ROAD.segment) - Math.floor(this.distance / ROAD.segment)];
    if (!segment || depth < NEAR) return null;
    const d = z - segment.start;
    const offset = segment.x + segment.heading * d + (track.bendAt(z) * d * d) / 2;
    const scale = FOCAL / depth;
    return {
      x: SCREEN_W / 2 + (offset + x - this.cameraX) * scale,
      y: this.screenY(depth, segment.height + track.slopeAt(z) * d),
      scale,
      heading: segment.heading + track.bendAt(z) * d,
      clip: segment.clip,
    };
  }

  draw(fb: Framebuffer, track: Track): void {
    // Beyond a crest there may be a gap up to the horizon: fill it as far ground.
    for (let y = Math.max(0, Math.ceil(this.horizon)); y < this.top; y++) {
      fb.span(0, SCREEN_W, y, C.groundFar);
      if (this.top < SCREEN_H) this.drawSea(fb, track, y, this.top, true);
    }
    for (let y = this.top; y < SCREEN_H; y++) this.drawLine(fb, track, y);
  }

  private screenY(depth: number, height: number): number {
    return this.horizon + ((ROAD.cameraHeight - height) * FOCAL) / depth;
  }

  private drawLine(fb: Framebuffer, track: Track, y: number): void {
    const depth = this.depth[y];
    const edge = this.edge[y];
    const z = this.distance + depth;
    const s = FOCAL / depth;
    // Road length covered by this scanline. Once a pattern is finer than about
    // two scanlines it would shimmer, so it is replaced by its average colour.
    const step = Math.abs(depth - this.depth[y + 1 < SCREEN_H ? y + 1 : y - 1]);
    const plain = step * 2 > ROAD.band;
    const light = repeats(z, ROAD.band, ROAD.band * 2);

    const center = SCREEN_W / 2 + (this.offset[y] - this.cameraX) * s;
    const strip = (from: number, to: number, color: number) =>
      fb.span(center + from * s, center + to * s, y, color);

    fb.span(0, SCREEN_W, y, plain ? C.groundFar : light ? C.groundA : C.groundB);
    this.drawSea(fb, track, y, y, plain);

    const rumble =
      step * 2 > ROAD.rumbleBand
        ? C.rumbleFar
        : repeats(z, ROAD.rumbleBand, ROAD.rumbleBand * 2)
          ? C.rumbleA
          : C.rumbleB;
    const paved = edge + ROAD.shoulder;
    strip(-edge - VERGE, edge + VERGE, rumble);
    strip(-paved, paved, plain ? C.roadFar : light ? C.roadA : C.roadB);

    strip(-edge - ROAD.edgeLine, -edge, C.roadLine);
    strip(edge, edge + ROAD.edgeLine, C.roadLine);
    if (!plain && repeats(z, ROAD.dash, ROAD.dashPeriod)) {
      // Counted from the left, so extra lanes open up on the right.
      for (let x = -edge + ROAD.lane; x < edge - ROAD.lane / 2; x += ROAD.lane) {
        strip(x - ROAD.laneLine / 2, x + ROAD.laneLine / 2, C.roadLine);
      }
    }
  }

  /** Water on scanline y, laid out as on scanline `from`. */
  private drawSea(fb: Framebuffer, track: Track, y: number, from: number, plain: boolean): void {
    const sea = track.stage.sea;
    if (!sea) return;
    const z = this.distance + this.depth[from];
    const s = FOCAL / this.depth[from];
    const center = SCREEN_W / 2 + (this.offset[from] - this.cameraX) * s;
    // An uneven waterline.
    const wave = Math.sin(z / 900) * 40 + Math.sin(z / 370) * 18;
    const fill = (at: number, color: number) => {
      const x = center + sea.side * (at + wave) * s;
      if (sea.side < 0) fb.span(0, x, y, color);
      else fb.span(x, SCREEN_W, y, color);
    };
    if (!plain) {
      fill(sea.from - 70, C.wetSand);
      fill(sea.from, C.foam);
    }
    const light = repeats(z, ROAD.band, ROAD.band * 2);
    fill(sea.from + 24, plain ? C.seaFar : light ? C.seaA : C.seaB);
  }
}

/** Camera tilt at a distance, blended between segments so the view doesn't step. */
function pitchAt(track: Track, distance: number): number {
  const t = distance / ROAD.segment - 0.5;
  const i = Math.floor(t);
  const a = track.slopeAt((i + 0.5) * ROAD.segment);
  const b = track.slopeAt((i + 1.5) * ROAD.segment);
  return (a + (b - a) * (t - i)) * ROAD.cameraPitch;
}
