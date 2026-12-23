import { Bitmap, type Point, type Sprite } from './bitmap';
import { C } from './palette';

/** People and props of the start and the endings. Everyone is about as tall as the car is long on screen. */

export type Role = 'driver' | 'passenger' | 'host' | 'flagman' | 'fanA' | 'fanB';

interface Look {
  hair: number;
  longHair?: boolean;
  top: number;
  /** Trousers, or bare legs under a dress. */
  legs: number;
  dress?: boolean;
  bowTie?: boolean;
}

const LOOKS: Record<Role, Look> = {
  driver: { hair: C.hairDark, top: C.shirt, legs: C.jeans },
  passenger: { hair: C.hairFair, longHair: true, top: C.dress, legs: C.skin, dress: true },
  host: { hair: C.rockDark, top: C.ink, legs: C.ink, bowTie: true },
  flagman: { hair: C.woodDark, top: C.paintYellow, legs: C.white },
  fanA: { hair: C.ink, top: C.paintTeal, legs: C.jeans },
  fanB: { hair: C.woodDark, longHair: true, top: C.paintYellow, legs: C.jeans },
};

/** Hands as [sideways, height above the ground] in pixels, for the left and right of the picture. */
interface PoseDef {
  left: Point;
  right: Point;
  /** Feet apart, in pixels. */
  stride?: number;
  head?: 'down' | 'up';
  mouth?: 'open' | 'smile' | 'sad';
}

const POSES = {
  stand: { left: [-12, 27], right: [12, 27] },
  walkA: { left: [-10, 29], right: [13, 31], stride: 9 },
  walkB: { left: [-13, 31], right: [10, 29], stride: 2 },
  /** Holding something in front of the chest. */
  hold: { left: [-5, 36], right: [5, 36], mouth: 'smile' },
  holdA: { left: [-5, 36], right: [5, 36], stride: 9, mouth: 'smile' },
  holdB: { left: [-5, 36], right: [5, 36], stride: 2, mouth: 'smile' },
  /** Holding something up over the head. */
  lift: { left: [-8, 68], right: [8, 68], mouth: 'open', head: 'up' },
  cheerA: { left: [-15, 64], right: [15, 64], mouth: 'open' },
  cheerB: { left: [-17, 55], right: [17, 55], mouth: 'open' },
  clapA: { left: [-8, 41], right: [8, 41], mouth: 'smile' },
  clapB: { left: [-1, 42], right: [1, 42], mouth: 'smile' },
  /** Hands on hips. */
  hips: { left: [-7, 30], right: [7, 30], mouth: 'sad' },
  scratchA: { left: [-12, 27], right: [8, 58], mouth: 'sad' },
  scratchB: { left: [-12, 27], right: [5, 61], mouth: 'sad' },
  horror: { left: [-7, 52], right: [7, 52], mouth: 'open' },
  /** The man at the start. startFlag goes into his right hand in the picture. */
  flagReady: { left: [-7, 30], right: [17, 34] },
  flagLow: { left: [-15, 58], right: [21, 44], mouth: 'open' },
  flagHigh: { left: [-13, 62], right: [15, 62], mouth: 'open' },
  droop: { left: [-7, 24], right: [7, 24], head: 'down', mouth: 'sad' },
  reach: { left: [-19, 45], right: [10, 30], mouth: 'open' },
  rubA: { left: [-6, 36], right: [3, 40], mouth: 'smile' },
  rubB: { left: [-6, 36], right: [-3, 39], mouth: 'smile' },
  laughA: { left: [-3, 32], right: [3, 32], mouth: 'open', head: 'down' },
  laughB: { left: [-4, 34], right: [4, 34], mouth: 'open', head: 'up' },
} as const satisfies Record<string, PoseDef>;

export type Pose = keyof typeof POSES;

const W = 52;
const H = 76;

