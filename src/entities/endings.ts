import type { SoundName } from '../audio/sfx';
import { SCREEN_W } from '../core/config';
import type { Sprite } from '../gfx/bitmap';
import { bottle, bumper, flatWheel, genie, heart, lamp, looseWheel, person, podium, type Pose, type Role, steeringWheel, trophy } from '../gfx/cast';
import { puffFrame } from '../gfx/effects';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';
import { sittingFrame, tumbleFrame } from '../gfx/people';
import { SCENERY } from '../gfx/scenery';

/** The five goals, by the last digit of the stage: 5-1 is A. */
export type GoalName = 'A' | 'B' | 'C' | 'D' | 'E';

/** How the car looks: with or without people, in pieces, or gone. */
export type CarLook = 'occupied' | 'empty' | 'wreck' | 'gone';

/** Something standing on the road near the parked car. All distances in u. */
export interface Prop {
  sprite: Sprite;
  /** To the right of the car. */
  x: number;
  /** Beyond the car. */
  ahead: number;
  /** Above the ground. */
  up: number;
  size: number;
  flip: boolean;
}

/** One frame of an ending. */
export interface Tableau {
  props: Prop[];
  car: CarLook;
  /** Pixels the car is shaken sideways. */
  shake: number;
}

interface Ending {
  /** Frames until the scene is over. It then stays as it is, still moving. */
  length: number;
  play(t: number, stage: Stage): void;
  /** Sounds, by the frame they start at. */
  cues: readonly (readonly [frame: number, sound: SoundName])[];
  /** How loud the crowd is, 0 to 1. Full if left out. */
  crowd?(t: number): number;
  /** Drawn over everything. */
  overlay?(fb: Framebuffer, t: number): void;
}

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
/** 0 to 1 between two frames. */
const during = (t: number, from: number, to: number) => clamp01((t - from) / (to - from));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hop = (t: number) => 4 * t * (1 - t);
/** Alternates between two values every `every` frames. */
const flick = <T>(t: number, every: number, a: T, b: T): T => (Math.floor(t / every) % 2 ? b : a);

/** Where the two stand after getting out. */
const DRIVER_X = 78;
const PASSENGER_X = 116;

/** Collects what is on stage in one frame. */
class Stage implements Tableau {
  readonly props: Prop[] = [];
  car: CarLook = 'occupied';
  shake = 0;

  put(sprite: Sprite, x: number, ahead: number, up = 0, size = 1, flip = false): void {
    this.props.push({ sprite, x, ahead, up, size, flip });
  }

  who(role: Role, pose: Pose, x: number, ahead = 14, up = 0): void {
    this.put(person(role, pose), x, ahead, up);
  }

  /** Someone walking from one place to another; stands in `pose` afterwards. */
  walk(role: Role, t: number, from: number, to: number, x0: number, x1: number, ahead: number, pose: Pose, holding = false): number {
    const k = during(t, from, to);
    const x = mix(x0, x1, k);
    const moving = k > 0 && k < 1;
    const step = holding ? flick<Pose>(t, 7, 'holdA', 'holdB') : flick<Pose>(t, 7, 'walkA', 'walkB');
    this.who(role, moving ? step : pose, x, ahead);
    return x;
  }

  puff(x: number, ahead: number, up: number, age: number, size = 1.4): void {
    if (age >= 0 && age < 32) this.put(puffFrame('smoke', age >> 3), x, ahead, up, size);
  }

  /**
   * Both jump out of the car and stand beside it.
   * @returns true once they are out, when the scene places them itself
   */
  getOut(t: number, from: number): boolean {
    if (t < from) return false;
    this.car = 'empty';
    const parts = [
      { role: 'passenger', seat: 14, to: PASSENGER_X, at: from },
      { role: 'driver', seat: -14, to: DRIVER_X, at: from + 14 },
    ] as const;
    if (t >= from + 14 + HOP) return true;
    for (const { role, seat, to, at } of parts) {
      const k = during(t, at, at + HOP);
      this.who(role, k === 1 ? 'stand' : 'cheerA', mix(seat, to, k), 14, (1 - k) * 14 + hop(k) * 34);
    }
    return false;
  }
}
const HOP = 30;

/** Hand height for things held at the chest and over the head. */
const CHEST = 32;
const OVERHEAD = 66;

