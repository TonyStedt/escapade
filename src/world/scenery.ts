import { FINISH, FORK, ROAD, UNITS_PER_M } from '../core/config';
import { Rng } from '../core/rng';
import type { SceneSprite } from '../gfx/scene';
import { SCENERY, type SceneryDef, type SceneryName } from '../gfx/scenery';
import { forkSign } from '../gfx/signs';
import { type Course, type Leg, VERGE } from '../road/course';
import type { RoadView } from '../road/road';

export interface SceneryObject {
  readonly def: SceneryDef;
  /** Distance along the course, in u. */
  readonly z: number;
  /** From the course's reference line, in u. */
  x: number;
  readonly flip: boolean;
}

/** Something solid in the car's way. */
export interface Hit {
  x: number;
  z: number;
  /** How close the middle of the car can get to it, in u. */
  reach: number;
}

/** Sprites lower than this on screen are not worth drawing. */
const MIN_HEIGHT = 2;

/** The roadside objects of the whole course, sorted into road segments. */
export class Scenery {
  private readonly segments: SceneryObject[][] = [];

  constructor(private readonly course: Course) {}

  /** Place the objects of a stage that was just added to the course. */
  add(leg: Leg): void {
    while (this.segments.length * ROAD.segment < this.course.end) this.segments.push([]);
    // The same stage always looks the same.
    const rng = new Rng();
    if (leg.start > 0) this.put('checkpoint', leg.start + FORK.checkpoint * UNITS_PER_M, 0);
    for (const row of leg.stage.scenery) {
      const names = typeof row.what === 'string' ? [row.what] : row.what;
      const every = row.every ?? Infinity;
      let n = 0;
      for (let at = row.at; at <= (row.to ?? row.at); at += every) {
        const z = leg.start + at * UNITS_PER_M;
        const name = names[n++ % names.length];
        if (row.side === 'median') {
          this.put(name, z, 0, row.flip);
        } else {
          for (const side of row.side === 0 ? [-1, 1] : [row.side]) {
            const gap = row.gap + rng.next() * (row.spread ?? 0);
            this.put(name, z, this.course.outerAt(z, side) + side * (VERGE + gap), row.flip);
          }
        }
        if (every === Infinity) break;
      }
    }
    if (leg.fork !== Infinity) this.addFork(leg, rng);
    else this.addFinish(leg, rng);
    for (let i = leg.start / ROAD.segment; i < this.segments.length; i++) this.segments[i].sort((a, b) => a.z - b.z);
  }

  /** Signs before the fork, and what stands along and between the roads after it. */
  private addFork(leg: Leg, rng: Rng): void {
    const { course } = this;
    const sign = forkSign(leg.stage.id);
    for (const before of FORK.signs) this.putDef(sign, leg.fork - before * UNITS_PER_M, 0, false);
    const nose = leg.fork + FORK.nose * UNITS_PER_M;
    this.put('nose', nose, 0);

    const names = leg.stage.endScenery;
    const step = 22 * UNITS_PER_M;
    let n = 0;
    for (let z = leg.tail + step; z < leg.end - step; z += step) {
      const name = names[n++ % names.length];
      // Room between the rumble strip and the middle of the object.
      const clear = 70 + SCENERY[name].hit;
      for (const side of [-1, 1]) {
        this.put(name, z, course.outerAt(z, side) + side * (VERGE + clear + rng.next() * 60));
      }
      // Between the roads, once there is room for it.
      const inner = z < leg.fork ? 0 : course.secondRoad(z) - course.edgeAt(z) - VERGE;
      if (inner > clear * 3 + 300) for (const side of [-1, 1]) this.put(name, z, side * (inner - clear));
      else if (inner > clear && z > nose + step / 2) this.put(name, z, 0);
    }
  }

  /** The banner over the finish line, the crowd after it, and the stage's scenery behind them. */
  private addFinish(leg: Leg, rng: Rng): void {
    const { course } = this;
    this.put('goal', leg.goal, 0);
    const beside = (name: SceneryName, z: number, gap: number) => {
      for (const side of [-1, 1]) this.put(name, z, course.outerAt(z, side) + side * (VERGE + gap));
    };
    const { to, every, gap } = FINISH.crowd;
    for (let at = 6; at < to; at += every) {
      beside(rng.pick(['crowdA', 'crowdB', 'crowdC'] as const), leg.goal + at * UNITS_PER_M, gap + rng.next() * 14);
    }
    const names = leg.stage.endScenery;
    const step = 20 * UNITS_PER_M;
    let n = 0;
    for (let z = leg.tail + step; z < leg.end - step; z += step) {
      const name = names[n++ % names.length];
      const crowded = z > leg.goal - step && z < leg.goal + to * UNITS_PER_M;
      beside(name, z, (crowded ? 190 : 70) + SCENERY[name].hit + rng.next() * 60);
    }
  }

  private put(name: keyof typeof SCENERY, z: number, x: number, flip?: boolean): void {
    const def: SceneryDef = SCENERY[name];
    this.putDef(def, z, x, flip ?? (def.mirror === true && x < 0));
  }

  private putDef(def: SceneryDef, z: number, x: number, flip: boolean): void {
    this.segments[Math.floor(z / ROAD.segment)]?.push({ def, z, x, flip });
  }

  /** The course's reference line moved around a fork: move the objects there along. */
  shift(leg: Leg, move: (z: number) => number): void {
    // From a little before the fork: nothing earlier can be seen any more.
    for (let i = leg.fork / ROAD.segment - 10; i < leg.end / ROAD.segment; i++) {
      for (const object of this.segments[i]) object.x += move(object.z);
    }
  }

  /** Objects whose foot lies in (from, to], nearest first. */
  private *between(from: number, to: number): Generator<SceneryObject> {
    const last = Math.min(this.segments.length - 1, Math.floor(to / ROAD.segment));
    for (let i = Math.max(0, Math.floor(from / ROAD.segment)); i <= last; i++) {
      for (const object of this.segments[i]) if (object.z > from && object.z <= to) yield object;
    }
  }

  /** What a car can run into between two distances. Something that spans the road is only solid at its legs. */
  *solids(from: number, to: number): Generator<{ x: number; z: number; half: number }> {
    for (const { def, z, x } of this.between(from, to)) {
      if (def.hit === 0) continue;
      for (const foot of def.legs ? [x - def.legs, x + def.legs] : [x]) yield { x: foot, z, half: def.hit };
    }
  }

  /**
   * The first solid object met on the way from one distance to another, if any.
   * @param ignoreZ an object already dealt with
   */
  hitBetween(from: number, to: number, x: number, half: number, ignoreZ: number): Hit | null {
    for (const solid of this.solids(from, to)) {
      const reach = solid.half + half;
      if (solid.z !== ignoreZ && Math.abs(solid.x - x) < reach) return { x: solid.x, z: solid.z, reach };
    }
    return null;
  }

  /**
   * Objects between two distances, as seen from the camera.
   * @param frame drives those that move
   */
  sprites(road: RoadView, from: number, to: number, frame: number): SceneSprite[] {
    const out: SceneSprite[] = [];
    for (const { def, z, x, flip } of this.between(from, to)) {
      const at = road.place(this.course, z, x);
      if (!at || at.scale * def.size * def.sprite.h < MIN_HEIGHT) continue;
      // Neighbours are out of step with each other.
      const sprite = def.frames ? def.frames[((frame >> 4) + Math.round(z / 140)) % def.frames.length] : def.sprite;
      out.push({ z, sprite, at, size: def.size, flip });
    }
    return out;
  }
}
