import { CAR, ROAD, TRAFFIC } from '../core/config';
import { approach } from '../core/input';
import type { Rng } from '../core/rng';
import type { SceneSprite } from '../gfx/scene';
import { VEHICLES, type VehicleType, vehicleView } from '../gfx/vehicles';
import type { RoadView } from '../road/road';
import type { Course } from '../road/course';
import type { Player } from './player';

const TYPES: readonly VehicleType[] = ['bubble', 'wedge', 'notch', 'cruiser', 'truck'];

export interface Vehicle {
  readonly type: VehicleType;
  readonly paint: number;
  /** The speed it likes to keep, in km/h. */
  readonly cruise: number;
  speed: number;
  /** Distance along the road of its middle, in the same count as the player's. */
  z: number;
  x: number;
  /** Where it is heading across the road: the middle of a lane. */
  lane: number;
  /** Frames until it may change lane again. */
  patience: number;
  /** Sideways speed after being hit, in u per frame. */
  shove: number;
  /** Frames left before it can be hit again. */
  immune: number;
  /** Already counted as overtaken. */
  passed: boolean;
  /** Frames spent stuck behind the player. */
  waiting: number;
  /** In front of the camera. */
  inView: boolean;
}

/** What happened to the player this frame. */
export interface TrafficEvents {
  overtakes: number;
}

/** The other cars: they appear at the horizon, keep to lanes and get out of the way. */
export class Traffic {
  readonly vehicles: Vehicle[] = [];
  private pause: number = TRAFFIC.firstSpawn;

  constructor(
    private readonly course: Course,
    private readonly rng: Rng,
  ) {}

  /**
   * Call after the player has moved. Handles contact with the player too.
   * @param solid false lets the player drive through the others, for testing
   */
  update(player: Player, limit: number, solid = true): TrafficEvents {
    this.spawn(player, limit);
    let overtakes = 0;
    for (const v of this.vehicles) {
      const before = v.z - player.previousZ;
      this.drive(v, player);
      const after = v.z - player.carZ;
      if (solid) this.touch(v, player, before, after);
      if (!v.passed && after < 0 && !player.crash) {
        v.passed = true;
        // Cars on the other side of a fork don't count.
        if (Math.abs(v.x - player.x) < TRAFFIC.lost) overtakes++;
      }
    }
    this.remove(player, limit);
    return { overtakes };
  }

