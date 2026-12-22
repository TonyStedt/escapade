import { Bitmap, type Point, type Sprite } from './bitmap';
import { C } from './palette';

/**
 * The player's car: our own design, an open two-seater with a ducktail and four
 * round lamps, seen from behind. Each frame is painted from the same shapes, so
 * all the angles match.
 */
const CAR_W = 104;
const CAR_H = 50;
/** Hardest turn frame; frames run from -MAX_TURN (left) to MAX_TURN (right). */
export const MAX_TURN = 2;

/**
 * @param turn negative = left, positive = right
 * @param tilt -1 = nose down, 0 = level, 1 = nose up
 * @param gust which of the two hair frames, or null with nobody in it
 */
function paintCar(turn: number, tilt: number, gust: number | null): Sprite {
  const b = new Bitmap(CAR_W, CAR_H);
  const t = Math.abs(turn);
  const mid = CAR_W / 2;
  // Shapes are laid out for a right turn around x = 0 and mirrored for a left one.
  const mx = (x: number) => mid + (turn < 0 ? -x : x);
  // On a slope the parts further forward move up or down the most.
  const deckY = -tilt * 2;
  const cabinY = -tilt * 2;
  const screenY = -tilt * 3;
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
  if (t > 0) tyre(b, mx, right + flank - 13, right + flank - 3, 33 + deckY / 2, 46 + deckY / 2);
  poly(C.carOutline, [screen - 25, 5 + screenY], [screen + 25, 5 + screenY], [screen + 32, 22], [screen - 32, 22]);
  poly(C.glass, [screen - 23, 7 + screenY], [screen + 23, 7 + screenY], [screen + 29, 22], [screen - 29, 22]);

  // Cabin, seats and occupants. The driver always sits on the left.
  poly(C.carOutline, [cabin - 31, 16 + cabinY], [cabin + 31, 16 + cabinY], [cabin + 34, 23], [cabin - 34, 23]);
  if (gust !== null) {
    person(b, mx(cabin) - 14, cabinY, C.hairDark, 0);
    person(b, mx(cabin) + 14, cabinY, C.hairFair, gust + 1);
  }
  for (const x of [mx(cabin) - 14, mx(cabin) + 14]) {
    b.poly([[x - 8, 17 + cabinY], [x + 8, 17 + cabinY], [x + 9, 23], [x - 9, 23]], C.carTrim);
  }

  // Inside flank with an air intake.
  if (t > 0) {
    const r = right;
    poly(C.carBase, [r - 9, 20 + deckY], [r + flank - 6, 20 + deckY], [r + flank, 26], [r, 26]);
    poly(C.carDark, [r, 25], [r + flank, 25], [r + flank, 38], [r, 41]);
    poly(C.carOutline, [r + 2, 29], [r + flank - 3, 29], [r + flank - 3, 34], [r + 2, 35]);
  }

  // Rear deck with cooling slots.
  const front = 19 + deckY;
  poly(C.carBase, [left + 9 + cabin, front], [right - 9 + cabin, front], [right, 26], [left, 26]);
  poly(C.carLight, [left + 9 + cabin, front], [right - 9 + cabin, front], [right - 7, front + 2], [left + 7, front + 2]);
  // With the nose down the deck is too thin on screen for the second slot.
  for (const y of tilt < 0 ? [front + 2] : [front + 2, front + 4]) {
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
function person(b: Bitmap, x: number, dy: number, hair: number, wind: number): void {
  b.ellipse(x, 21 + dy, 9, 7, C.shirt);
  b.poly([[x - 2, 11 + dy], [x + 2, 11 + dy], [x + 2, 16 + dy], [x - 2, 16 + dy]], C.skin);
  b.ellipse(x, 7.5 + dy, 5, 5.5, hair);
  b.ellipse(x - 4.5, 9 + dy, 1, 1.5, C.skin);
  b.ellipse(x + 4.5, 9 + dy, 1, 1.5, C.skin);
  if (wind > 0) {
    const w = wind - 1;
    b.ellipse(x, 11 + dy, 6.5, 5, hair);
    b.ellipse(x + 6, 9 + dy - w * 2, 4, 2.5, hair);
    b.ellipse(x - 5 - w, 12 + dy + w, 3, 3, hair);
  }
}

const EMPTY = paintCar(0, 0, null);
/** Parked, with nobody in it. */
export const emptyCar = (): Sprite => EMPTY;

/** Indexed [turn + MAX_TURN][tilt + 1][gust]. */
const FRAMES: readonly (readonly (readonly Sprite[])[])[] = Array.from(
  { length: MAX_TURN * 2 + 1 },
  (_, i) => [-1, 0, 1].map((tilt) => [0, 1].map((gust) => paintCar(i - MAX_TURN, tilt, gust))),
);

export function carFrame(turn: number, tilt: number, gust: number): Sprite {
  return FRAMES[turn + MAX_TURN][tilt + 1][gust];
}
