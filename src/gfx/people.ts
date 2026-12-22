import { Bitmap, type Sprite } from './bitmap';
import { C } from './palette';

export type Person = 'driver' | 'passenger';

const LOOKS = {
  driver: { hair: C.hairDark, top: C.shirt, legs: C.jeans },
  passenger: { hair: C.hairFair, top: C.dress, legs: C.skin },
} as const;

const SIZE = 48;
export const TUMBLE_FRAMES = 8;

/** Flying through the air, arms and legs out. */
function paintTumble(who: Person, frame: number): Sprite {
  const b = new Bitmap(SIZE, SIZE);
  const { hair, top, legs } = LOOKS[who];
  const angle = (frame / TUMBLE_FRAMES) * Math.PI * 2;
  const mid = SIZE / 2;
  // (along, across) the body, turned by the angle. The head is at positive `along`.
  const at = (along: number, across: number) =>
    [mid + along * Math.sin(angle) + across * Math.cos(angle), mid - along * Math.cos(angle) + across * Math.sin(angle)] as const;
  const limb = (from: readonly [number, number], to: readonly [number, number], color: number, width: number) =>
    b.line(...from, ...to, color, width);
  limb(at(-5, -3), at(-18, -8), legs, 4);
  limb(at(-5, 3), at(-16, 9), legs, 4);
  limb(at(6, -4), at(12, -13), C.skin, 3);
  limb(at(6, 4), at(9, 14), C.skin, 3);
  limb(at(-6, 0), at(7, 0), top, 9);
  b.ellipse(...at(14, 0), 5, 5, C.skin);
  b.ellipse(...at(16, 0), 5.5, 5, hair);
  return b.finish();
}

/** Sitting on the ground after the crash. The arm moves between the two frames. */
function paintSitting(who: Person, frame: number): Sprite {
  const b = new Bitmap(SIZE, SIZE);
  const { hair, top, legs } = LOOKS[who];
  // The driver sits on the left and looks right, the passenger the other way.
  const dir = who === 'driver' ? 1 : -1;
  const x = (dx: number) => 24 + dx * dir;
  b.line(x(-4), 42, x(8), 36, legs, 5);
  b.line(x(8), 36, x(15), 45, legs, 5);
  b.line(x(-4), 44, x(12), 45, legs, 4);
  b.ellipse(x(16), 45, 3, 2.5, C.ink);
  b.poly([[x(-9), 24], [x(1), 23], [x(3), 45], [x(-9), 46]], top);
  if (who === 'passenger') {
    // Long hair behind, one arm wagging a finger at the driver.
    b.ellipse(x(-7), 20, 5, 9, hair);
    b.line(x(-2), 27, x(9), frame ? 18 : 25, C.skin, 3);
    b.line(x(9), frame ? 18 : 25, x(13), frame ? 11 : 21, C.skin, 2);
  } else {
    // Rubbing a sore head.
    b.line(x(-5), 28, x(-12), 20, C.skin, 3);
    b.line(x(-12), 20, x(-5), frame ? 9 : 12, C.skin, 3);
  }
  b.ellipse(x(-2), 16, 6, 7, C.skin);
  b.ellipse(x(-4), 12.5, 7, 5.5, hair);
  b.rect(Math.round(x(2)), 16, 1, 2, C.ink);
  return b.finish();
}

const both = (paint: (who: Person, frame: number) => Sprite, n: number): Record<Person, Sprite[]> => {
  const frames = (who: Person) => Array.from({ length: n }, (_, i) => paint(who, i));
  return { driver: frames('driver'), passenger: frames('passenger') };
};
const TUMBLE = both(paintTumble, TUMBLE_FRAMES);
const SITTING = both(paintSitting, 2);

export function tumbleFrame(who: Person, frame: number): Sprite {
  return TUMBLE[who][frame % TUMBLE_FRAMES];
}

export function sittingFrame(who: Person, frame: number): Sprite {
  return SITTING[who][frame % 2];
}