function paintPerson(look: Look, pose: PoseDef): Sprite {
  const b = new Bitmap(W, H);
  const mid = W / 2;
  const at = (x: number, up: number): Point => [mid + x, H - up];
  const line = (from: Point, to: Point, color: number, width: number) => b.line(...from, ...to, color, width);
  const nod = pose.head === 'down' ? -3 : pose.head === 'up' ? 1 : 0;

  if (look.longHair) b.ellipse(...at(0, 50 + nod), 8, 11, look.hair);
  // Legs and shoes.
  const stride = (pose.stride ?? 5) / 2;
  for (const s of [-1, 1]) {
    line(at(s * 2.5, 28), at(s * (stride + 1), 3), look.legs, 5);
    b.ellipse(...at(s * (stride + 1.5), 2), 4, 2, look.dress ? C.paintRed : C.ink);
  }
  // Body.
  b.poly([at(-7, 47), at(7, 47), at(6, 27), at(-6, 27)], look.top);
  if (look.dress) b.poly([at(-5, 33), at(5, 33), at(9, 17), at(-9, 17)], look.top);
  else b.rect(mid - 6, H - 28, 12, 2, C.woodDark);
  if (look.bowTie) {
    b.poly([at(-4, 47), at(4, 47), at(0, 34)], C.white);
    b.poly([at(-4, 47), at(-4, 43), at(4, 47), at(4, 43)], C.paintRed);
  }
  // Head and neck.
  b.rect(mid - 2, H - 50, 4, 5, C.skin);
  b.ellipse(...at(0, 56 + nod), 6, 7, C.skin);
  b.ellipse(...at(0, 60 + nod), 6.5, 4, look.hair);
  for (const s of [-1, 1]) {
    if (look.longHair) b.ellipse(...at(s * 6, 54 + nod), 2, 7, look.hair);
    b.rect(Math.round(mid + s * 2.5 - 0.5), H - 56 - nod, 1, 2, C.ink);
  }
  const mouthY = H - 52 - nod;
  if (pose.mouth === 'open') b.rect(mid - 1, mouthY - 1, 3, 3, C.lampShade);
  else {
    b.rect(mid - 1, mouthY, 3, 1, C.lampShade);
    const corner = pose.mouth === 'smile' ? -1 : pose.mouth === 'sad' ? 1 : 0;
    if (corner) for (const x of [-2, 2]) b.set(mid + x, mouthY + corner, C.lampShade);
  }
  // Arms last, with the elbows out: sleeve, then forearm and hand.
  for (const [s, [hx, hy]] of [[-1, pose.left], [1, pose.right]] as const) {
    const shoulder = [s * 7, 44] as const;
    const reach = Math.hypot(hx - shoulder[0], hy - shoulder[1]);
    const bend = Math.max(0, 23 - reach) * 0.55;
    const elbow = [(shoulder[0] + hx) / 2 + s * bend, (shoulder[1] + hy) / 2 - bend * 0.5] as const;
    line(at(...shoulder), at(...elbow), look.top, 4);
    line(at(...elbow), at(hx, hy), C.skin, 3);
    b.ellipse(...at(hx, hy), 2.2, 2.2, C.skin);
  }
  return b.finish();
}

const people = new Map<string, Sprite>();

/** Painted when first needed, so the endings cost nothing at startup. */
export function person(role: Role, pose: Pose): Sprite {
  const key = role + pose;
  let sprite = people.get(key);
  if (!sprite) people.set(key, (sprite = paintPerson(LOOKS[role], POSES[pose])));
  return sprite;
}

const once = <T>(paint: () => T): (() => T) => {
  let made: T | undefined;
  return () => (made ??= paint());
};

export const trophy = once(() => {
  const b = new Bitmap(30, 34);
  for (const s of [-1, 1]) {
    b.ellipse(15 + s * 9, 9, 5, 6, C.goldBase);
    b.ellipse(15 + s * 9, 9, 3, 4, 0);
  }
  b.poly([[5, 1], [25, 1], [22, 15], [17, 20], [13, 20], [8, 15]], C.goldBase);
  b.poly([[7, 1], [13, 1], [13, 18], [9, 14]], C.goldLight);
  b.rect(4, 0, 22, 2, C.goldLight);
  b.rect(13, 20, 4, 6, C.goldDark);
  b.rect(9, 26, 12, 2, C.goldBase);
  b.rect(6, 28, 18, 6, C.woodDark);
  return b.finish();
});

export const lamp = once(() => {
  const b = new Bitmap(36, 20);
  b.ellipse(6, 10, 5, 5, C.goldDark);
  b.ellipse(6, 10, 3, 3, 0);
  b.ellipse(18, 12, 12, 5, C.goldBase);
  b.poly([[26, 9], [35, 3], [36, 6], [28, 15]], C.goldBase);
  b.ellipse(15, 10, 7, 2, C.goldLight);
  b.ellipse(18, 6, 5, 3, C.goldBase);
  b.rect(17, 1, 3, 3, C.goldLight);
  b.rect(12, 17, 12, 3, C.goldDark);
  return b.finish();
});