/** A: the car made it to the goal, but no further. */
const fallsApart: Ending = {
  length: 560,
  cues: [[22, 'rattle'], [96, 'breakdown'], [180, 'clang'], [330, 'clang'], [434, 'oops']],
  // They gasp, and then can't help laughing.
  crowd: (t) => (t > 96 && t < 420 ? 0.2 : 0.8),
  play(t, stage) {
    // Trembling, steaming, then a bang.
    const bang = 96;
    if (t > 20 && t < bang) {
      stage.shake = flick(t, 2, -1, 1) * (t > 60 ? 2 : 1);
      for (const [i, x] of [-20, 22, 2].entries()) stage.puff(x, 60, 40, (t + i * 11) % 34, 1);
    }
    for (const [x, up, late] of [[-45, 5, 0], [0, 25, 3], [45, 8, 5], [-20, 45, 8], [30, 50, 9]]) stage.puff(x, -6, up, t - bang - late, 2.6);
    if (t >= bang) {
      stage.car = 'wreck';
      const k = t - bang;
      // One wheel off to the left, two to the right, and the bumper drops off.
      stage.put(looseWheel(-k / 3), -40 - k * 2.6, 10, Math.abs(Math.sin(k / 14)) * 26 * Math.exp(-k / 50));
      stage.put(looseWheel(k / 3), 40 + k * 2.9, 24, Math.abs(Math.sin(k / 12)) * 30 * Math.exp(-k / 50));
      stage.put(looseWheel(k / 4), 30 + k * 1.8, 60, Math.abs(Math.sin(k / 16)) * 22 * Math.exp(-k / 50));
      stage.put(bumper(), 0, 2, hop(during(k, 60, 84)) * 8 + (k < 60 ? 12 : 0));
    }
    const out = 200;
    if (t < out) return;
    const ready = stage.getOut(t, out);
    stage.car = 'wreck';
    if (!ready) return;
    const last = 430;
    // The driver is left with the steering wheel.
    if (t < 330) {
      stage.who('driver', 'hold', DRIVER_X);
      stage.put(steeringWheel(), DRIVER_X, 13, 27);
      stage.who('passenger', 'stand', PASSENGER_X);
    } else {
      stage.put(flatWheel(), 158, 6);
      stage.who('driver', t < last ? flick<Pose>(t, 14, 'scratchA', 'scratchB') : 'droop', DRIVER_X);
      stage.put(steeringWheel(), DRIVER_X - 14, 12, 0);
      stage.who('passenger', t < last ? 'hips' : flick<Pose>(t, 9, 'laughA', 'laughB'), PASSENGER_X);
    }
    // The last wheel comes back to have a look, and lies down.
    if (t >= 270 && t < 330) stage.put(looseWheel(-(t - 270) / 3), mix(240, 158, during(t, 270, 330)), 6);
    // A late puff from the wreck.
    stage.puff(5, 30, 34, (t % 130) - 60, 1.6);
  },
};

/** B: a trophy for the driver, and the crowd throws them into the air. */
const heroOfTheDay: Ending = {
  length: 620,
  cues: [[185, 'fanfare']],
  play(t, stage) {
    if (!stage.getOut(t, 20)) {
      if (t > 40) stage.walk('host', t, 40, 150, 250, 150, 6, 'hold', true);
      if (t > 40) stage.put(trophy(), mix(250, 150, during(t, 40, 150)), 5, CHEST);
      return;
    }
    const given = 185;
    const thrown = 330;
    if (t < given) {
      const x = stage.walk('host', t, 40, 150, 250, 112, 6, 'hold', true);
      stage.put(trophy(), x, 5, CHEST);
      stage.who('driver', flick<Pose>(t, 10, 'clapA', 'clapB'), DRIVER_X);
      stage.walk('passenger', t, 90, 120, PASSENGER_X, 150, 26, 'clapB');
      return;
    }
    stage.walk('host', t, given, given + 50, 112, 186, 20, flick<Pose>(t, 8, 'clapA', 'clapB'));
    stage.who('passenger', flick<Pose>(t, 8, 'cheerA', 'cheerB'), 150, 26, t > thrown ? Math.abs(Math.sin(t / 9)) * 8 : 0);
    // Two fans run in and take hold.
    if (t > 240) {
      const pose: Pose = t < thrown ? 'clapA' : flick<Pose>(t, 24, 'cheerA', 'cheerB');
      stage.walk('fanA', t, 240, 310, 260, DRIVER_X + 17, 4, pose);
      stage.walk('fanB', t, 250, 320, 290, DRIVER_X - 17, 4, pose);
    }
    if (t < thrown) {
      stage.who('driver', 'lift', DRIVER_X);
      stage.put(trophy(), DRIVER_X, 13, OVERHEAD);
    } else {
      const k = ((t - thrown) % 54) / 54;
      stage.put(tumbleFrame('driver', 2 + flick(t, 27, 0, 1)), DRIVER_X, 14, 52 + hop(k) * 56);
      stage.put(trophy(), DRIVER_X + 4, 13, 88 + hop(clamp01(k * 0.9)) * 70);
    }
  },
  overlay: (fb, t) => confetti(fb, t - 190),
};

