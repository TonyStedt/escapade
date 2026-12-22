import { Rng } from '../core/rng';
import { Bitmap, type Point, type Sprite } from './bitmap';
import { C } from './palette';

/** Painters for the scenery of stages 4-1 to 5-5 and the goals. The sizes are set in scenery.ts. */

/** Blades of grass, reeds or scrub fanning out from one foot. */
export function paintBlades(w: number, h: number, seed: number, colors: readonly number[], heads = 0): Sprite {
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  for (const color of colors) {
    for (let i = 0; i < 10; i++) {
      const x = w * (0.15 + (i / 9) * 0.7) + rng.range(-2, 2);
      const top = rng.range(2, Math.floor(h * 0.6));
      b.line(w / 2 + (x - w / 2) * 0.5, h - 1, x, top, color);
      if (heads && i % 3 === 0) b.rect(Math.round(x) - 1, top - 1, 3, 7, heads);
    }
  }
  return b.finish();
}

/** Blocks of stone laid in courses, inside the pixels `inside` accepts. */
function masonry(b: Bitmap, inside: (x: number, y: number) => boolean, light: number, base: number, joint: number): void {
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) {
      if (!inside(x, y)) continue;
      const course = Math.floor(y / 9);
      const gap = y % 9 === 0 || (x + (course % 2) * 8) % 16 === 0;
      b.set(x, y, gap ? joint : y % 9 < 3 || (x * 7 + course * 5) % 48 < 12 ? light : base);
    }
  }
}

// ---- 4-1 Backcountry ----

export function paintDeadTree(): Sprite {
  const b = new Bitmap(104, 124);
  const rng = new Rng(6);
  const grow = (x: number, y: number, angle: number, length: number, width: number) => {
    const [x1, y1] = [x + Math.cos(angle) * length, y - Math.sin(angle) * length];
    b.line(x, y, x1, y1, C.trunkDark, width);
    if (width > 2) b.line(x - 1, y, x1 - 1, y1, C.rock, 1);
    if (width <= 1) return;
    const n = width > 4 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = (i / (n - 1) - 0.5) * 1.5 + rng.range(-10, 10) / 60;
      grow(x1, y1, angle + spread, length * (0.62 + rng.next() * 0.18), width - (width > 4 ? 3 : 1));
    }
  };
  grow(50, 124, 1.5, 44, 8);
  return b.finish();
}

/** A steel wind pump for a water tank. */
export function paintWindpump(): Sprite {
  const b = new Bitmap(72, 160);
  for (const s of [-1, 1]) b.line(36 + s * 3, 40, 36 + s * 18, 159, C.boxShade, 3);
  for (let i = 0; i < 6; i++) {
    const [y0, y1] = [44 + i * 19, 63 + i * 19];
    const half = (y: number) => 3 + ((y - 40) / 119) * 15;
    b.line(36 - half(y0), y0, 36 + half(y1), y1, C.rockDark);
    b.line(36 + half(y0), y0, 36 - half(y1), y1, C.rockDark);
  }
  b.poly([[40, 26], [66, 14], [70, 20], [66, 36]], C.paintRed);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const at = (r: number, turn: number): Point => [32 + Math.cos(a + turn) * r, 26 + Math.sin(a + turn) * r];
    b.poly([at(6, -0.2), at(25, -0.17), at(25, 0.17), at(6, 0.2)], i % 2 ? C.box : C.boxShade);
  }
  b.ellipse(32, 26, 4, 4, C.carTrim);
  // Tank at the foot.
  b.rect(44, 132, 28, 28, C.rockDark);
  for (let x = 45; x < 71; x += 4) b.rect(x, 133, 3, 27, C.rock);
  return b.finish();
}

/** Leaning posts with sagging wire. */
export function paintWireFence(): Sprite {
  const b = new Bitmap(92, 34);
  for (const drop of [7, 16]) {
    for (let x = 0; x < 92; x++) b.set(x, Math.round(drop + Math.sin(((x % 46) / 46) * Math.PI) * 3), C.rockDark);
  }
  for (const [x, lean] of [[8, -2], [46, 3], [84, 1]]) {
    b.line(x + lean, 1, x, 33, C.woodDark, 4);
    b.line(x + lean - 1, 1, x - 1, 33, C.rock);
  }
  return b.finish();
}

// ---- 4-2 Ancient City ----

