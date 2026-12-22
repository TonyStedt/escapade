import { ROAD, UNITS_PER_M } from '../core/config';
import { Rng } from '../core/rng';
import type { Framebuffer } from '../gfx/framebuffer';
import { SCENERY, type SceneryDef } from '../gfx/scenery';
import type { Placed, RoadView } from '../road/road';
import { VERGE } from '../road/road';
import type { Track } from '../road/track';

export interface SceneryObject {
  readonly def: SceneryDef;
  /** Distance from the start of the stage, in u. */
  readonly z: number;
  /** From the centre of the road, in u. */
  readonly x: number;
  readonly flip: boolean;
}

/** Something solid in the car's way. */
export interface Hit {
  x: number;
  z: number;
  /** How close the middle of the car can get to it, in u. */
  reach: number;
}

/** Sprites on screen at once, like the original hardware. The nearest ones win. */
const MAX_SPRITES = 128;
/** Sprites lower than this on screen are not worth drawing. */
const MIN_HEIGHT = 2;

/** A stage's roadside objects, sorted into track segments. */
export class Scenery {
  private readonly segments: SceneryObject[][];

  constructor(private readonly track: Track) {
    this.segments = Array.from({ length: track.count }, () => []);
    const rng = new Rng();
    for (const row of track.stage.scenery) {
      const names = typeof row.what === 'string' ? [row.what] : row.what;
      const every = row.every ?? Infinity;
      let n = 0;
      for (let at = row.at; at <= (row.to ?? row.at); at += every) {
        for (const side of row.side === 0 ? [-1, 1] : [row.side]) {
          const def = SCENERY[names[n % names.length]];
          const z = (at * UNITS_PER_M) % track.length;
          const gap = row.gap + rng.next() * (row.spread ?? 0);
          const x = side * (track.edgeAt(z) + VERGE + gap);
          this.segments[Math.floor(z / ROAD.segment)].push({ def, z, x, flip: row.flip ?? (def.mirror === true && side < 0) });
        }
        n++;
        if (every === Infinity) break;
      }
    }
    for (const list of this.segments) list.sort((a, b) => a.z - b.z);
  }

  /** Objects whose foot lies in (from, to], nearest first. */
  *between(from: number, to: number): Generator<{ object: SceneryObject; z: number }> {
    const { count, length } = this.track;
    for (let i = Math.floor(from / ROAD.segment); i <= Math.floor(to / ROAD.segment); i++) {
      const lap = Math.floor(i / count) * length;
      for (const object of this.segments[((i % count) + count) % count]) {
        const z = lap + object.z;
        if (z > from && z <= to) yield { object, z };
      }
    }
  }

  /**
   * The first solid object met on the way from one distance to another, if any.
   * @param ignoreZ an object already dealt with
   */
  hitBetween(from: number, to: number, x: number, half: number, ignoreZ: number): Hit | null {
    for (const { object, z } of this.between(from, to)) {
      const reach = object.def.hit + half;
      if (object.def.hit > 0 && z !== ignoreZ && Math.abs(object.x - x) < reach) return { x: object.x, z, reach };
    }
    return null;
  }

  /** Draw the objects between two distances, far to near. */
  draw(fb: Framebuffer, road: RoadView, from: number, to: number): void {
    const visible: { object: SceneryObject; at: Placed }[] = [];
    for (const { object, z } of this.between(from, to)) {
      const at = road.place(this.track, z, object.x);
      if (!at || at.scale * object.def.size * object.def.sprite.h < MIN_HEIGHT) continue;
      visible.push({ object, at });
      if (visible.length === MAX_SPRITES) break;
    }
    for (const { object, at } of visible.reverse()) {
      fb.sprite(object.def.sprite, at.x, at.y, at.scale * object.def.size, object.flip, at.clip);
    }
  }
}
