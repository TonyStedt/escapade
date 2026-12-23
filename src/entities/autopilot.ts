import { CAR } from '../core/config';
import type { Action, Controls } from '../core/input';
import type { Run } from '../game';

/** How the computer drives, in the demo and behind the title. */
const PILOT = {
  /** Looks this many frames ahead for lanes, and for bends that need a lower speed. */
  steerAhead: 2,
  bendAhead: 14,
  /** Bends above this curve need lifting off. */
  liftAbove: 3.2,
  /** Picks its side of a fork from this far away, in u. */
  forkAhead: 9_500,
  /** Goes around vehicles closer than this, in u. */
  dodge: 2_500,
  /** Another lane must be this much better to be worth the change. */
  habit: 60,
  /** After a fork, lanes farther away than this are on the road not taken, in u. */
  otherRoad: 200,
} as const;

/** Drives a run by itself, using the same controls as the player. Call plan() before each update. */
export class Autopilot implements Controls {
  steer = 0;
  accel = 0;
  brake = 0;
  private lane = 0;

  /** @param side which way to go at forks */
  constructor(private readonly side: -1 | 1) {}

  pressed(_action: Action): boolean {
    return false;
  }

  plan(run: Run): void {
    const { player, course } = run;
    const z = player.carZ;
    this.lane = this.chooseLane(run);

    let worst = 0;
    for (let d = 0; d < player.speed * PILOT.bendAhead; d += 120) worst = Math.max(worst, Math.abs(course.curveAt(z + d)));
    const wanted = worst > PILOT.liftAbove ? (CAR.topSpeed.high * PILOT.liftAbove) / worst : Infinity;
    this.accel = player.speed > wanted ? 0 : 1;
    this.brake = player.speed > wanted + 35 ? 0.6 : 0;

    // Enough lock to balance the push of the bend, and a little more to reach the lane.
    const push = (course.curveAt(z + player.speed * PILOT.steerAhead) * CAR.curvePush * player.speed) / CAR.topSpeed.high;
    const correction = clamp((this.lane - player.x) * 0.06, 5);
    const grip = clamp(player.speed / CAR.fullSteerSpeed, 1) || 1;
    const lock = clamp((push + correction) / CAR.steerRate / Math.max(0.1, grip), 1);
    this.steer += clamp(lock - this.steer, 0.07);
  }

  private chooseLane({ player, course, leg, traffic }: Run): number {
    const z = player.carZ;
    const toFork = leg.fork - z;
    let best = this.lane;
    let bestScore = -Infinity;
    for (const x of course.lanesAt(z + player.speed * PILOT.steerAhead)) {
      if (toFork > 0 && toFork < PILOT.forkAhead && Math.sign(x) !== this.side) continue;
      if (toFork <= 0 && Math.abs(x) > PILOT.otherRoad) continue;
      let score = -Math.abs(x - player.x) * 0.3 - Math.abs(x - course.nearestRoad(z, player.x)) * 0.1;
      if (Math.abs(x - this.lane) < 30) score += PILOT.habit;
      for (const v of traffic.vehicles) {
        const ahead = v.z - z;
        const inWay = Math.min(Math.abs(v.x - x), Math.abs(v.lane - x)) < 85;
        if (inWay && ahead > -100 && ahead < PILOT.dodge) score -= PILOT.dodge + 100 - ahead;
      }
      if (score > bestScore) [best, bestScore] = [x, score];
    }
    return best;
  }
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