  /** Clear the road once the player has finished: everyone ahead drives off, and nobody follows. */
  leave(player: Player): void {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      v.speed = approach(v.speed, CAR.topSpeed.high, TRAFFIC.leaving);
      v.z += v.speed * CAR.distancePerKmh;
      v.x = approach(v.x, v.lane, TRAFFIC.laneRate);
      if (v.z < player.distance || v.z >= this.course.end) this.vehicles.splice(i, 1);
    }
  }

  /** Take away vehicles that are far off, stuck, or coming back into view on a full road. */
  private remove(player: Player, limit: number): void {
    let room = limit - this.vehicles.filter((v) => v.inView).length;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const ahead = v.z - player.carZ;
      const returning = !v.inView && v.z > player.distance;
      if (
        ahead > TRAFFIC.farthest ||
        ahead < -TRAFFIC.behind ||
        v.waiting > TRAFFIC.maxWait ||
        v.z >= this.course.end ||
        this.lost(v) ||
        (returning && room-- <= 0)
      ) {
        this.vehicles.splice(i, 1);
      } else {
        v.inView = v.z > player.distance;
      }
    }
  }

  /** On a road that has ended, after the player took the other one. */
  private lost(v: Vehicle): boolean {
    return Math.abs(v.x - this.course.nearestRoad(v.z, v.x)) > TRAFFIC.lost;
  }

  /** The course's reference line moved: change sideways positions by this much. */
  shift(move: (z: number) => number): void {
    for (const v of this.vehicles) {
      const dx = move(v.z);
      v.x += dx;
      v.lane += dx;
    }
  }

  /** Bring in a vehicle at the horizon, slower than the player so that they will meet. */
  private spawn(player: Player, limit: number): void {
    if (this.pause > 0) this.pause--;
    const fastest = Math.min(TRAFFIC.cruise.max, player.speed - TRAFFIC.minClosing);
    const inView = this.vehicles.filter((v) => v.inView).length;
    if (this.pause > 0 || inView >= limit || fastest < TRAFFIC.cruise.min) return;

    const z = player.carZ + TRAFFIC.spawnAt;
    if (z >= this.course.end) return;
    const free = this.course.lanesAt(z).filter((x) => this.laneFree(x, z, TRAFFIC.spawnGap));
    if (free.length === 0) return;
    const type = this.rng.pick(TYPES);
    const cruise = this.rng.range(TRAFFIC.cruise.min, Math.floor(fastest));
    const x = this.rng.pick(free);
    this.vehicles.push({
      type,
      paint: this.rng.int(VEHICLES[type].paints.length),
      cruise,
      speed: cruise,
      z,
      x,
      lane: x,
      patience: 0,
      shove: 0,
      immune: 0,
      passed: false,
      waiting: 0,
      inView: true,
    });
    this.pause = this.rng.range(TRAFFIC.spawnPause.min, TRAFFIC.spawnPause.max);
  }

  private drive(v: Vehicle, player: Player): void {
    if (v.immune > 0) v.immune--;
    if (v.patience > 0) v.patience--;

    // The road may have become wider or narrower.
    const lanes = this.course.lanesAt(v.z);
    v.lane = lanes.reduce((best, x) => (Math.abs(x - v.lane) < Math.abs(best - v.lane) ? x : best));

    const gap = player.carZ - v.z;
    const inLine = Math.abs(player.x - v.x) < TRAFFIC.inLine;
    const chased = inLine && gap < 0 && -gap < TRAFFIC.asideGap && player.speed > v.speed;
    const behindPlayer = inLine && gap > 0 && gap < TRAFFIC.followGap && player.speed < v.speed + 1;
    const leader = this.leader(v);

    if ((chased || behindPlayer || leader) && v.patience === 0) this.changeLane(v, lanes, player);

    let target = v.cruise;
    if (leader) target = Math.max(TRAFFIC.slowest, Math.min(target, leader.speed));
    // Never drive into the back of the player, even one that is standing still.
    if (behindPlayer) target = Math.min(target, player.speed * Math.min(1, gap / TRAFFIC.stopGap - 0.5));
    v.waiting = behindPlayer && v.speed < TRAFFIC.slowest ? v.waiting + 1 : 0;
    v.speed = approach(v.speed, Math.max(0, target), target < v.speed ? TRAFFIC.brake : TRAFFIC.accel);
    const from = v.z;
    v.z += v.speed * CAR.distancePerKmh;
    const drift = this.course.drift(from, v.z, v.x);
    v.x += drift;
    v.lane += drift;

    if (Math.abs(v.shove) > 0.2) {
      const road = this.course.nearestRoad(v.z, v.x);
      const limit = this.course.edgeAt(v.z);
      v.x = Math.max(road - limit, Math.min(road + limit, v.x + v.shove));
      v.shove *= TRAFFIC.shoveDecay;
    } else {
      v.x = approach(v.x, v.lane, TRAFFIC.laneRate);
    }
  }

  /** The nearest slower vehicle close ahead in the same lane. */
  private leader(v: Vehicle): Vehicle | null {
    let best: Vehicle | null = null;
    for (const o of this.vehicles) {
      const gap = o.z - v.z;
      if (o === v || gap <= 0 || gap > TRAFFIC.followGap || o.speed > v.cruise) continue;
      if (Math.abs(o.x - v.x) > TRAFFIC.inLine && o.lane !== v.lane) continue;
      if (!best || o.z < best.z) best = o;
    }
    return best;
  }

  /** Move one lane over if there is room there. */
  private changeLane(v: Vehicle, lanes: readonly number[], player: Player): void {
    const gap = Math.abs(player.carZ - v.z);
    const options = lanes.filter(
      (x) =>
        x !== v.lane &&
        Math.abs(x - v.lane) < ROAD.lane * 1.5 &&
        this.laneFree(x, v.z, TRAFFIC.laneGap, v) &&
        (Math.abs(x - player.x) > TRAFFIC.inLine || gap > TRAFFIC.asideGap),
    );
    if (options.length === 0) return;
    v.lane = this.rng.pick(options);
    v.patience = TRAFFIC.patience;
  }

  private laneFree(x: number, z: number, gap: number, self?: Vehicle): boolean {
    return this.vehicles.every(
      (o) => o === self || Math.abs(o.z - z) > gap || (Math.abs(o.lane - x) > 1 && Math.abs(o.x - x) > TRAFFIC.inLine),
    );
  }

  /** Contact between a vehicle and the player. `before` and `after` are the gap last frame and now. */
  private touch(v: Vehicle, player: Player, before: number, after: number): void {
    const def = VEHICLES[v.type];
    const front = def.halfLength + TRAFFIC.reachAhead;
    const back = -def.halfLength;
    if (v.immune > 0 || player.crash || after > front || after < back) return;
    if (Math.abs(player.x - v.x) >= def.half + CAR.hitHalf) return;
    const away = Math.sign(player.x - v.x) || (this.rng.int(2) === 0 ? -1 : 1);
    const closing = player.speed - v.speed;
    v.immune = TRAFFIC.immuneFrames;
    v.shove = -away * TRAFFIC.shove;
    if (before > front) {
      // Ran into its back.
      v.speed += Math.max(0, closing) * TRAFFIC.pushOn;
      player.rearEnd(closing, v.speed, away);
    } else if (before >= back) {
      player.skid(away, player.speed * TRAFFIC.swipeSpeed);
    }
  }

  /** Vehicles between two distances. */
  sprites(road: RoadView, from: number, to: number): SceneSprite[] {
    const out: SceneSprite[] = [];
    for (const v of this.vehicles) {
      if (v.z <= from || v.z > to) continue;
      const at = road.place(this.course, v.z, v.x);
      if (!at) continue;
      // Which side shows depends on where the vehicle is as much as where it points.
      const bearing = (at.x - road.centerX) / (at.scale * (v.z - road.cameraZ));
      const drift = this.course.drift(v.z, v.z + 1, v.x);
      const steer = v.shove !== 0 && Math.abs(v.shove) > 0.2 ? v.shove * 0.04 : 0;
      const { sprite, flip, origin } = vehicleView(v.type, v.paint, Math.atan(at.heading + drift) - Math.atan(bearing) + steer);
      out.push({ z: v.z, sprite, at, size: 1, flip, drop: origin });
    }
    return out;
  }
}
