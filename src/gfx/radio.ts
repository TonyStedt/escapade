import { Bitmap, type Sprite } from './bitmap';
import { C } from './palette';

/** The radio's face. Its parts, from its top-left corner. */
export const RADIO = {
  w: 264,
  h: 92,
  /** The tuning window, and the needle's way across it. */
  dial: { x: 44, y: 10, w: 176, h: 28 },
  /** Where the name of the song is shown. */
  display: { x: 44, y: 44, w: 176, h: 14 },
  knobs: [[22, 40], [242, 40]],
  buttons: { x: 66, y: 66, w: 40, h: 16, gap: 6 },
} as const;

/** @param lit the station button that is pressed in */
function paintRadio(lit: number): Sprite {
  const { w, h, dial, display, buttons } = RADIO;
  const b = new Bitmap(w, h);
  b.rect(0, 0, w, h, C.ink);
  b.rect(1, 1, w - 2, h - 2, C.carChrome);
  b.rect(3, 3, w - 6, h - 6, C.carTrim);

  b.rect(dial.x - 2, dial.y - 2, dial.w + 4, dial.h + 4, C.carChrome);
  b.rect(dial.x, dial.y, dial.w, dial.h, C.goldLight);
  b.rect(dial.x, dial.y, dial.w, 3, C.goldBase);
  for (let i = 0; i <= 40; i++) {
    const tall = i % 8 === 0;
    b.rect(dial.x + 8 + i * 4, dial.y + 16, 1, tall ? 9 : 5, C.ink);
    if (tall && i < 40) b.text(String(88 + i / 2), dial.x + 10 + i * 4, dial.y + 5, C.woodDark);
  }
  b.rect(display.x - 2, display.y - 2, display.w + 4, display.h + 4, C.carChrome);
  b.rect(display.x, display.y, display.w, display.h, C.ink);

  for (let i = 0; i < 3; i++) {
    const x = buttons.x + i * (buttons.w + buttons.gap);
    const down = i === lit;
    b.rect(x - 1, buttons.y - 1, buttons.w + 2, buttons.h + 2, C.ink);
    b.rect(x, buttons.y + (down ? 1 : 0), buttons.w, buttons.h - (down ? 1 : 0), down ? C.orangeBase : C.pearlDark);
    if (!down) b.rect(x, buttons.y, buttons.w, 2, C.white);
    b.text(String(i + 1), x + buttons.w / 2 - 4, buttons.y + 5, down ? C.white : C.ink);
  }
  return b.finish();
}
const faces = [0, 1, 2].map(paintRadio);
export const radioFace = (lit: number): Sprite => faces[lit];

const KNOB_FRAMES = 24;
const knobs = Array.from({ length: KNOB_FRAMES }, (_, i) => {
  const b = new Bitmap(32, 32);
  b.ellipse(16, 16, 15.5, 15.5, C.ink);
  b.ellipse(16, 16, 14, 14, C.carChrome);
  b.ellipse(16, 16, 11, 11, C.pearlDark);
  b.ellipse(15, 15, 9, 9, C.pearlBase);
  const a = (i / KNOB_FRAMES) * Math.PI * 2;
  b.line(16 + Math.sin(a) * 5, 16 - Math.cos(a) * 5, 16 + Math.sin(a) * 12, 16 - Math.cos(a) * 12, C.paintRed, 2);
  return b.finish();
});
/** @param turn in full turns, clockwise */
export function knob(turn: number): Sprite {
  return knobs[((Math.round(turn * KNOB_FRAMES) % KNOB_FRAMES) + KNOB_FRAMES) % KNOB_FRAMES];
}
