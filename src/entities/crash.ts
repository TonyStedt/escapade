import { CRASH, SCREEN_W } from '../core/config';
import { carFrame } from '../gfx/car';
import { MODEL_ORIGIN, rollFrame, spinFrame } from '../gfx/carmodel';
import { CAR_Y, drawShadow, PUFF_FRAMES, puffFrame } from '../gfx/effects';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';
import { type Person, sittingFrame, tumbleFrame } from '../gfx/people';

/** What a crash moves: the player's car, which the camera follows. */
export interface Wreck {
  x: number;
  speed: number;
  /** Centre of the road it is on or next to. */
  readonly roadX: number;
}

/**
 * A crash in progress. It takes over the car from the moment of impact until
 * the player gets control back, standing still. Nobody is ever hurt.
 */
export interface Crash {
  readonly kind: 'bump' | 'spin' | 'roll';
  /** Drawn over the HUD, which would otherwise hide the occupants. */
  readonly onTop: boolean;
  /** Advance one frame. Returns true when it is over. */
  update(car: Wreck): boolean;
  draw(fb: Framebuffer, cameraX: number): void;
  /** The reference line moved: sideways positions change by this much. */
  shift(dx: number): void;
}

/**
 * Pick the crash for hitting something solid at this speed (thresholds from the original).
 * @param clear how far the car must move towards the road to get past the object
 */
export function crashInto(car: Wreck, clear: number): Crash {
  if (car.speed < CRASH.spinSpeed) return new Bump(car, clear);
  if (car.speed < CRASH.rollSpeed) return new Spin(car);
  return new Roll(car);
}

/** A hard hit from traffic: spin, with the number of turns set by the speed at impact. */
export function spinOut(car: Wreck, impactSpeed: number): Crash {
  return new Spin(car, impactSpeed);
}

/** Direction back to the middle of the road from wherever the car is. */
export const towardsRoad = (car: Wreck) => (car.x > car.roadX ? -1 : 1);
/** 0 to 1, fast at first. */
const easeOut = (t: number) => 1 - (1 - t) ** 2;
/** Height of a hop, 0 at both ends and 1 in the middle. */
const arc = (t: number) => 4 * t * (1 - t);
/** The model turns around its middle, which is ahead of the painted car's tail. */
export const MODEL_Y = CAR_Y - 9 + MODEL_ORIGIN;

/** Low speed: the car hops and stops. */
class Bump implements Crash {
  readonly kind = 'bump';
  readonly onTop = false;
  private frame = 0;
  private readonly height: number;
  /** Sideways movement per frame. */
  private readonly slide: number;

  constructor(car: Wreck, clear: number) {
    this.height = 5 + car.speed / 9;
    this.slide = (towardsRoad(car) * Math.min(clear, CRASH.bumpPush)) / CRASH.bumpFrames;
    car.speed = 0;
  }

  shift(): void {}

  update(car: Wreck): boolean {
    car.x += this.slide;
    return ++this.frame >= CRASH.bumpFrames;
  }

  draw(fb: Framebuffer): void {
    const t = this.frame / CRASH.bumpFrames;
    drawShadow(fb, SCREEN_W / 2);
    fb.sprite(carFrame(0, t < 0.5 ? 1 : -1, 0), SCREEN_W / 2, CAR_Y - arc(t) * this.height);
  }
}

/** Medium speed: one or two full turns on the wheels, sliding back towards the road. */
class Spin implements Crash {
  readonly kind = 'spin';
  readonly onTop = false;
  private frame = 0;
  private readonly from: number;
  private readonly turns: number;
  private readonly frames: number;
  private readonly side: number;

  constructor(car: Wreck, impactSpeed = car.speed) {
    this.from = car.speed;
    this.turns = impactSpeed <= CRASH.doubleSpinSpeed ? 1 : 2;
    this.frames = CRASH.spinFrames[this.turns - 1];
    this.side = towardsRoad(car);
  }

  shift(): void {}

  update(car: Wreck): boolean {
    this.frame++;
    const left = 1 - this.frame / this.frames;
    car.speed = this.from * left;
    // Stop sliding once the car is well on the road.
    if ((car.x - car.roadX) * this.side < -CRASH.slideStop) car.x += this.side * CRASH.spinSlide * left;
    return this.frame >= this.frames;
  }