/** A fluted column. A broken one ends in a jagged edge. */
export function paintColumn(h: number, broken: boolean): Sprite {
  const w = 40;
  const b = new Bitmap(w, h);
  const top = broken ? 4 : 16;
  for (let y = top; y < h - 12; y++) {
    const half = 11 + ((y - top) / h) * 2;
    for (let dx = -Math.floor(half); dx < half; dx++) {
      if (broken && y < top + 7 + Math.sin(dx) * 5 + dx * 0.4) continue;
      const flute = Math.floor(dx + half) % 5;
      const drum = (h - y) % 31 === 0;
      b.set(w / 2 + dx, y, drum || flute === 4 ? C.stoneDark : dx < 2 ? C.stoneLight : C.stone);
    }
  }
  if (!broken) {
    b.rect(3, 0, 34, 6, C.stoneLight);
    b.rect(3, 5, 34, 2, C.stoneDark);
    b.poly([[5, 7], [35, 7], [31, 16], [9, 16]], C.stone);
    for (const x of [8, 31]) b.ellipse(x, 11, 4, 4, C.stoneLight);
  }
  b.rect(5, h - 12, 30, 5, C.stoneLight);
  b.rect(2, h - 7, 36, 7, C.stone);
  b.rect(2, h - 2, 36, 2, C.stoneDark);
  return b.finish();
}

export function paintTemple(): Sprite {
  const [w, h] = [196, 118];
  const b = new Bitmap(w, h);
  b.rect(18, 40, 160, 64, C.stoneDark);
  b.rect(80, 58, 36, 46, C.ink);
  b.poly([[4, 34], [w / 2, 2], [w - 4, 34]], C.stoneLight);
  b.poly([[24, 31], [w / 2, 9], [w - 24, 31]], C.stone);
  b.ellipse(w / 2, 24, 9, 6, C.stoneDark);
  b.rect(6, 34, w - 12, 9, C.stoneLight);
  for (let x = 10; x < w - 10; x += 10) b.rect(x, 36, 4, 5, C.stoneDark);
  for (let i = 0; i < 6; i++) {
    const x = 14 + i * 31.2;
    b.rect(Math.round(x), 43, 14, 61, C.stoneLight);
    for (const dx of [4, 9, 12]) b.rect(Math.round(x) + dx, 47, 1, 54, C.stoneDark);
    b.rect(Math.round(x) - 2, 43, 18, 4, C.stone);
  }
  for (let i = 0; i < 3; i++) {
    b.rect(8 - i * 4, 104 + i * 5, w - 16 + i * 8, 5, i % 2 ? C.stone : C.stoneLight);
    b.rect(8 - i * 4, 108 + i * 5, w - 16 + i * 8, 1, C.stoneDark);
  }
  return b.finish();
}

/** What is left of a house: a ragged wall with arched windows. */
export function paintRuin(): Sprite {
  const [w, h] = [136, 88];
  const b = new Bitmap(w, h);
  const hole = (x: number, y: number, cx: number) => Math.abs(x - cx) < 9 && (y > 44 || Math.hypot(x - cx, y - 44) < 9) && y < 68;
  masonry(
    b,
    (x, y) => {
      const step = Math.floor(x / 11);
      const top = 6 + ((step * 37) % 23) + (x > 90 ? (x - 90) * 0.8 : 0);
      return y >= top && !hole(x, y, 34) && !hole(x, y, 74);
    },
    C.stoneLight,
    C.stone,
    C.stoneDark,
  );
  const rng = new Rng(2);
  for (let i = 0; i < 26; i++) b.ellipse(108 + rng.range(-12, 24), h - rng.range(0, 18), 5, 3, rng.pick([C.stone, C.stoneDark, C.leaf]));
  return b.finish();
}

export function paintCypress(): Sprite {
  const [w, h] = [36, 124];
  const b = new Bitmap(w, h);
  const rng = new Rng(14);
  b.rect(w / 2 - 2, h - 12, 5, 12, C.trunkDark);
  for (let y = 2; y < h - 6; y++) {
    const t = y / (h - 6);
    const half = 15 * Math.sin(Math.PI * t ** 0.62 * 0.93) + rng.next() * 2;
    for (let dx = -Math.floor(half); dx <= half; dx++) {
      const mottled = (y * 3 + dx * 5 + rng.int(4)) % 9 < 3;
      const color = dx < -half * 0.3 ? (mottled ? C.pine : C.pineLight) : dx > half * 0.4 || mottled ? C.pineDark : C.pine;
      b.set(w / 2 + dx, y, color);
    }
  }
  return b.finish();
}