/** C: an old lamp, and somebody lives in it. The wish is taken the wrong way. */
const oldLamp: Ending = {
  length: 700,
  cues: [[290, 'poof'], [314, 'spell'], [470, 'zap'], [530, 'moo'], [660, 'moo']],
  crowd: (t) => (t > 290 && t < 540 ? 0.2 : 0.8),
  play(t, stage) {
    const hostX = 112;
    if (!stage.getOut(t, 20)) {
      if (t > 40) stage.put(lamp(), stage.walk('host', t, 40, 150, 250, hostX, 6, 'hold', true), 5, CHEST);
      return;
    }
    const given = 180;
    const smoke = 290;
    const wish = 440;
    const zap = 470;
    const genieX = 158;
    if (t < given) {
      stage.put(lamp(), stage.walk('host', t, 40, 150, 250, hostX, 6, 'hold', true), 5, CHEST);
      stage.who('driver', 'stand', DRIVER_X);
      stage.walk('passenger', t, 90, 120, PASSENGER_X, 116, 30, 'stand');
      return;
    }
    if (t < given + 80) stage.walk('host', t, given, given + 80, hostX, 280, 6, 'stand');

    // Rubbing it, then a shock, then despair or delight.
    const driver: Pose =
      t < smoke ? (t < given + 30 ? 'hold' : flick<Pose>(t, 6, 'rubA', 'rubB')) : t < 350 ? 'horror' : t < wish ? 'hold' : t < zap + 24 ? 'reach' : flick<Pose>(t, 16, 'horror', 'droop');
    stage.who('driver', driver, DRIVER_X);
    if (t < smoke) stage.put(lamp(), DRIVER_X - 2, 13, CHEST);
    else stage.put(lamp(), mix(DRIVER_X, genieX, during(t, smoke, smoke + 20)), 28, hop(during(t, smoke, smoke + 20)) * 40);
    const amused = t > zap + 40;
    stage.who('passenger', t < smoke ? 'stand' : t < wish ? 'horror' : amused ? flick<Pose>(t, 8, 'laughA', 'laughB') : 'clapB', PASSENGER_X, 40);

    if (t >= smoke + 20) {
      const k = during(t, smoke + 24, smoke + 80);
      const { still, points } = genie();
      const size = mix(0.15, 1.05, k);
      stage.put(t > wish + 10 && t < zap + 30 ? points : still, genieX, 30, 14 + Math.sin(t / 18) * 4 * k, size);
      for (let i = 0; i < 5; i++) stage.puff(genieX + (i - 2) * 16, 20, 8 + i * 14, t - smoke - 14 - i * 9, 2);
    }
    // One horse power would have been nice too.
    if (t >= zap + 8) {
      stage.car = 'gone';
      stage.put(SCENERY.cow.sprite, 0, 10, t % 150 < 20 ? hop((t % 150) / 20) * 5 : 0, 1.7);
      if (t > zap + 60) stage.put(heart(), 30, 5, 60 + ((t >> 1) % 30), 1);
    }
    for (const [x, up, late] of [[-40, 0, 0], [40, 4, 2], [0, 22, 4], [-22, 44, 7], [26, 46, 8]]) stage.puff(x, 4, up, t - zap - late, 2.8);
  },
};