  draw(fb: Framebuffer): void {
    const t = this.frame / this.frames;
    const cx = SCREEN_W / 2;
    drawShadow(fb, cx, 1.3);
    fb.sprite(spinFrame(this.side * this.turns * easeOut(t)), cx, MODEL_Y);
    if (t > 0.85) return;
    for (const [i, x] of [-60, -20, 25, 62].entries()) {
      fb.sprite(puffFrame('smoke', (this.frame >> 2) + i), cx + x, CAR_Y + 3);
    }
  }
}

/**
 * High speed: the car rolls through the air and throws out both occupants. They
 * argue for a moment, then the camera pans back to the road.
 */
class Roll implements Crash {
  readonly kind = 'roll';
  readonly onTop = true;
  private frame = 0;
  private readonly from: number;
  private readonly side: number;
  /** Where the car came to rest, and the middle of the road there. */
  private restX: number;
  private roadX: number;

  constructor(car: Wreck) {
    this.from = car.speed;
    this.side = towardsRoad(car);
    this.restX = car.x;
    this.roadX = car.roadX;
  }

  shift(dx: number): void {
    this.restX += dx;
    this.roadX += dx;
  }

  update(car: Wreck): boolean {
    this.frame++;
    const pan = this.frame - ROLLING - CRASH.argueFrames;
    if (this.frame <= ROLLING) {
      const left = 1 - this.frame / ROLLING;
      car.speed = this.from * left;
      if ((car.x - car.roadX) * this.side < -CRASH.slideStop) car.x += this.side * CRASH.rollSlide * left;
      this.restX = car.x;
      this.roadX = car.roadX;
    } else if (pan > 0) {
      const t = pan / CRASH.panFrames;
      car.x = this.restX + (this.roadX - this.restX) * t * t * (3 - 2 * t);
    }
    return pan >= CRASH.panFrames;
  }

  draw(fb: Framebuffer, cameraX: number): void {
    const cx = SCREEN_W / 2 + this.restX - cameraX;
    const t = Math.min(1, this.frame / ROLLING);
    const { height, sinceLanding } = this.bounce();

    drawShadow(fb, cx, 1.4 - height / 160);
    const rolls = this.side * CRASH.rolls * easeOut(t);
    fb.sprite(rollFrame(rolls), cx, MODEL_Y - height);
    if (sinceLanding < PUFF_FRAMES * 4) {
      for (const x of [-70, -35, 0, 35, 70]) fb.sprite(puffFrame('dust', sinceLanding >> 2), cx + x, CAR_Y + 4);
    }
    this.drawPerson(fb, 'driver', cx, -1, 105);
    this.drawPerson(fb, 'passenger', cx, 1, 130);
  }

  /** The car's height now, and how long ago it last touched the ground. */
  private bounce(): { height: number; sinceLanding: number } {
    let start = 0;
    for (const [i, { frames, height }] of CRASH.bounces.entries()) {
      const t = (this.frame - start) / frames;
      if (t < 1) return { height: arc(t) * height, sinceLanding: i === 0 ? Infinity : this.frame - start };
      start += frames;
    }
    return { height: 0, sinceLanding: this.frame - start };
  }

  private drawPerson(fb: Framebuffer, who: Person, cx: number, side: number, height: number): void {
    const t = (this.frame - CRASH.ejectFrame) / CRASH.flightFrames;
    if (t < 0) return;
    const x = cx + side * (14 + (CRASH.landing - 14) * Math.min(1, t));
    if (t < 1) {
      const y = CAR_Y - 20 * (1 - t) - arc(t) * height;
      fb.sprite(tumbleFrame(who, this.frame >> 2), x, y);
      return;
    }
    const argue = this.frame >> 3;
    fb.sprite(sittingFrame(who, argue), x, CAR_Y + 2);
    if (who === 'passenger' && argue % 4 < 2) fb.text('!', x - 14, CAR_Y - 54, C.yellow);
  }
}

const ROLLING = CRASH.bounces.reduce((sum, b) => sum + b.frames, 0);