// ---- 4-3 Golden Fields ----

/** A stretch of tall grain, made to stand in a row. */
export function paintGrain(): Sprite {
  const [w, h] = [112, 46];
  const b = new Bitmap(w, h);
  const rng = new Rng(31);
  b.rect(2, 20, w - 4, h - 20, C.thatchDark);
  for (let i = 0; i < 150; i++) {
    const x = 2 + rng.int(w - 5);
    const top = rng.range(2, 17);
    b.line(x, h - 1, x + rng.range(-1, 2), top + 6, rng.pick([C.thatch, C.thatchDark, C.wood]));
    b.rect(x, top, 2, 7, rng.pick([C.thatch, C.goldLight, C.thatch]));
  }
  return b.finish();
}

export function paintBale(): Sprite {
  const b = new Bitmap(60, 48);
  b.ellipse(35, 25, 23, 22, C.woodDark);
  b.ellipse(33, 25, 23, 22, C.thatchDark);
  b.ellipse(24, 25, 22, 22, C.thatch);
  for (let a = 0; a < 40; a += 0.06) {
    const r = 2 + a * 0.47;
    if (r < 20) b.set(Math.round(24 + Math.cos(a) * r), Math.round(25 + Math.sin(a) * r), C.thatchDark);
  }
  b.rect(8, 46, 44, 2, C.thatchDark);
  return b.finish();
}

/** Red barn with a silo beside it. */
export function paintBarn(): Sprite {
  const b = new Bitmap(188, 118);
  // Silo.
  b.ellipse(164, 26, 19, 20, C.pearlDark);
  b.rect(145, 26, 38, 92, C.pearlBase);
  b.rect(173, 26, 10, 92, C.pearlDark);
  for (let y = 34; y < 118; y += 12) b.rect(145, y, 38, 1, C.pearlDark);
  // Walls.
  b.poly([[10, 118], [10, 56], [32, 22], [72, 6], [112, 22], [134, 56], [134, 118]], C.paintRed);
  for (let x = 14; x < 134; x += 7) {
    for (let y = 24; y < 118; y++) if (b.data[y * b.w + x] === C.paintRed) b.set(x, y, C.lampShade);
  }
  // Roof edge, loft and doors with white trim.
  const edge: Point[] = [[4, 60], [30, 20], [72, 2], [114, 20], [140, 60]];
  for (let i = 0; i < 4; i++) b.line(...edge[i], ...edge[i + 1], C.white, 5);
  b.rect(58, 28, 28, 24, C.white);
  b.rect(61, 31, 22, 18, C.ink);
  b.rect(42, 66, 60, 52, C.white);
  b.rect(45, 69, 26, 49, C.lampShade);
  b.rect(73, 69, 26, 49, C.lampShade);
  for (const x of [45, 73]) {
    b.line(x, 69, x + 25, 117, C.white, 3);
    b.line(x + 25, 69, x, 117, C.white, 3);
  }
  return b.finish();
}

export function paintScarecrow(): Sprite {
  const b = new Bitmap(60, 84);
  b.rect(28, 20, 4, 64, C.woodDark);
  b.rect(4, 34, 52, 3, C.woodDark);
  b.poly([[12, 31], [48, 31], [48, 40], [41, 41], [43, 64], [17, 64], [19, 41], [12, 40]], C.paintBlue);
  b.rect(24, 48, 7, 7, C.paintRed);
  for (const x of [6, 50]) for (let i = 0; i < 4; i++) b.line(x + 2, 35, x + i * 2 - 2, 44, C.thatch);
  for (let x = 18; x < 43; x += 3) b.line(x, 62, x - 1, 70, C.thatch);
  b.ellipse(30, 20, 8, 8, C.sand);
  b.rect(26, 18, 2, 2, C.ink);
  b.rect(32, 18, 2, 2, C.ink);
  b.rect(27, 23, 7, 1, C.ink);
  b.poly([[16, 14], [44, 14], [37, 10], [35, 2], [25, 2], [23, 10]], C.woodDark);
  return b.finish();
}

// ---- 4-4 Harbor Town ----

