import { CAR, PULL, ROAD, SCREEN_H, SCREEN_W } from '../core/config';
import { approach, type Controls } from '../core/input';
import { CAR_W, carFrame, MAX_TURN } from '../gfx/car';
import { puffFrame, type Puff } from '../gfx/effects';
import type { Framebuffer } from '../gfx/framebuffer';
import { C, LAMP, TREAD } from '../gfx/palette';
import { VERGE } from '../road/road';
import type { Track } from '../road/track';

export type Gear = 'low' | 'high';

/** Scanline the tyres stand on (the original puts its car at 221 too). */
const CAR_Y = SCREEN_H - 3;
const FULL_BRAKE = CAR.brake.length - 1;
/** Slope, as seen from the tilted camera, that switches to the uphill/downhill frames. */
const TILT_SLOPE = 0.02;
/** Offsets that shake the car when it runs off the road. */
const SHAKE = [0, 1, -1, 0, 2, 0, -1, 1] as const;

/** The player's car: engine, gears, steering and grip. */
export class Player {
  /** Position across the road, in u from the centre. */
  x = 0;
  /** Distance driven, in u. */
  distance = 0;
  /** Direction the road has turned since the start, in radians. */
  heading = 0;
  /** km/h. */
  speed = 0;
  gear: Gear = 'low';
  autoGear = false;
  /** Wheels off the road, per side. */
  leftOff = false;
  rightOff = false;
  /** Tyres sliding in a curve. */
  slipping = false;

  private steer = 0;
  /** Index into CAR.brake, or -1 when not braking. */
  private brakeLevel = -1;
  /** Speed at full revs. Slides from one gear's top speed to the other's. */
  private ratio: number = CAR.topSpeed.low;
  private shiftTimer = 0;
  private spinTimer = 0;
  private launching = false;
  private tilt = 0;
  private frame = 0;

  /** Engine revs, 0 to 1. Can go past 1 just after changing down. */
  get revs(): number {
    return this.speed / this.ratio;
  }

  get offRoad(): boolean {
    return this.leftOff || this.rightOff;
  }

  update(controls: Controls, track: Track): void {
    this.frame++;
    this.steer = controls.steer;
    this.brakeLevel = controls.brake > 0 ? Math.min(FULL_BRAKE, Math.floor(controls.brake * CAR.brake.length)) : -1;

    this.changeGear(controls);
    this.drive(controls.accel);
    const travelled = this.speed * CAR.distancePerKmh;
    this.distance += travelled;
    this.heading += track.bendAt(this.distance) * travelled;
    this.corner(track);
  }

  private changeGear(controls: Controls): void {
    if (controls.pressed('auto')) this.autoGear = !this.autoGear;
    let next = this.gear;
    if (this.autoGear) {
      if (this.speed > CAR.autoUp) next = 'high';
      else if (this.speed < CAR.autoDown) next = 'low';
    } else if (controls.pressed('gear')) {
      next = this.gear === 'low' ? 'high' : 'low';
    }
    if (next !== this.gear) {
      this.gear = next;
      this.shiftTimer = CAR.shiftFrames;
      if (this.revs >= CAR.spinRevs && controls.accel >= CAR.spinThrottle) {
        this.spinTimer = CAR.spinFrames + CAR.shiftFrames;
      }
    }
  }

  /** Throttle, engine and brakes: sets the new speed. */
  private drive(throttle: number): void {
    const { low, high } = CAR.topSpeed;
    if (this.shiftTimer > 0) this.shiftTimer--;
    else {
      const frames = this.gear === 'high' ? CAR.ratioFrames.up : CAR.ratioFrames.down;
      this.ratio = approach(this.ratio, CAR.topSpeed[this.gear], (high - low) / frames);
    }
    if (this.spinTimer > 0) this.spinTimer--;

    // The pedal sets the revs the engine settles at, like in the original.
    let demand = throttle;
    if (this.offRoad) {
      const both = this.leftOff && this.rightOff;
      demand *= Math.min(1, CAR.offRoadThrottle[this.gear] * (both ? 1 : CAR.oneWheel));
    }
    this.launching = this.gear === 'low' && this.speed < 80 && throttle >= CAR.spinThrottle && this.brakeLevel < 0;

    if (this.brakeLevel >= 0) {
      this.speed = approach(this.speed, 0, CAR.coast + CAR.brake[this.brakeLevel]);
    } else if (this.revs > demand) {
      this.speed = approach(this.speed, demand * this.ratio, CAR.coast);
    } else if (this.shiftTimer === 0) {
      const boost = this.speed < CAR.launchSpeed ? 2 : 1;
      const grip = this.spinTimer > 0 ? CAR.spinGrip : 1;
      const pull = CAR.accel[this.gear] * pullAt(this.revs) * boost * grip;
      this.speed = approach(this.speed, demand * this.ratio, pull);
    }
  }

