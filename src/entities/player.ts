import { CAR, CRASH, PULL, ROAD, SCREEN_W, START, TRAFFIC } from '../core/config';
import { approach, type Controls } from '../core/input';
import { carFrame, MAX_TURN } from '../gfx/car';
import { SPIN_FRAMES, spinFrame } from '../gfx/carmodel';
import { CAR_Y, drawShadow, puffFrame, type Puff } from '../gfx/effects';
import type { Framebuffer } from '../gfx/framebuffer';
import { C, LAMP, TREAD } from '../gfx/palette';
import type { Course } from '../road/course';
import type { Hit } from '../world/scenery';
import { type Crash, crashInto, MODEL_Y, spinOut, towardsRoad } from './crash';

export type Gear = 'low' | 'high';

const FULL_BRAKE = CAR.brake.length - 1;
/** Slope, as seen from the tilted camera, that switches to the uphill/downhill frames. */
const TILT_SLOPE = 0.02;
/** Offsets that shake the car when it runs off the road. */
const SHAKE = [0, 1, -1, 0, 2, 0, -1, 1] as const;

/** The player's car: engine, gears, steering and grip. */
export class Player {
  /** Position across the road, in u from the course's reference line. */
  x = 0;
  /** Centre of the road the car is on or next to. */
  roadX = 0;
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
  /** How far the engine is asked to pull, 0 to 1. */
  throttle = 0;

  /** The crash in progress, if any. The player has no control until it is over. */
  crash: Crash | null = null;
  /** The object hit last. It is ignored from then on, so the car can't get stuck on it. */
  struckZ = NaN;
  /** carZ at the end of the previous frame. */
  previousZ: number = ROAD.nearZ;

  private steer = 0;
  /** Index into CAR.brake, or -1 when not braking. */
  private brakeLevel = -1;
  /** Speed at full revs. Slides from one gear's top speed to the other's. */
  private ratio: number = CAR.topSpeed.low;
  private shiftTimer = 0;
  private spinTimer = 0;
  private launching = false;
  /** Revs of the engine by itself, while the car waits for the start. */
  private idle = 0;
  /** Sliding sideways after contact with traffic: frames left and sideways speed. */
  private skidTimer = 0;
  private skidSpeed = 0;
  private tilt = 0;
  private frame = 0;

  /** Engine revs, 0 to 1. Can go past 1 just after changing down. */
  get revs(): number {
    return Math.max(this.wheelRevs, this.idle);
  }

  /** Revs that belong to the speed and gear. */
  private get wheelRevs(): number {
    return this.speed / this.ratio;
  }

  /** Frames left of sliding after contact with traffic. */
  get skidding(): number {
    return this.skidTimer;
  }

  /** How loudly the tyres complain, 0 to 1. Loose ground makes no such sound. */
  get squeal(): number {
    if (this.crash) return this.crash.kind === 'spin' && this.speed > 15 ? 1 : 0;
    if (this.offRoad || this.speed < 1) return 0;
    if (this.slipping || this.skidTimer > 0) return 1;
    if (this.spinTimer > 0 || this.launching) return 0.6;
    return this.brakingHard ? 0.8 : 0;
  }

  private get brakingHard(): boolean {
    return this.brakeLevel === FULL_BRAKE && this.speed > 40;
  }

  get offRoad(): boolean {
    return this.leftOff || this.rightOff;
  }

  /** Distance along the road of the car itself, a little ahead of the camera. */
  get carZ(): number {
    return this.distance + ROAD.nearZ;
  }

  /** Run into something solid. */
  hit({ x, z, reach }: Hit): void {
    if (this.crash) return;
    this.struckZ = z;
    // The way past is on the side of the road.
    const clear = reach + (this.x - x) * towardsRoad(this) * -1;
    if (this.speed < CRASH.spinSpeed) this.distance = z - ROAD.nearZ - 1; // stop in front of it
    this.crash = crashInto(this, clear);
  }

  /** The course's reference line moved: change sideways positions by this much. */
  shift(dx: number): void {
    this.x += dx;
    this.roadX += dx;
    this.crash?.shift(dx);
  }

  /**
   * Run into the back of another vehicle.
   * @param closing how much faster the player was
   * @param away    direction to slide in, -1 or 1
   */
  rearEnd(closing: number, vehicleSpeed: number, away: number): void {
    const impact = this.speed;
    this.skid(away, Math.min(this.speed, vehicleSpeed * TRAFFIC.hitSpeed));
    if (closing < TRAFFIC.spinClosing) return;
    this.skidTimer = 0;
    this.crash = spinOut(this, impact);
  }

  /** Lose grip and slide sideways at a new speed. */
  skid(away: number, speed: number): void {
    this.speed = speed;
    this.skidTimer = TRAFFIC.skidFrames;
    this.skidSpeed = away * TRAFFIC.skidSpeed;
  }

  /** Standing at the start: the engine can be revved, but the car stays where it is. */
  wait(controls: Controls): void {
    this.changeGear(controls);
    this.throttle = controls.accel;
    this.idle = approach(this.idle, controls.accel, controls.accel > this.idle ? START.revUp : START.revDown);
  }

  /** The engine's revs as the car rolls up to the start. */
  rollIn(revs: number): void {
    this.idle = revs;
  }

  /** The lights are green. Too many revs spin the wheels. */
  launch(): void {
    if (this.idle > START.spinRevs) this.spinTimer = START.spinFrames;
  }

