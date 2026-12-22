import { CAR, SCREEN_H, SCREEN_W } from '../core/config';
import { approach, type Controls } from '../core/input';
import { CAR_W, carFrame, MAX_TURN } from '../gfx/car';
import type { Framebuffer } from '../gfx/framebuffer';
import { C, LAMP, TREAD } from '../gfx/palette';
import { ROAD_HALF_WIDTH } from '../road/road';

export type Gear = 'low' | 'high';

/** Scanline the tyres stand on (the original puts its car at 221 too). */
const CAR_Y = SCREEN_H - 3;

/** The player's car. Handling is a simple stand-in for the Phase 2 model. */
export class Player {
  /** Position across the road, in u from the centre. */
  x = 0;
  /** Distance driven, in u. */
  distance = 0;
  /** km/h. */
  speed = 0;
  gear: Gear = 'low';
  private steer = 0;
  private braking = false;
  private frame = 0;

  /** Engine revs as a share of the current gear's top speed, 0 to 1. */
  get revs(): number {
    return Math.min(1, this.speed / CAR.topSpeed[this.gear]);
  }

  update(controls: Controls): void {
    this.frame++;
    this.steer = controls.steer;
    this.braking = controls.brake > 0;
    if (controls.pressed('gear')) this.gear = this.gear === 'low' ? 'high' : 'low';

    this.speed = this.nextSpeed(controls);
    this.distance += this.speed * CAR.distancePerKmh;

    const grip = Math.min(1, this.speed / CAR.fullSteerSpeed);
    const limit = ROAD_HALF_WIDTH + CAR.maxStray;
    this.x += this.steer * CAR.steerRate * grip;
    this.x = Math.max(-limit, Math.min(limit, this.x));
  }

  private nextSpeed({ accel, brake }: Controls): number {
    if (brake > 0) return approach(this.speed, 0, CAR.brake * brake);
    // The throttle sets the speed the car settles at, like the original's pedal.
    const top = CAR.topSpeed[this.gear];
    const target = top * accel;
    if (this.speed > top) return approach(this.speed, top, CAR.engineBrake);
    if (this.speed > target) return approach(this.speed, target, CAR.coast);
    const pull = CAR.accel[this.gear] * (1.05 - (this.speed / top) ** 2);
    return approach(this.speed, target, pull);
  }

  draw(fb: Framebuffer): void {
    // Wheels: swap the tread colours faster as the car speeds up.
    const roll = Math.floor(this.distance / 60) % 2;
    fb.palette[C.treadA] = TREAD[roll];
    fb.palette[C.treadB] = TREAD[1 - roll];
    fb.palette[C.lamp] = this.braking ? LAMP.on : LAMP.off;

    const lean = Math.abs(this.steer);
    const turn = this.speed < 1 ? 0 : Math.sign(this.steer) * (lean > 0.75 ? MAX_TURN : lean > 0.25 ? 1 : 0);
    const gust = this.speed > 40 ? (this.frame >> 3) & 1 : 0;
    // A little road vibration at speed.
    const bump = this.speed > 60 && this.frame % 8 < 2 ? 1 : 0;

    const cx = SCREEN_W / 2;
    for (let i = 0; i < 6; i++) {
      const inset = Math.abs(i - 2) * 2;
      fb.span(cx - CAR_W / 2 + 4 + inset, cx + CAR_W / 2 - 4 - inset, CAR_Y - 4 + i, C.carShadow);
    }
    fb.sprite(carFrame(turn, gust), cx, CAR_Y - bump);
  }
}