/** White seaside house: `accent` colours the shutters, door and awning. */
export function paintTownHouse(h: number, accent: number, roof: number, awning: boolean): Sprite {
  const w = 112;
  const b = new Bitmap(w, h);
  b.rect(4, 14, w - 8, h - 14, C.white);
  b.rect(w - 22, 14, 18, h - 14, C.snowShade);
  // Roof tiles.
  b.poly([[0, 16], [8, 4], [w - 8, 4], [w, 16]], roof);
  for (let x = 4; x < w - 2; x += 6) b.line(x, 15, x + (w / 2 - x) * 0.1, 5, C.cliffDark);
  b.rect(4, 16, w - 8, 2, C.snowShade);
  for (let y = 26; y + 34 < h - 30; y += 34) {
    for (const x of [16, 48, 80]) {
      b.rect(x - 5, y, 5, 18, accent);
      b.rect(x + 12, y, 5, 18, accent);
      b.rect(x, y, 12, 18, C.ink);
      b.rect(x + 1, y + 1, 4, 16, C.glass);
      b.rect(x - 2, y + 20, 16, 3, C.woodDark);
      for (let i = 0; i < 5; i++) b.rect(x - 1 + i * 3, y + 18, 2, 3, i % 2 ? C.dress : C.leaf);
    }
  }
  b.rect(18, h - 34, 18, 34, accent);
  b.rect(31, h - 18, 2, 3, C.paintYellow);
  b.rect(54, h - 34, 40, 20, C.ink);
  b.rect(56, h - 32, 36, 16, C.glass);
  if (awning) {
    for (let x = 50; x < 98; x += 6) b.poly([[x + 2, h - 44], [x + 7, h - 44], [x + 6, h - 32], [x, h - 32]], (x / 6) % 2 < 1 ? C.white : accent);
  }
  return b.finish();
}

/** Bell tower with a blue dome. */
export function paintBellTower(): Sprite {
  const b = new Bitmap(70, 170);
  b.rect(10, 48, 50, 122, C.white);
  b.rect(48, 48, 12, 122, C.snowShade);
  b.ellipse(35, 36, 23, 25, C.blueDark);
  b.ellipse(33, 36, 21, 24, C.paintBlue);
  b.ellipse(27, 28, 7, 9, C.blueLight);
  b.rect(6, 38, 58, 12, C.white);
  b.rect(6, 48, 58, 2, C.snowShade);
  b.rect(33, 0, 3, 14, C.goldBase);
  b.rect(29, 4, 11, 3, C.goldBase);
  b.ellipse(35, 70, 10, 10, C.ink);
  b.rect(25, 70, 20, 20, C.ink);
  b.ellipse(35, 78, 6, 7, C.goldBase);
  b.rect(28, 83, 14, 3, C.goldDark);
  b.rect(26, 138, 18, 32, C.paintBlue);
  b.ellipse(35, 138, 9, 8, C.paintBlue);
  return b.finish();
}

export function paintFishingBoat(): Sprite {
  const b = new Bitmap(112, 84);
  b.rect(52, 2, 3, 62, C.woodDark);
  b.line(54, 6, 96, 58, C.woodDark);
  b.line(52, 6, 12, 56, C.woodDark);
  b.poly([[56, 8], [64, 12], [56, 17]], C.paintRed);
  b.rect(60, 38, 28, 22, C.white);
  b.rect(65, 43, 8, 8, C.ink);
  b.rect(77, 43, 8, 8, C.ink);
  b.rect(57, 34, 34, 5, C.paintRed);
  b.poly([[2, 52], [30, 60], [108, 56], [98, 80], [16, 80]], C.paintBlue);
  b.poly([[2, 52], [30, 60], [108, 56], [107, 61], [30, 65], [4, 57]], C.white);
  b.rect(12, 80, 90, 3, C.foam);
  return b.finish();
}

export function paintLamp(): Sprite {
  const b = new Bitmap(24, 92);
  b.rect(10, 16, 4, 76, C.ink);
  b.rect(6, 86, 12, 6, C.ink);
  b.poly([[5, 4], [19, 4], [16, 20], [8, 20]], C.goldLight);
  b.poly([[2, 5], [22, 5], [12, 0]], C.ink);
  b.rect(8, 20, 8, 3, C.ink);
  return b.finish();
}

// ---- 5-1 Wine Country ----