  update(controls: Controls, course: Course): void {
    this.frame++;
    this.idle = approach(this.idle, 0, START.revDown);
    this.previousZ = this.carZ;
    this.roadX = course.nearestRoad(this.carZ, this.x);
    this.throttle = 0;
    if (this.crash) {
      if (this.crash.update(this)) this.restart();
      this.move(course);
      return;
    }
    this.steer = controls.steer;
    this.brakeLevel = controls.brake > 0 ? Math.min(FULL_BRAKE, Math.floor(controls.brake * CAR.brake.length)) : -1;

    this.changeGear(controls);
    if (this.skidTimer > 0) this.skidTimer--;
    this.throttle = this.skidTimer > 0 ? 0 : controls.accel;
    this.drive(this.throttle);
    this.move(course);
    this.corner(course);
  }

  private move(course: Course): void {
    const travelled = this.speed * CAR.distancePerKmh;
    this.distance += travelled;
    this.heading += course.bendAt(this.distance) * travelled;
  }

  /** Back in control after a crash: standing still, in LOW. */
  private restart(): void {
    this.crash = null;
    this.speed = 0;
    this.gear = 'low';
    this.ratio = CAR.topSpeed.low;
    this.shiftTimer = 0;
    this.spinTimer = 0;
    this.skidTimer = 0;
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
      if (this.wheelRevs >= CAR.spinRevs && controls.accel >= CAR.spinThrottle) {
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
    } else if (this.wheelRevs > demand) {
      this.speed = approach(this.speed, demand * this.ratio, CAR.coast);
    } else if (this.shiftTimer === 0) {
      const boost = this.speed < CAR.launchSpeed ? 2 : 1;
      const grip = this.spinTimer > 0 ? CAR.spinGrip : 1;
      const pull = CAR.accel[this.gear] * pullAt(this.wheelRevs) * boost * grip;
      this.speed = approach(this.speed, demand * this.ratio, pull);
    }
  }

  /** Steering against the outward push of the curve, and which wheels are on the road. */
  private corner(course: Course): void {
    const at = this.carZ;
    const curve = course.curveAt(at);
    const grip = Math.min(1, this.speed / CAR.fullSteerSpeed);
    const push = curve * CAR.curvePush * (this.speed / CAR.topSpeed.high);
    const skidding = this.skidTimer > 0;
    this.x += this.steer * CAR.steerRate * grip * (skidding ? TRAFFIC.skidGrip : 1) - push;
    if (skidding) {
      this.x += this.skidSpeed;
      this.skidSpeed *= TRAFFIC.skidDecay;
    }

    const [min, max] = course.limitsAt(at, CAR.maxStray);
    this.x = Math.max(min, Math.min(max, this.x));
    this.leftOff = !course.paved(at, this.x - CAR.wheelX);
    this.rightOff = !course.paved(at, this.x + CAR.wheelX);

    this.slipping =
      !this.offRoad &&
      this.speed > CAR.slipSpeed &&
      Math.abs(this.steer) >= CAR.slipSteer &&
      Math.abs(curve) > 0.5;

    const seen = course.slopeAt(at) * (1 - ROAD.cameraPitch);
    this.tilt = seen > TILT_SLOPE ? 1 : seen < -TILT_SLOPE ? -1 : 0;
  }

  /** @param cx screen column of the car, when the camera isn't right behind it */
  draw(fb: Framebuffer, cx: number = SCREEN_W / 2): void {
    // Wheels: swap the tread colours faster as the car speeds up.
    const roll = Math.floor(this.distance / 60) % 2;
    fb.palette[C.treadA] = TREAD[roll];
    fb.palette[C.treadB] = TREAD[1 - roll];
    fb.palette[C.lamp] = this.brakeLevel >= 0 && !this.crash ? LAMP.on : LAMP.off;
    if (this.crash) {
      this.crash.draw(fb, this.x);
      return;
    }

    const lean = Math.abs(this.steer);
    const turn = this.speed < 1 ? 0 : Math.sign(this.steer) * (lean > 0.75 ? MAX_TURN : lean > 0.25 ? 1 : 0);
    const gust = this.speed > 40 ? (this.frame >> 3) & 1 : 0;

    let bump = 0;
    if (this.offRoad && this.speed > 10) {
      // Rough ground: shake, harder with all wheels off.
      const step = this.frame >> 1;
      bump = SHAKE[step % SHAKE.length];
      if (this.leftOff && this.rightOff) cx += SHAKE[(step * 3 + 2) % SHAKE.length];
    } else if (this.speed > 60 && this.frame % 8 < 2) {
      bump = 1;
    }

    drawShadow(fb, cx);
    if (this.skidTimer > 0) {
      // The tail swings out one way and then the other.
      const t = 1 - this.skidTimer / TRAFFIC.skidFrames;
      const swing = -Math.sign(this.skidSpeed) * Math.sin(t * Math.PI * 2) * (1 - t * 0.5) * 2.4;
      fb.sprite(spinFrame(swing / SPIN_FRAMES), cx, MODEL_Y - bump);
    } else {
      fb.sprite(carFrame(turn, this.tilt, gust), cx, CAR_Y - bump);
    }
    this.drawPuffs(fb, cx);
  }

  /** Smoke and dust from the rear wheels. */
  private drawPuffs(fb: Framebuffer, cx: number): void {
    const smoke = this.launching || this.spinTimer > 0 || this.slipping || this.skidTimer > 0 || this.brakingHard;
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
