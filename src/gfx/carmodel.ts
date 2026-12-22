import type { Sprite } from './bitmap';
import { type Ball, type Face, type Model, renderModel, type Vec, wheel } from './model';
import { C } from './palette';

/**
 * The player's car in 3D, matching the painted one in car.ts, for spins and
 * rolls. The origin is on the ground in the middle of the car.
 */

/** Outline of the body from the side, from the tail over the top to the nose. */
const PROFILE: readonly (readonly [z: number, y: number])[] = [
  [-94, 10],
  [-97, 20],
  [-95, 32],
  [-84, 32],
  [-40, 36],
  [30, 34],
  [82, 25],
  [97, 18],
  [96, 10],
];
const HALF = 42;
/** The nose is a little narrower than the tail. */
const halfAt = (z: number) => (z > 30 ? HALF - ((z - 30) / 67) * 5 : HALF);
/** Colour of each stretch of the profile, tail to nose. */
const TOP_COLORS = [C.carDark, C.carBase, C.carLight, C.carBase, C.carBase, C.carLight, C.carBase, C.carDark, C.carTrim];

function buildModel(occupied: boolean): Model {
  const faces: Face[] = [];
  const balls: Ball[] = [];
  const quad = (color: number, ...points: Vec[]) => faces.push({ points, color });

  PROFILE.forEach(([z0, y0], i) => {
    const [z1, y1] = PROFILE[(i + 1) % PROFILE.length];
    const [a, b] = [halfAt(z0), halfAt(z1)];
    quad(TOP_COLORS[i], [-a, y0, z0], [a, y0, z0], [b, y1, z1], [-b, y1, z1]);
  });

  for (const side of [-1, 1]) {
    // Flank, with a dark sill, a highlight along the shoulder and an air intake.
    faces.push({ points: PROFILE.map(([z, y]): Vec => [side * halfAt(z), y, z]), color: C.carBase });
    const x = side * (HALF + 0.5);
    quad(C.carDark, [x, 10, -92], [x, 17, -95], [x - side * 4, 17, 95], [x - side * 4, 10, 94]);
    quad(C.carLight, [x, 32, -92], [x, 35.5, -40], [x, 33.5, 30], [x, 31, 30], [x, 33, -40], [x, 30, -94]);
    quad(C.carOutline, [x, 29, -38], [x, 21, -34], [x, 21, -4], [x, 24, -2]);
    quad(C.carOutline, [x, 33, 22], [x, 33, 23.5], [x, 17, 23.5], [x, 17, 22]);
    for (const z of [-60, 60]) {
      faces.push(...wheel(side * 27, side * (halfAt(z) + 1.5), 15, z, 15, {
        treadA: C.treadA,
        treadB: C.treadB,
        side: C.carOutline,
        hub: C.carChrome,
      }));
    }
    // Tail and head lamps.
    for (const lampX of [side * 32, side * 22]) faces.push(disc([lampX, 25, -98.5], 4.2, C.lamp));
    faces.push(disc([side * 22, 25, -99], 1.6, C.amber));
    quad(C.carChrome, [side * 18, 24, 87], [side * 33, 24, 87], [side * 32, 20, 95.5], [side * 18, 20, 95.5]);
  }

  // Tail panel and plate, grille, engine cover slots.
  quad(C.carTrim, [-37, 21, -97.8], [37, 21, -97.8], [37, 29, -97.4], [-37, 29, -97.4]);
  quad(C.carChrome, [-8, 22, -98.6], [8, 22, -98.6], [8, 27, -98.4], [-8, 27, -98.4]);
  quad(C.carTrim, [-26, 12, 97.4], [26, 12, 97.4], [26, 17, 98], [-26, 17, 98]);
  for (const z of [-74, -62, -50]) {
    const y = 32.5 + ((z + 84) / 44) * 4;
    quad(C.carOutline, [-18, y, z], [18, y, z], [18, y + 0.4, z + 5], [-18, y + 0.4, z + 5]);
  }

  // Open cabin, seats and windscreen.
  quad(C.carOutline, [-31, 36.5, -38], [31, 36.5, -38], [31, 35.5, 26], [-31, 35.5, 26]);
  for (const x of [-14, 14]) {
    quad(C.carTrim, [x - 9, 36, -24], [x + 9, 36, -24], [x + 8, 44, -28], [x - 8, 44, -28]);
  }
  quad(C.carOutline, [-32, 34, 28], [32, 34, 28], [26, 51, 10], [-26, 51, 10]);
  for (const dz of [-0.8, 0.8]) {
    quad(C.glass, [-29, 35, 27 + dz], [29, 35, 27 + dz], [24, 49, 12 + dz], [-24, 49, 12 + dz]);
  }

  if (occupied) {
    for (const [x, hair] of [[-14, C.hairDark], [14, C.hairFair]] as const) {
      balls.push({ center: [x, 37, -12], radius: 8, color: C.shirt });
      balls.push({ center: [x, 48, -11], radius: 5, color: C.skin });
      balls.push({ center: [x, 49.5, -14], radius: 5.8, color: hair });
      if (hair === C.hairFair) balls.push({ center: [x, 45, -17], radius: 5, color: hair });
    }
  }
  return { faces, balls };
}

/** An upright disc facing the tail. */
function disc([x, y, z]: Vec, r: number, color: number): Face {
  return {
    color,
    points: Array.from({ length: 10 }, (_, i): Vec => {
      const a = (i / 10) * Math.PI * 2;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
    }),
  };
}

const W = 224;
const H = 176;
/** Height of the model's origin above the bottom of the sprite. */
export const MODEL_ORIGIN = 64;
/** Height the car rolls around. */
const ROLL_PIVOT = 24;

const occupied = buildModel(true);
const empty = buildModel(false);

const TURN = Math.PI * 2;
export const SPIN_FRAMES = 24;
export const ROLL_FRAMES = 16;
/** The car tumbles a little sideways on, which shows more of it. */
const ROLL_YAW = 0.6;

const range = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

/** Spinning on its wheels, clockwise from above. Frame 0 is seen from behind. */
const SPIN = range(SPIN_FRAMES, (i) =>
  renderModel(occupied, { yaw: (i / SPIN_FRAMES) * TURN }, W, H, MODEL_ORIGIN),
);
/** Rolling over to the right, empty. Frame 0 is upright. */
const ROLL = range(ROLL_FRAMES, (i) =>
  renderModel(empty, { yaw: ROLL_YAW, roll: (i / ROLL_FRAMES) * TURN, pivot: ROLL_PIVOT }, W, H, MODEL_ORIGIN),
);

const wrap = (i: number, n: number) => ((Math.round(i) % n) + n) % n;

/** @param turns full turns clockwise */
export function spinFrame(turns: number): Sprite {
  return SPIN[wrap(turns * SPIN_FRAMES, SPIN_FRAMES)];
}

/** @param rolls full rolls to the right */
export function rollFrame(rolls: number): Sprite {
  return ROLL[wrap(rolls * ROLL_FRAMES, ROLL_FRAMES)];
}