/** A row of vines on wires, made to stand in a row. */
export function paintVines(): Sprite {
  const [w, h] = [116, 44];
  const b = new Bitmap(w, h);
  const rng = new Rng(19);
  for (let x = 4; x < w; x += 27) b.rect(x, 4, 4, h - 4, C.woodDark);
  for (let x = 16; x < w; x += 27) b.line(x, h - 1, x + 2, 20, C.trunkDark, 3);
  for (let i = 0; i < 90; i++) {
    b.ellipse(rng.range(4, w - 5), rng.range(8, 25), 4, 3, rng.pick([C.leafDark, C.leaf, C.leaf, C.leafLight]));
  }
  for (let i = 0; i < 9; i++) {
    const [x, y] = [8 + i * 12 + rng.range(-2, 2), rng.range(22, 27)];
    b.ellipse(x, y, 3, 3, C.grape);
    b.rect(x - 1, y + 2, 2, 3, C.grape);
  }
  return b.finish();
}

export function paintFarmhouse(): Sprite {
  const b = new Bitmap(172, 100);
  b.rect(14, 42, 100, 58, C.sand);
  b.rect(114, 58, 48, 42, C.thatch);
  // Low tiled roofs.
  b.poly([[4, 46], [24, 18], [104, 18], [124, 46]], C.cliff);
  b.poly([[108, 62], [114, 40], [156, 40], [170, 62]], C.cliffDark);
  for (let i = 0; i < 17; i++) b.line(27 + i * 4.7, 19, 9 + i * 7, 45, C.cliffLight);
  for (let i = 0; i < 8; i++) b.line(118 + i * 5, 41, 114 + i * 7.4, 61, C.cliff);
  b.rect(84, 6, 12, 20, C.sand);
  b.rect(82, 4, 16, 4, C.cliffDark);
  for (const x of [26, 88]) {
    b.rect(x - 5, 56, 26, 18, C.leafDark);
    b.rect(x, 56, 16, 18, C.ink);
    b.rect(x + 7, 56, 2, 18, C.sand);
  }
  // Arched door and store.
  b.ellipse(64, 74, 10, 10, C.woodDark);
  b.rect(54, 74, 20, 26, C.woodDark);
  b.ellipse(138, 80, 13, 11, C.ink);
  b.rect(125, 80, 26, 20, C.ink);
  // Ivy.
  const rng = new Rng(8);
  for (let i = 0; i < 40; i++) b.ellipse(16 + rng.int(12), 46 + rng.int(50), 3, 2, rng.pick([C.leaf, C.leafDark]));
  return b.finish();
}

export function paintBarrels(): Sprite {
  const b = new Bitmap(72, 58);
  for (const [x, y] of [[19, 43], [53, 43], [36, 15]]) {
    b.ellipse(x, y, 17, 14.5, C.woodDark);
    b.ellipse(x, y, 14, 12, C.wood);
    for (let dx = -9; dx <= 9; dx += 6) b.rect(x + dx, y - 10, 1, 20, C.woodDark);
    b.ellipse(x, y + 3, 2.5, 2.5, C.grape);
  }
  return b.finish();
}

// ---- 5-2 Salt Flats ----

export function paintSaltMound(): Sprite {
  const b = new Bitmap(92, 28);
  b.poly([[2, 28], [18, 12], [34, 3], [46, 8], [60, 5], [78, 16], [90, 28]], C.snowShade);
  b.poly([[2, 28], [18, 12], [34, 3], [40, 8], [32, 17], [38, 28]], C.white);
  b.poly([[50, 28], [54, 12], [60, 5], [64, 12], [60, 28]], C.white);
  return b.finish();
}

/** A needle of rock, the only thing standing for miles. */
export function paintSpire(): Sprite {
  const b = new Bitmap(76, 150);
  const rng = new Rng(3);
  for (let y = 0; y < 150; y++) {
    const t = y / 150;
    const half = 7 + 15 * t ** 2.4 + Math.sin(y / 9) * 2.4 + (y > 128 ? (y - 128) * 0.6 : 0);
    for (let dx = -Math.floor(half); dx <= half; dx++) {
      const layer = (y + Math.round(Math.sin(dx / 6) * 2)) % 17;
      b.set(38 + dx, y, layer < 2 ? C.cliffShade : dx < -half * 0.2 ? C.cliffLight : dx < half * 0.45 ? C.cliff : C.cliffDark);
    }
  }
  for (let i = 0; i < 9; i++) b.ellipse(8 + i * 7.5, 147, rng.range(4, 8), rng.range(3, 5), C.cliffDark);
  return b.finish();
}

