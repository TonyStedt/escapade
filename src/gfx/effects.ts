import { Bitmap, type Sprite } from './bitmap';
import { C } from './palette';

export type Puff = 'smoke' | 'dust';

const SIZE = 28;
export const PUFF_FRAMES = 4;

/** A cloud of smoke or dust that grows and breaks up over four frames. */
function paintPuff(kind: Puff, frame: number): Sprite {
  const b = new Bitmap(SIZE, SIZE);
  const [light, shade] = kind === 'smoke' ? [C.smoke, C.smokeShade] : [C.dust, C.dustShade];
  const r = 4 + frame * 1.6;
  const rise = SIZE - 6 - frame * 3;
  const lobes = [[-1, 0], [1, 0.2], [0, -0.9], [-0.4, 0.5], [0.9, -0.6]] as const;
  for (const [dx, dy] of lobes) b.ellipse(SIZE / 2 + dx * r * 0.9, rise + dy * r * 0.8 + 1.5, r * 0.8, r * 0.7, shade);
  for (const [dx, dy] of lobes) b.ellipse(SIZE / 2 + dx * r * 0.9, rise + dy * r * 0.8, r * 0.65, r * 0.55, light);
  // Later frames thin out in a checker pattern.
  if (frame >= 2) {
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) if (frame === 2 ? (x + y) % 3 === 0 : (x + y) % 2 === 0) b.set(x, y, 0);
    }
  }
  return b.finish();
}

const paintAll = (kind: Puff) => Array.from({ length: PUFF_FRAMES }, (_, i) => paintPuff(kind, i));
const PUFFS: Record<Puff, readonly Sprite[]> = { smoke: paintAll('smoke'), dust: paintAll('dust') };

export function puffFrame(kind: Puff, frame: number): Sprite {
  return PUFFS[kind][frame % PUFF_FRAMES];
}
