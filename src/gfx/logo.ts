import { Bitmap, type Point, type Sprite } from './bitmap';
import { C } from './palette';

/** The letters of the title, our own design: an outline and the hole in it, on a grid 40 high. */
const LETTERS: Record<string, { shape: readonly Point[]; hole?: readonly Point[] }> = {
  E: { shape: [[0, 0], [26, 0], [26, 9], [10, 9], [10, 15], [22, 15], [22, 24], [10, 24], [10, 31], [26, 31], [26, 40], [0, 40]] },
  S: {
    shape: [
      [6, 0], [26, 0], [26, 9], [11, 9], [10, 10], [10, 14], [11, 15], [20, 15], [26, 21], [26, 34],
      [20, 40], [0, 40], [0, 31], [15, 31], [16, 30], [16, 25], [15, 24], [6, 24], [0, 18], [0, 6],
    ],
  },
  C: { shape: [[7, 0], [26, 0], [26, 9], [12, 9], [10, 11], [10, 29], [12, 31], [26, 31], [26, 40], [7, 40], [0, 33], [0, 7]] },
  A: { shape: [[8, 0], [19, 0], [28, 40], [18, 40], [16.5, 32], [10.5, 32], [9, 40], [-1, 40]], hole: [[13.5, 9], [15.5, 24], [11.5, 24]] },
  P: {
    shape: [[0, 0], [20, 0], [26, 6], [26, 21], [20, 27], [10, 27], [10, 40], [0, 40]],
    hole: [[10, 9], [15, 9], [16, 10], [16, 17], [15, 18], [10, 18]],
  },
  D: {
    shape: [[0, 0], [18, 0], [26, 8], [26, 32], [18, 40], [0, 40]],
    hole: [[10, 9], [14, 9], [16, 11], [16, 29], [14, 31], [10, 31]],
  },
};
const TITLE = 'ESCAPADE';
const ADVANCE = 31;
/** The letters lean forward by this much from foot to top. */
const LEAN = 11;
/** From the top of the letters down: a sunset. */
const FILL = [
  [5, C.white],
  [13, C.paintYellow],
  [21, C.goldBase],
  [29, C.orangeLight],
  [35, C.orangeBase],
  [40, C.paintRed],
] as const;

function paintLogo(): Sprite {
  const w = TITLE.length * ADVANCE + LEAN + 12;
  const h = 58;
  const mask = new Bitmap(w, h);
  [...TITLE].forEach((letter, i) => {
    const { shape, hole } = LETTERS[letter];
    const move = ([x, y]: Point): Point => [4 + i * ADVANCE + x + LEAN * (1 - y / 40), 4 + y];
    mask.poly(shape.map(move), 1);
    if (hole) mask.poly(hole.map(move), 0);
  });
  const lit = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h && mask.data[y * w + x] === 1;

  const b = new Bitmap(w, h);
  // A speed line under the letters, then their shadow, outline and fill.
  b.poly([[10, 52], [w - 2, 52], [w - 6, 56], [0, 56]], C.ink);
  b.poly([[13, 53], [w - 5, 53], [w - 7, 55], [6, 55]], C.paintRed);
  const each = (visit: (x: number, y: number) => void) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (lit(x, y)) visit(x, y);
  };
  each((x, y) => b.rect(x - 2, y - 2, 8, 8, C.ink));
  each((x, y) => b.rect(x + 1, y + 1, 3, 3, C.lampShade));
  each((x, y) => b.rect(x - 1, y - 1, 3, 3, C.ink));
  each((x, y) => b.set(x, y, FILL.find(([to]) => y - 4 < to)?.[1] ?? C.paintRed));
  return b.finish();
}

export const LOGO = paintLogo();