/** D: the prize-giving, seen by a driver who thought it was for them. */
const wrongWinner: Ending = {
  length: 600,
  cues: [[275, 'fanfare'], [410, 'oops']],
  play(t, stage) {
    const near = 170;
    const passed = 240;
    const given = 275;
    // The driver has come round to the front, so the host has to pass them.
    const [driverX, passengerX] = [132, 74];
    if (!stage.getOut(t, 20)) return;
    stage.walk('passenger', t, 64, 94, PASSENGER_X, passengerX, 18, 'stand');
    if (t < near) {
      const x = stage.walk('host', t, 70, near, 270, 168, 6, 'hold', true);
      stage.put(trophy(), x, 5, CHEST);
      stage.walk('driver', t, 64, 100, DRIVER_X, driverX, 22, flick<Pose>(t, 9, 'cheerA', 'cheerB'));
      return;
    }
    stage.props.length = 0;
    const hostX = mix(168, 100, during(t, near + 15, passed));
    const walking = t > near + 15 && t < passed;
    if (t < given) {
      stage.who('host', walking ? flick<Pose>(t, 7, 'holdA', 'holdB') : 'hold', hostX, 6);
      stage.put(trophy(), hostX, 5, CHEST);
      stage.who('passenger', t > passed ? 'clapB' : 'stand', passengerX, 18);
      stage.who('driver', t < near + 45 ? 'reach' : 'stand', driverX, 22);
      return;
    }
    stage.who('host', flick<Pose>(t, 8, 'clapA', 'clapB'), hostX, 26);
    stage.who('passenger', 'lift', passengerX, 14, t > given + 40 ? Math.abs(Math.sin(t / 10)) * 9 : 0);
    stage.put(trophy(), passengerX, 13, OVERHEAD + (t > given + 40 ? Math.abs(Math.sin(t / 10)) * 9 : 0));
    // Hope, then none.
    if (t < given + 50) stage.who('driver', 'horror', driverX + 14, 14);
    else if (t < given + 130) stage.who('driver', 'droop', driverX + 14, 14);
    else stage.put(sittingFrame('driver', flick(t, 40, 0, 1)), driverX + 14, 10, 0, 1.2);
  },
  overlay: (fb, t) => confetti(fb, t - 290),
};

/** When the fireworks of the last ending go off: see fireworks(). */
const FIREWORKS_AT = 60;
const BURSTS = Array.from({ length: 28 }, (_, i) => {
  const [round, rocket] = [Math.floor(i / 4), i % 4];
  return [FIREWORKS_AT + (rocket ? round + 1 : round) * 108 + 26 - rocket * 27, 'firework'] as const;
});

/** E: the full works for the hardest road. */
const grandFinale: Ending = {
  length: 760,
  cues: [[200, 'grandFanfare'], [300, 'cork'], [312, 'cork'], ...BURSTS],
  play(t, stage) {
    const step = 26;
    const centre = 128;
    if (t > 0) stage.put(podium(), centre, 40, 0, 1);
    if (!stage.getOut(t, 20)) return;
    // Up onto the podium.
    const up = 80;
    const k = [during(t, up, up + 30), during(t, up + 12, up + 42)];
    const bounce = (phase: number) => (t > 200 ? Math.abs(Math.sin(t / 9 + phase)) * 7 : 0);
    const passengerX = mix(PASSENGER_X, centre + 24, k[0]);
    const driverX = mix(DRIVER_X, centre - 24, k[1]);
    const held = t > 200;
    const kiss = t > 330 && t < 400;
    stage.who('passenger', k[0] < 1 ? 'cheerB' : flick<Pose>(t, 10, 'cheerA', 'cheerB'), passengerX - (kiss ? 22 : 0), mix(14, 38, k[0]), step * k[0] + hop(k[0]) * 26 + (kiss ? 0 : bounce(1)));
    stage.who('driver', k[1] < 1 ? 'cheerB' : held ? 'lift' : 'clapA', driverX, mix(14, 38, k[1]), step * k[1] + hop(k[1]) * 26 + bounce(0));
    if (held) stage.put(trophy(), driverX, mix(14, 37, k[1]), step + OVERHEAD - 6 + bounce(0), 1.5);
    if (kiss || t > 520) for (let i = 0; i < 3; i++) stage.put(heart(), driverX - 14 + i * 16 + Math.sin(t / 8 + i) * 4, 36, step + 80 + ((t + i * 13) % 44));
    // The trophy comes from one side, the bubbles from both.
    if (t < 200) stage.put(trophy(), stage.walk('host', t, 90, 180, 280, centre + 6, 14, 'hold', true), 13, CHEST, 1.5);
    else stage.walk('host', t, 200, 260, centre + 6, 214, 14, flick<Pose>(t, 8, 'clapA', 'clapB'));
    for (const [role, from, to, spray] of [['fanA', 300, centre + 62, -1], ['fanB', 330, centre - 66, 1]] as const) {
      if (t < 230) continue;
      const x = stage.walk(role, t, 230, 300, from, to, 10, 'hold');
      if (t < 300) continue;
      stage.put(bottle(), x + spray * 4, 9, 34);
      for (let i = 0; i < 14; i++) {
        const age = ((t * 1.4 + i * 5.1) % 70) / 70;
        stage.put(foam(), x + spray * (2 + age * (30 + (i % 5) * 7)), 8, 54 + hop(age * 0.8) * (26 + (i % 4) * 9), 0.35 + (i % 3) * 0.15);
      }
    }
  },
  overlay(fb, t) {
    fireworks(fb, t - FIREWORKS_AT);
    confetti(fb, t - 200);
    if (t > 220) fb.textCentered('CONGRATULATIONS!', 62, flick(t, 12, C.yellow, C.white), 2);
  },
};