export function paintSkull(): Sprite {
  const b = new Bitmap(52, 34);
  b.line(16, 9, 3, 2, C.stoneLight, 3);
  b.line(36, 9, 49, 2, C.stoneLight, 3);
  b.poly([[14, 6], [38, 6], [36, 18], [31, 33], [21, 33], [16, 18]], C.white);
  b.poly([[26, 6], [38, 6], [36, 18], [31, 33], [26, 33]], C.snowShade);
  b.ellipse(20, 14, 3, 3.5, C.ink);
  b.ellipse(32, 14, 3, 3.5, C.ink);
  b.rect(23, 27, 2, 4, C.ink);
  b.rect(27, 27, 2, 4, C.ink);
  return b.finish();
}

// ---- 5-3 Lonely Hills ----

export function paintStandingStone(): Sprite {
  const b = new Bitmap(46, 86);
  b.poly([[8, 86], [5, 44], [12, 10], [22, 2], [33, 8], [40, 40], [39, 86]], C.stoneDark);
  b.poly([[9, 84], [8, 44], [14, 12], [22, 5], [27, 9], [23, 46], [27, 84]], C.stone);
  b.poly([[11, 40], [15, 14], [21, 8], [19, 38]], C.stoneLight);
  for (const [x, y] of [[16, 56], [30, 34], [13, 70], [26, 66]]) b.ellipse(x, y, 4, 2.5, C.leafDark);
  for (let x = 2; x < 44; x += 3) b.line(x, 85, x + (x % 2 ? 1 : -1), 78, C.leaf);
  return b.finish();
}

// ---- 5-4 Expressway ----

/** Tall lamp with its arm over the road. Painted for the right-hand side. */
export function paintHighLamp(): Sprite {
  const b = new Bitmap(76, 180);
  b.rect(60, 14, 5, 166, C.boxShade);
  b.rect(63, 14, 2, 166, C.carTrim);
  b.line(62, 14, 14, 5, C.boxShade, 3);
  b.poly([[2, 3], [22, 3], [22, 9], [4, 9]], C.carTrim);
  b.rect(4, 9, 17, 3, C.goldLight);
  b.rect(55, 172, 16, 8, C.stoneDark);
  return b.finish();
}

export function paintRail(): Sprite {
  const b = new Bitmap(104, 24);
  for (const x of [10, 50, 90]) b.rect(x, 4, 6, 20, C.carTrim);
  b.rect(0, 2, 104, 12, C.boxShade);
  b.rect(0, 3, 104, 2, C.white);
  b.rect(0, 7, 104, 2, C.carTrim);
  b.rect(0, 10, 104, 2, C.white);
  b.rect(48, 5, 10, 5, C.paintRed);
  return b.finish();
}

export function paintOffice(w: number, h: number, wall: number, side: number, seed: number): Sprite {
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  b.rect(0, 8, w, h - 8, wall);
  b.rect(w - 16, 8, 16, h - 8, side);
  b.rect(Math.floor(w * 0.3), 0, 18, 8, side);
  for (let y = 14; y < h - 18; y += 11) {
    for (let x = 6; x < w - 20; x += 10) b.rect(x, y, 7, 7, rng.int(5) === 0 ? C.goldLight : C.glass);
    b.rect(w - 13, y, 4, 7, C.ink);
    b.rect(w - 7, y, 4, 7, C.ink);
  }
  b.rect(8, h - 14, w - 32, 14, C.ink);
  b.rect(10, h - 12, w - 36, 12, C.glass);
  return b.finish();
}

/** Direction signs over a road of six or seven lanes. */
export function paintHighwaySign(): Sprite {
  const [w, h] = [290, 132];
  const b = new Bitmap(w, h);
  for (const x of [0, w - 9]) {
    b.rect(x, 10, 9, h - 10, C.boxShade);
    b.rect(x + 6, 10, 3, h - 10, C.carTrim);
  }
  for (const y of [18, 40]) b.rect(0, y, w, 4, C.boxShade);
  for (let x = 9; x < w - 9; x += 22) b.line(x, 21, x + 22, 41, C.boxShade, 2);
  for (const [x, text, distance] of [[22, 'CITY', '2 KM'], [112, 'SEA', '9 KM'], [202, 'LAKES', '7 KM']] as const) {
    b.rect(x, 4, 68, 46, C.white);
    b.rect(x + 2, 6, 64, 42, C.paintBlue);
    b.text(text, Math.round(x + 34 - text.length * 4), 12, C.white);
    b.text(distance, x + 18, 24, C.paintYellow);
    b.poly([[x + 34, 45], [x + 27, 37], [x + 41, 37]], C.white);
  }
  return b.finish();
}

