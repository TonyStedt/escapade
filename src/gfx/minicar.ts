import { Bitmap, type Sprite } from './bitmap';
import { C } from './palette';

const PAINTS = [
  [C.carBase, C.carDark],
  [C.blueBase, C.blueDark],
  [C.goldBase, C.goldDark],
  [C.pearlLight, C.pearlDark],
  [C.greenBase, C.greenDark],
  [C.orangeBase, C.orangeDark],
] as const;

/** Small cars seen from the side, driving to the right. The first is the player's: red and open. */
const cars = PAINTS.map(([base, dark], i) => {
  const b = new Bitmap(24, 10);
  if (i === 0) {
    b.rect(9, 1, 3, 3, C.hairDark);
    b.rect(13, 1, 3, 3, C.hairFair);
    b.line(16, 1, 18, 4, C.glass);
  } else {
    b.poly([[6, 4], [9, 0], [16, 0], [19, 4]], dark);
    b.poly([[8, 4], [10, 1], [12, 1], [12, 4]], C.glass);
    b.poly([[13, 4], [13, 1], [15, 1], [17, 4]], C.glass);
  }
  b.poly([[0, 4], [18, 4], [24, 6], [24, 8], [0, 8]], base);
  b.rect(0, 7, 24, 1, dark);
  for (const x of [5, 18]) {
    b.ellipse(x, 7.5, 2.5, 2.5, C.ink);
    b.set(x, 7, C.carChrome);
  }
  return b.finish();
});
export const miniCar = (n: number): Sprite => cars[n % cars.length];