/** Rising out of the lamp: smoke below the waist, arms crossed or pointing. */
const paintGenie = (points: boolean) => {
  const b = new Bitmap(96, 124);
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const r = 1.5 + t * 15;
    b.ellipse(48 + Math.sin(t * 7) * 9 * (1 - t), 122 - t * 48, r, r * 0.55 + 1, i % 8 < 5 ? C.blueLight : C.box);
  }
  b.poly([[28, 36], [68, 36], [62, 76], [34, 76]], C.blueBase);
  b.poly([[28, 36], [40, 36], [40, 76], [34, 76]], C.blueLight);
  b.rect(33, 72, 30, 6, C.paintRed);
  b.rect(45, 72, 7, 6, C.goldLight);
  // Head: beard, turban and a jewel.
  b.rect(43, 28, 10, 9, C.blueBase);
  b.ellipse(48, 20, 11, 12, C.blueLight);
  b.poly([[39, 26], [57, 26], [48, 40]], C.ink);
  b.rect(44, 26, 8, 2, C.white);
  for (const x of [42, 51]) {
    b.rect(x, 17, 4, 3, C.white);
    b.rect(x + 1, 18, 2, 2, C.ink);
    b.rect(x - 1, 14, 6, 1, C.ink);
  }
  b.ellipse(48, 8, 13, 7, C.white);
  b.line(37, 10, 57, 5, C.boxShade);
  b.line(39, 5, 59, 10, C.boxShade);
  b.ellipse(48, 7, 3, 3.5, C.paintRed);
  if (points) {
    b.line(30, 42, 16, 46, C.blueLight, 9);
    b.line(16, 46, 2, 40, C.blueLight, 7);
    b.rect(8, 38, 5, 11, C.goldBase);
    b.line(66, 42, 74, 56, C.blueBase, 9);
    b.line(74, 56, 62, 66, C.blueBase, 7);
  } else {
    b.line(29, 42, 26, 56, C.blueLight, 9);
    b.line(67, 42, 70, 56, C.blueBase, 9);
    b.line(26, 58, 60, 52, C.blueLight, 8);
    b.line(70, 58, 38, 50, C.blueBase, 8);
    b.rect(54, 48, 5, 10, C.goldBase);
  }
  return b.finish();
};
export const genie = once(() => ({ still: paintGenie(false), points: paintGenie(true) }));

const WHEEL_FRAMES = 6;
/** A loose wheel seen from the side, turning. */
const wheels = once(() =>
  Array.from({ length: WHEEL_FRAMES }, (_, i) => {
    const b = new Bitmap(32, 32);
    b.ellipse(16, 16, 15, 15, C.carOutline);
    b.ellipse(16, 16, 13, 13, C.carTrim);
    b.ellipse(16, 16, 8.5, 8.5, C.carChrome);
    for (let k = 0; k < 5; k++) {
      const a = ((k + i / WHEEL_FRAMES) / 5) * Math.PI * 2;
      b.line(16, 16, 16 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, C.carTrim, 2);
    }
    b.ellipse(16, 16, 2.5, 2.5, C.carOutline);
    return b.finish();
  }),
);
export const looseWheel = (turn: number): Sprite => wheels()[((Math.floor(turn) % WHEEL_FRAMES) + WHEEL_FRAMES) % WHEEL_FRAMES];

/** The wheel lying flat. */
export const flatWheel = once(() => {
  const b = new Bitmap(36, 14);
  b.ellipse(18, 8, 17, 6, C.carOutline);
  b.ellipse(18, 6, 17, 6, C.carTrim);
  b.ellipse(18, 6, 9, 3, C.carChrome);
  return b.finish();
});

export const steeringWheel = once(() => {
  const b = new Bitmap(22, 22);
  b.ellipse(11, 11, 10.5, 10.5, C.woodDark);
  b.ellipse(11, 11, 8, 8, 0);
  b.rect(2, 10, 18, 2, C.carChrome);
  b.rect(10, 10, 2, 10, C.carChrome);
  b.ellipse(11, 11, 3, 3, C.carChrome);
  return b.finish();
});

/** Rear bumper, or whatever that was. */
export const bumper = once(() => {
  const b = new Bitmap(74, 12);
  b.poly([[0, 2], [74, 2], [70, 11], [4, 11]], C.carOutline);
  b.poly([[1, 2], [73, 2], [71, 7], [3, 7]], C.carBase);
  b.rect(30, 3, 14, 5, C.carChrome);
  return b.finish();
});