// ---- 5-5 Lake Road ----

export function paintBoathouse(): Sprite {
  const b = new Bitmap(140, 92);
  b.rect(18, 40, 84, 42, C.woodDark);
  for (let x = 20; x < 100; x += 6) b.rect(x, 41, 4, 41, C.paintRed);
  b.poly([[8, 44], [60, 6], [112, 44], [104, 46], [60, 14], [16, 46]], C.trunkDark);
  b.poly([[22, 42], [60, 14], [98, 42]], C.paintRed);
  b.rect(53, 26, 14, 12, C.white);
  b.rect(55, 28, 10, 8, C.ink);
  b.rect(40, 52, 40, 30, C.ink);
  b.poly([[44, 74], [76, 74], [70, 82], [50, 82]], C.white);
  // Jetty.
  b.rect(0, 78, 140, 5, C.wood);
  b.rect(0, 82, 140, 2, C.woodDark);
  for (const x of [4, 34, 100, 132]) b.rect(x, 74, 4, 18, C.woodDark);
  return b.finish();
}

// ---- The goals ----

/** The banner over the finish line. */
export function paintGoal(): Sprite {
  const w = 280;
  const b = new Bitmap(w, 136);
  for (const x of [0, w - 14]) {
    for (let y = 0; y < 136; y++) b.rect(x, y, 14, 1, Math.floor(y / 9) % 2 ? C.white : C.paintBlue);
  }
  b.rect(14, 6, w - 28, 46, C.paintBlue);
  for (let x = 14; x < w - 14; x += 6) {
    for (let i = 0; i < 2; i++) {
      const on = ((x - 14) / 6 + i) % 2 === 0;
      b.rect(x, 2 + i * 6, 6, 6, on ? C.ink : C.white);
      b.rect(x, 44 + i * 6, 6, 6, on ? C.white : C.ink);
    }
  }
  b.text('GOAL', 78, 17, C.ink, 4);
  b.text('GOAL', 75, 14, C.paintYellow, 4);
  return b.finish();
}

/** Some of the cheering crowd, behind a rope with bunting. Alternate the two frames. */
export function paintCrowd(seed: number, frame: number): Sprite {
  const [w, h] = [116, 66];
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  const tops = [C.paintRed, C.paintTeal, C.paintYellow, C.white, C.paintBlue, C.dress];
  const hairs = [C.hairDark, C.hairFair, C.ink, C.woodDark];
  for (const [row, foot, count] of [[0, 54, 8], [1, 64, 7]] as const) {
    for (let i = 0; i < count; i++) {
      const [top, hair] = [rng.pick(tops), rng.pick(hairs)];
      const jumps = rng.int(3) === 0;
      const armsUp = rng.int(3) > 0;
      const up = (frame + i + row) % 2 === 0;
      const x = 9 + row * 6 + i * 14 + rng.range(-2, 2);
      const y = foot - 36 - rng.int(4) - (jumps && up ? 4 : 0);
      b.rect(x - 5, y + 9, 11, 16, top);
      b.rect(x - 4, y + 25, 9, 12, i % 2 ? C.jeans : C.ink);
      for (const s of [-1, 1]) {
        if (armsUp) b.line(x + s * 5, y + 11, x + s * (up ? 9 : 6), y - (up ? 7 : 3), C.skin, 2);
        else b.line(x + s * 6, y + 11, x + s * (up ? 2 : 4), y + 17, C.skin, 2);
      }
      b.ellipse(x + 0.5, y + 4, 4.5, 5, C.skin);
      b.ellipse(x + 0.5, y + 1.5, 5, 3.5, hair);
    }
  }
  for (const x of [2, 56, 111]) b.rect(x, 38, 3, 28, C.woodDark);
  b.rect(0, 42, w, 2, C.white);
  for (let x = 4; x < w - 6; x += 10) b.poly([[x, 44], [x + 8, 44], [x + 4, 52]], (x / 10) % 2 < 1 ? C.paintRed : C.paintYellow);
  return b.finish();
}