  /** Steering against the outward push of the curve, and which wheels are on the road. */
  private corner(track: Track): void {
    // The car is drawn a little ahead of the camera.
    const at = this.distance + ROAD.nearZ;
    const curve = track.curveAt(at);
    const grip = Math.min(1, this.speed / CAR.fullSteerSpeed);
    const push = curve * CAR.curvePush * (this.speed / CAR.topSpeed.high);
    this.x += this.steer * CAR.steerRate * grip - push;

    const verge = track.edgeAt(at) + VERGE;
    const limit = verge + CAR.maxStray;
    this.x = Math.max(-limit, Math.min(limit, this.x));
    this.leftOff = Math.abs(this.x - CAR.wheelX) > verge;
    this.rightOff = Math.abs(this.x + CAR.wheelX) > verge;

    this.slipping =
      !this.offRoad &&
      this.speed > CAR.slipSpeed &&
      Math.abs(this.steer) >= CAR.slipSteer &&
      Math.abs(curve) > 0.5;

    const seen = track.slopeAt(at) * (1 - ROAD.cameraPitch);
    this.tilt = seen > TILT_SLOPE ? 1 : seen < -TILT_SLOPE ? -1 : 0;
  }

  draw(fb: Framebuffer): void {
    // Wheels: swap the tread colours faster as the car speeds up.
    const roll = Math.floor(this.distance / 60) % 2;
    fb.palette[C.treadA] = TREAD[roll];
    fb.palette[C.treadB] = TREAD[1 - roll];
    fb.palette[C.lamp] = this.brakeLevel >= 0 ? LAMP.on : LAMP.off;

    const lean = Math.abs(this.steer);
    const turn = this.speed < 1 ? 0 : Math.sign(this.steer) * (lean > 0.75 ? MAX_TURN : lean > 0.25 ? 1 : 0);
    const gust = this.speed > 40 ? (this.frame >> 3) & 1 : 0;

    let cx = SCREEN_W / 2;
    let bump = 0;
    if (this.offRoad && this.speed > 10) {
      // Rough ground: shake, harder with all wheels off.
      const step = this.frame >> 1;
      bump = SHAKE[step % SHAKE.length];
      if (this.leftOff && this.rightOff) cx += SHAKE[(step * 3 + 2) % SHAKE.length];
    } else if (this.speed > 60 && this.frame % 8 < 2) {
      bump = 1;
    }

    for (let i = 0; i < 6; i++) {
      const inset = Math.abs(i - 2) * 2;
      fb.span(cx - CAR_W / 2 + 4 + inset, cx + CAR_W / 2 - 4 - inset, CAR_Y - 4 + i, C.carShadow);
    }
    fb.sprite(carFrame(turn, this.tilt, gust), cx, CAR_Y - bump);
    this.drawPuffs(fb, cx);
  }

  /** Smoke and dust from the rear wheels. */
  private drawPuffs(fb: Framebuffer, cx: number): void {
    const hardBrake = this.brakeLevel === FULL_BRAKE && this.speed > 40;
    const smoke = this.launching || this.spinTimer > 0 || this.slipping || hardBrake;
    for (const side of [-1, 1] as const) {
      const off = side < 0 ? this.leftOff : this.rightOff;
      const kind: Puff | null = off ? (this.speed > 10 ? 'dust' : null) : smoke ? 'smoke' : null;
      if (!kind) continue;
      // Two puffs half a cycle apart keep the cloud continuous.
      for (const lag of [0, 2]) {
        const age = (this.frame >> 2) + lag + (side > 0 ? 1 : 0);
        const drift = side * (age % 4) * 3;
        fb.sprite(puffFrame(kind, age), cx + side * CAR.wheelX + drift, CAR_Y + 2);
      }
    }
  }
}

/** Engine pull at the given revs, from the PULL curve. */
function pullAt(revs: number): number {
  const next = PULL.findIndex(([r]) => r >= revs);
  if (next < 0) return PULL[PULL.length - 1][1];
  if (next === 0) return PULL[0][1];
  const [r0, p0] = PULL[next - 1];
  const [r1, p1] = PULL[next];
  return p0 + ((p1 - p0) * (revs - r0)) / (r1 - r0);
}
