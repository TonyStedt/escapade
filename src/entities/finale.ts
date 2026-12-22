import { CAR, FINISH, FPS, SCREEN_W } from '../core/config';
import type { Action, Controls } from '../core/input';
import { SCORES } from '../core/scores';
import { emptyCar } from '../gfx/car';
import { CAR_Y, drawShadow } from '../gfx/effects';
import type { Framebuffer } from '../gfx/framebuffer';
import type { SceneSprite } from '../gfx/scene';
import type { Course } from '../road/course';
import type { RoadView } from '../road/road';
import { ENDINGS, type GoalName, tableau } from './endings';
import type { Player } from './player';

const TENTH = FPS / 10;

/** Everything after the finish line: the car parks itself, the bonus is counted, the ending plays. */
export class Finale {
  /** Steers and brakes in place of the player. */
  private readonly valet: Valet;
  /** Points for the time left, as counted so far. */
  bonus = 0;
  /** Time left still to be counted, in tenths of a second. */
  tenths: number;
  /** Frames since the car stopped and the count ended. */
  private scene = -1;

  constructor(
    readonly goal: GoalName,
    private readonly player: Player,
    /** Where to stop, as a distance of the car along the course. */
    private readonly stopZ: number,
    clock: number,
  ) {
    this.tenths = Math.floor(clock / TENTH);
    this.valet = new Valet(player, stopZ);
  }

  /** The controls for this frame. */
  get controls(): Controls {
    this.valet.plan();
    return this.valet;
  }

  /** The scene is on, so the player may move on. */
  get playing(): boolean {
    return this.act >= 0;
  }

  get counted(): boolean {
    return this.tenths === 0;
  }

  get over(): boolean {
    return this.scene >= ENDINGS[this.goal].length;
  }

  /** The camera moves this far to the right for the scene, in u. */
  get pan(): number {
    const t = Math.min(1, Math.max(0, this.scene / FINISH.panFrames));
    return FINISH.pan * t * t * (3 - 2 * t);
  }

  /** @returns points earned this frame */
  update(): number {
    const { player } = this;
    if (this.scene >= 0) this.scene++;
    else if (this.counted && !player.crash && player.speed === 0 && player.carZ > this.stopZ - 60) this.scene = 0;
    // Counting starts once the car is well under way to its place.
    if (this.tenths === 0 || (player.speed > FINISH.countBelow && !player.crash)) return 0;
    const step = Math.min(this.tenths, FINISH.countStep);
    this.tenths -= step;
    const points = step * SCORES.bonusPerTenth;
    this.bonus += points;
    return points;
  }

  /** Frame of the ending. Below 0 it has not begun. */
  get act(): number {
    return this.scene - FINISH.panFrames;
  }

  sprites(road: RoadView, course: Course): SceneSprite[] {
    if (this.act < 0) return [];
    const out: SceneSprite[] = [];
    for (const { sprite, x, ahead, up, size, flip } of tableau(this.goal, this.act).props) {
      const z = this.player.carZ + ahead;
      const at = road.place(course, z, this.player.x + x);
      if (at) out.push({ z, sprite, at, size, flip, drop: -up / size });
    }
    return out;
  }

  /** The parked car. Before the scene it still looks as the player left it. */
  drawCar(fb: Framebuffer): void {
    const { car, shake } = this.act < 0 ? { car: 'occupied', shake: 0 } : tableau(this.goal, this.act);
    if (car === 'gone') return;
    const cx = SCREEN_W / 2 - this.pan;
    if (car === 'occupied') {
      this.player.draw(fb, cx + shake);
      return;
    }
    drawShadow(fb, cx);
    // Without wheels it sits on its belly.
    const sunk = car === 'wreck' ? 9 : 0;
    fb.sprite(emptyCar(), cx + shake, CAR_Y + sunk, 1, false, CAR_Y + 1);
  }

  overlay(fb: Framebuffer): void {
    if (this.act >= 0) ENDINGS[this.goal].overlay?.(fb, this.act);
  }
}

/** Drives the car to a spot on the road and stops there. */
class Valet implements Controls {
  steer = 0;
  accel = 0;
  brake = 0;

  constructor(
    private readonly player: Player,
    private readonly stopZ: number,
  ) {}

  /** Set wheel and pedals for this frame. */
  plan(): void {
    const { player } = this;
    const left = this.stopZ - player.carZ;
    this.steer = Math.max(-0.7, Math.min(0.7, (player.roadX - player.x) * 0.012));
    // The speed from which steady braking ends exactly at the spot.
    const wanted = left < 4 ? 0 : Math.sqrt((2 * FINISH.braking * left) / CAR.distancePerKmh);
    this.brake = player.speed > wanted + 30 ? 0.9 : player.speed > wanted ? 0.6 : 0;
    this.accel = player.speed < wanted - 6 ? Math.min(1, (wanted + 4) / CAR.topSpeed[player.gear]) : 0;
  }

  pressed(action: Action): boolean {
    return action === 'gear' && !this.player.autoGear && this.player.gear === 'high' && this.player.speed < 110;
  }
}