export const podium = once(() => {
  const b = new Bitmap(120, 34);
  b.rect(0, 6, 120, 28, C.pearlDark);
  b.rect(2, 8, 116, 24, C.white);
  b.rect(0, 0, 120, 7, C.paintRed);
  b.rect(0, 5, 120, 2, C.lampShade);
  for (let x = 6; x < 114; x += 12) b.rect(x, 12, 6, 16, (x / 12) % 2 < 1 ? C.paintBlue : C.paintYellow);
  b.rect(48, 9, 24, 22, C.white);
  b.text('1', 53, 13, C.ink, 2);
  return b.finish();
});

export const bottle = once(() => {
  const b = new Bitmap(10, 26);
  b.rect(1, 9, 8, 17, C.pineDark);
  b.rect(3, 2, 4, 9, C.pine);
  b.rect(3, 0, 4, 4, C.goldLight);
  b.rect(1, 14, 8, 6, C.white);
  return b.finish();
});

export const heart = once(() => {
  const b = new Bitmap(13, 12);
  b.ellipse(3.5, 4, 3.5, 3.5, C.dress);
  b.ellipse(9.5, 4, 3.5, 3.5, C.dress);
  b.poly([[0.2, 5], [12.8, 5], [6.5, 12]], C.dress);
  return b.finish();
});

/** The flag of the start, held at the bottom centre. It hangs until it is waved. */
const flags = once(() => {
  const paint = (cloth: (x: number) => number, tip: Point, hang: boolean) => {
    const b = new Bitmap(84, 50);
    const [tx, ty] = tip;
    b.line(42, 49, tx, ty, C.woodDark, 2);
    const w = hang ? 13 : 26;
    const h = hang ? 28 : 19;
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {
        const light = (Math.floor(x / (hang ? 4 : 5)) + Math.floor(y / 5)) % 2 === 0;
        b.set(tx + 2 + x, ty + y + Math.round(cloth(x)), light ? C.white : C.ink);
      }
    }
    return b.finish();
  };
  return {
    still: paint((x) => x * 0.7, [47, 6], true),
    waved: [paint((x) => Math.sin(x / 4) * 2 + 3, [50, 6], false), paint((x) => Math.sin(x / 4 + 2.5) * 2.5 + 3, [44, 4], false)],
  };
});
export const startFlag = (waving: boolean, frame: number): Sprite => (waving ? flags().waved[frame % 2] : flags().still);

const gantries = once(() =>
  [0, 1, 2, 3, 4].map((state) => {
    const w = 300;
    const h = 150;
    const b = new Bitmap(w, h);
    for (const x of [2, w - 12]) {
      b.rect(x, 10, 10, h - 10, C.pearlDark);
      b.rect(x + 2, 10, 3, h - 10, C.pearlLight);
      for (let y = 40; y < h; y += 24) b.rect(x, y, 10, 10, C.paintRed);
    }
    b.rect(0, 6, w, 30, C.ink);
    b.rect(2, 8, w - 4, 26, C.paintBlue);
    // Chequered ends, the name in the middle.
    for (let x = 0; x < 48; x++) {
      for (let y = 0; y < 26; y++) {
        const color = (Math.floor(x / 6) + Math.floor(y / 6.5)) % 2 ? C.ink : C.white;
        b.set(4 + x, 8 + y, color);
        b.set(w - 5 - x, 8 + y, color);
      }
    }
    b.text('START', Math.round((w - 5 * 24) / 2), 11, C.white, 3);
    // Three lamps in a box below.
    b.rect(w / 2 - 50, 38, 100, 36, C.ink);
    b.rect(w / 2 - 48, 40, 96, 32, C.carTrim);
    for (let i = 0; i < 3; i++) {
      const x = w / 2 + (i - 1) * 31;
      const green = state === 4;
      const on = green || i < state;
      b.ellipse(x, 56, 14, 14, C.ink);
      b.ellipse(x, 56, 12, 12, !on ? C.dim : green ? C.green : C.red);
      if (on) b.ellipse(x - 3, 52, 4, 3.5, C.white);
    }
    return b.finish();
  }),
);
/** The gantry over the start, with this many red lights on, or all of them green. */
export const startGantry = (lights: number | 'green'): Sprite => gantries()[lights === 'green' ? 4 : lights];
