import { Bitmap, type Point, type Sprite } from './bitmap';
import { C } from './palette';

/**
 * The player's car: our own design, an open two-seater with a ducktail and four
 * round lamps, seen from behind. Each frame is painted from the same shapes, so
 * all the angles match.
 */
export const CAR_W = 104;
const CAR_H = 50;
/** Hardest turn frame; frames run from -MAX_TURN (left) to MAX_TURN (right). */
export const MAX_TURN = 2;

/** @param turn negative = left  @param gust which of the two hair frames */
function paintCar(turn: number, gust: number): Sprite {
  const b = new Bitmap(CAR_W, CAR_H);
  const t = Math.abs(turn);
  const mid = CAR_W / 2;
  // Shapes are laid out for a right turn around x = 0 and mirrored for a left one.
  const mx = (x: number) => mid + (turn < 0 ? -x : x);
  const poly = (color: number, ...points: Point[]) =>
    b.poly(points.map(([x, y]) => [mx(x), y] as const), color);
  const oval = (x: number, y: number, rx: number, ry: number, color: number) =>
    b.ellipse(mx(x), y, rx, ry, color);

  // In a turn the nose swings out: the tail narrows and moves back the other
  // way, the inside flank shows, and parts further forward shift with the nose.
  const half = 42 - t * 2;
  const tail = -t * 4;
  const left = tail - half;
  const right = tail + half;
  const flank = t * 8;
  const cabin = t * 3;
  const screen = t * 5;

  // Front wheel, then the windscreen frame and glass.
  if (t > 0) tyre(b, mx, right + flank - 13, right + flank - 3, 33, 46);
  poly(C.carOutline, [screen - 25, 5], [screen + 25, 5], [screen + 32, 20], [screen - 32, 20]);
  poly(C.glass, [screen - 23, 7], [screen + 23, 7], [screen + 29, 20], [screen - 29, 20]);

  // Cabin, seats and occupants. The driver always sits on the left.
  poly(C.carOutline, [cabin - 31, 16], [cabin + 31, 16], [cabin + 34, 22], [cabin - 34, 22]);
  person(b, mx(cabin) - 14, C.hairDark, 0);
  person(b, mx(cabin) + 14, C.hairFair, gust + 1);

  // Inside flank with an air intake.
  if (t > 0) {
    const r = right;
    poly(C.carBase, [r - 9, 20], [r + flank - 6, 20], [r + flank, 26], [r, 26]);
    poly(C.carDark, [r, 25], [r + flank, 25], [r + flank, 38], [r, 41]);
    poly(C.carOutline, [r + 2, 29], [r + flank - 3, 29], [r + flank - 3, 34], [r + 2, 35]);
  }

  // Rear deck with cooling slots.
  poly(C.carBase, [left + 9 + cabin, 19], [right - 9 + cabin, 19], [right, 26], [left, 26]);
  poly(C.carLight, [left + 9 + cabin, 19], [right - 9 + cabin, 19], [right - 7, 21], [left + 7, 21]);
  for (const y of [21, 23]) {
    poly(C.carOutline, [tail + cabin - 17, y], [tail + cabin + 17, y], [tail + cabin + 17, y + 1], [tail + cabin - 17, y + 1]);
  }

  // Rear wheels, the panel between them, and the ducktail lip.
  tyre(b, mx, left + 1, left + 16, 34, 49);
  tyre(b, mx, right - 16, right - 1, 34, 49);
  poly(C.carOutline, [left + 14, 37], [right - 14, 37], [right - 17, 45], [left + 17, 45]);
  poly(C.carBase, [left, 25], [right, 25], [right + 1, 31], [right - 1, 40], [left + 1, 40], [left - 1, 31]);
  poly(C.carDark, [left, 36], [right, 36], [right - 1, 40], [left + 1, 40]);
  poly(C.carLight, [left, 24], [right, 24], [right, 26], [left, 26]);
  poly(C.carTrim, [left + 5, 28], [right - 5, 28], [right - 6, 36], [left + 6, 36]);

  // Lamps, plate and exhausts.
  for (const side of [-1, 1]) {
    oval(tail + side * (half - 10), 32, 4, 4, C.lamp);
    oval(tail + side * (half - 20), 32, 4, 4, C.lamp);
    oval(tail + side * (half - 20), 32, 1.5, 1.5, C.amber);
    oval(tail + side * 12, 42, 2.5, 2, C.carChrome);
    oval(tail + side * 12, 42, 1.2, 1, C.carOutline);
  }
  poly(C.carChrome, [tail - 8, 30], [tail + 8, 30], [tail + 8, 35], [tail - 8, 35]);

  return b.finish();
}

/** Tyre seen from behind. The tread rows animate through the palette. */
function tyre(b: Bitmap, mx: (x: number) => number, x0: number, x1: number, y0: number, y1: number): void {
  for (let y = y0; y < y1; y++) {
    // Slightly rounded shoulders.
    const inset = y === y0 || y === y1 - 1 ? 2 : 0;
    const color = Math.floor(y / 2) % 2 ? C.treadA : C.treadB;
    b.poly([[mx(x0 + inset), y], [mx(x1 - inset), y], [mx(x1 - inset), y + 1], [mx(x0 + inset), y + 1]], color);
  }
}

/** Head and shoulders above the seat. `wind` > 0 gives long, blowing hair. */
function person(b: Bitmap, x: number, hair: number, wind: number): void {
  b.ellipse(x, 21, 9, 7, C.shirt);
  b.poly([[x - 2, 11], [x + 2, 11], [x + 2, 16], [x - 2, 16]], C.skin);
  b.ellipse(x, 7.5, 5, 5.5, hair);
  b.ellipse(x - 4.5, 9, 1, 1.5, C.skin);
  b.ellipse(x + 4.5, 9, 1, 1.5, C.skin);
  if (wind > 0) {
    const w = wind - 1;
    b.ellipse(x, 11, 6.5, 5, hair);
    b.ellipse(x + 6, 9 - w * 2, 4, 2.5, hair);
    b.ellipse(x - 5 - w, 12 + w, 3, 3, hair);
  }
  // Seat back.
  b.poly([[x - 8, 17], [x + 8, 17], [x + 9, 22], [x - 9, 22]], C.carTrim);
}

/** Indexed [turn + MAX_TURN][gust]. */
const FRAMES: readonly (readonly Sprite[])[] = Array.from({ length: MAX_TURN * 2 + 1 }, (_, i) => [
  paintCar(i - MAX_TURN, 0),
  paintCar(i - MAX_TURN, 1),
]);

export function carFrame(turn: number, gust: number): Sprite {
  return FRAMES[turn + MAX_TURN][gust];
}