const foam = () => puffFrame('smoke', 0);

export const ENDINGS: Record<GoalName, Ending> = { A: fallsApart, B: heroOfTheDay, C: oldLamp, D: wrongWinner, E: grandFinale };

/** What is on stage at a frame of an ending. It depends on nothing but the frame. */
export function tableau(goal: GoalName, t: number): Tableau {
  const stage = new Stage();
  ENDINGS[goal].play(t, stage);
  return stage;
}

/** A fixed scatter of numbers from 0 to 1. */
const scatter = (i: number, k: number) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const PARTY = [C.paintRed, C.paintYellow, C.paintTeal, C.dress, C.white, C.green];

/** Paper raining over the whole screen, from frame 0 of `t`. */
function confetti(fb: Framebuffer, t: number): void {
  if (t < 0) return;
  for (let i = 0; i < 90; i++) {
    const fall = 0.7 + scatter(i, 1) * 0.8;
    const y = t * fall - scatter(i, 2) * 230;
    if (y < 0) continue;
    const x = scatter(i, 3) * SCREEN_W + Math.sin(t / 20 + i) * 7;
    // Pieces turn as they fall, so they look wide and narrow in turn.
    const wide = Math.floor(t / 6 + i) % 2 === 0;
    fb.rect(Math.floor(x), Math.floor(y % 230), wide ? 3 : 2, wide ? 2 : 3, PARTY[i % PARTY.length]);
  }
}

function fireworks(fb: Framebuffer, t: number): void {
  if (t < 0) return;
  for (let rocket = 0; rocket < 4; rocket++) {
    const time = t + rocket * 27;
    const age = time % 108;
    const id = Math.floor(time / 108) * 4 + rocket;
    if (time < 108 && rocket > 0) continue;
    const [x, top] = [30 + scatter(id, 1) * 260, 34 + scatter(id, 2) * 46];
    const color = PARTY[id % PARTY.length];
    if (age < 26) {
      fb.rect(Math.floor(x), Math.floor(mix(120, top, age / 26)), 2, 4, C.white);
      continue;
    }
    const k = (age - 26) / 60;
    if (k > 1) continue;
    const r = 34 * (1 - (1 - k) ** 2);
    for (let i = 0; i < 30; i++) {
      const a = (i / 15) * Math.PI * 2;
      const ring = i < 15 ? 1 : 0.55;
      // Sparks go out one by one.
      if (scatter(id * 31 + i, 3) < (k - 0.5) * 2) continue;
      const size = k < 0.4 ? 2 : 1;
      fb.rect(Math.floor(x + Math.cos(a) * r * ring), Math.floor(top + Math.sin(a) * r * ring + k * k * 12), size, size, i % 3 ? color : C.white);
    }
  }
}
