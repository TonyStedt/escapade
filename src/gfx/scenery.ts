import { Rng } from '../core/rng';
import { Bitmap, type Point, type Sprite } from './bitmap';
import { C } from './palette';
import * as late from './scenery45';

/** Roadside objects, all our own designs. Painted once at startup. */
export interface SceneryDef {
  sprite: Sprite;
  /** For moving things: frames to alternate between, including `sprite`. */
  frames?: readonly Sprite[];
  /** Size on the road: u per sprite pixel. For comparison, the car is 84 u wide. */
  size: number;
  /** Half the width that can be hit, in u, around the foot. 0 = drive straight through. */
  hit: number;
  /** For things that span the road: solid only this far left and right of the middle, in u. */
  legs?: number;
  /** Mirrored on the left side of the road, unless the stage says otherwise. */
  mirror?: boolean;
}

/** @param lean how far the top bends sideways, in pixels */
function paintPalm(w: number, h: number, lean: number, seed: number): Sprite {
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  const crown: Point = [w / 2 + lean, h * 0.27];
  // Trunk: a gentle arc, thicker at the foot, with rings.
  const height = h - crown[1];
  for (let i = 0; i <= height; i++) {
    const t = i / height;
    const x = w / 2 + lean * t * t;
    const half = 4.2 - t * 1.8 + (t < 0.06 ? 2 : 0);
    const y = h - 1 - i;
    for (let px = Math.round(x - half); px <= x + half; px++) {
      b.set(px, y, i % 7 < 2 || px > x + half * 0.4 ? C.trunkDark : C.trunk);
    }
  }
  // Fronds: arching blades with a ragged lower edge. Dark ones behind, then
  // mid green, then a few short light ones on top.
  const layers = [
    { color: C.leafDark, rib: C.leafDark, reach: 0.44, angles: [-0.75, -0.3, 0.25, 0.75, 1.25, 1.75, 2.3, 2.8, 3.4, 3.85] },
    { color: C.leaf, rib: C.leafLight, reach: 0.46, angles: [-0.5, 0.05, 0.55, 2.55, 3.1, 3.65] },
    { color: C.leafLight, rib: C.leaf, reach: 0.3, angles: [0.95, 2.2, -0.15, 3.3] },
  ];
  const size = Math.min(w, h * 0.95);
  for (const { color, rib, reach, angles } of layers) {
    for (const angle of angles) {
      const length = size * reach * (0.9 + rng.next() * 0.2);
      const top: Point[] = [];
      const bottom: Point[] = [];
      const steps = 14;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const x = crown[0] + Math.cos(angle) * length * t;
        const y = crown[1] - Math.sin(angle) * length * 0.75 * t + t * t * size * 0.2;
        const blade = size * 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15));
        top.push([x, y - 1]);
        bottom.push([x + Math.cos(angle) * 2, y + (k % 2 ? blade * 0.35 : blade)]);
      }
      b.poly([...top, ...bottom.reverse()], color);
      for (let k = 0; k < steps - 1; k++) b.line(top[k][0], top[k][1], top[k + 1][0], top[k + 1][1], rib);
    }
  }
  b.ellipse(crown[0] - 3, crown[1] + 4, 3, 3, C.trunkDark);
  b.ellipse(crown[0] + 3, crown[1] + 5, 3, 3, C.trunkDark);
  return b.finish();
}

function paintUmbrella(color: number): Sprite {
  const b = new Bitmap(64, 58);
  b.poly([[4, 52], [60, 52], [52, 57], [12, 57]], C.white);
  b.poly([[4, 54], [60, 54], [57, 56], [8, 56]], color);
  b.line(32, 6, 32, 53, C.woodDark, 2);
  // Striped canopy: narrowing segments of a flattened dome.
  for (let y = 4; y < 24; y++) {
    const half = 29 * Math.sqrt(1 - ((24 - y) / 20) ** 2);
    for (let x = -Math.floor(half); x <= half; x++) {
      const stripe = Math.floor(((x / half) * 0.999 + 1) * 3.5);
      b.set(32 + x, y, stripe % 2 ? C.white : color);
    }
  }
  b.rect(31, 1, 3, 4, C.woodDark);
  return b.finish();
}

function paintShack(): Sprite {
  const b = new Bitmap(136, 96);
  b.rect(16, 40, 104, 56, C.woodDark);
  for (let y = 42; y < 96; y += 6) b.rect(16, y, 104, 4, C.wood);
  // Serving hatch with counter, bottles and stools.
  b.rect(30, 48, 76, 24, C.ink);
  b.rect(26, 72, 84, 5, C.paintTeal);
  [C.paintRed, C.paintYellow, C.paintTeal, C.paintRed, C.white, C.paintYellow].forEach((color, i) => {
    b.rect(36 + i * 12, 62, 4, 10, color);
    b.rect(37 + i * 12, 58, 2, 4, color);
  });
  for (const x of [40, 64, 88]) {
    b.rect(x, 82, 12, 3, C.paintRed);
    b.rect(x + 5, 85, 2, 11, C.ink);
  }
  // Thatched roof.
  b.poly([[36, 8], [100, 8], [134, 44], [2, 44]], C.thatchDark);
  for (let x = 4; x < 134; x += 4) b.line(68 + (x - 68) * 0.48, 9, x, 43 + (x % 3), C.thatch, 2);
  b.poly([[34, 6], [102, 6], [104, 11], [32, 11]], C.thatchDark);
  // Sign on the roof.
  b.rect(38, 18, 60, 15, C.ink);
  b.rect(40, 20, 56, 11, C.paintTeal);
  b.text('SNACKS', 45, 22, C.white);
  return b.finish();
}

/** @param waves colour of the band along the bottom: sea, grass, sand... */
function paintBillboard(lines: readonly string[], back: number, front: number, waves: number = C.paintTeal): Sprite {
  const b = new Bitmap(152, 104);
  for (const x of [28, 118]) b.rect(x, 62, 6, 42, C.woodDark);
  b.rect(0, 0, 152, 66, C.ink);
  b.rect(3, 3, 146, 60, back);
  // A low sun and waves behind the lettering.
  b.ellipse(120, 41, 21, 21, C.paintYellow);
  for (let x = 3; x < 149; x++) {
    const y = Math.round(51 + Math.sin(x / 6) * 2);
    b.rect(x, y, 1, 63 - y, waves);
    b.set(x, y, C.white);
  }
  lines.forEach((text, i) => {
    const x = Math.floor((152 - text.length * 16) / 2);
    b.text(text, x + 2, 9 + i * 20 + 2, C.ink, 2);
    b.text(text, x, 9 + i * 20, front, 2);
  });
  return b.finish();
}

function paintTower(): Sprite {
  const b = new Bitmap(76, 116);
  // Stilts, bracing and ladder.
  for (const [x0, x1] of [[20, 10], [54, 64]]) b.line(x0, 62, x1, 115, C.woodDark, 4);
  b.line(16, 84, 60, 108, C.woodDark, 2);
  b.line(58, 84, 14, 108, C.woodDark, 2);
  for (let y = 68; y < 114; y += 8) b.rect(32, y, 12, 2, C.wood);
  b.rect(31, 62, 2, 54, C.wood);
  b.rect(43, 62, 2, 54, C.wood);
  // Hut with window, deck and flag.
  b.rect(16, 28, 44, 32, C.white);
  b.rect(16, 44, 44, 5, C.paintRed);
  b.rect(27, 33, 22, 11, C.ink);
  b.rect(6, 58, 64, 5, C.wood);
  b.poly([[10, 29], [66, 29], [56, 17], [20, 17]], C.paintRed);
  b.line(38, 1, 38, 17, C.woodDark, 2);
  b.poly([[40, 1], [58, 6], [40, 11]], C.paintYellow);
  return b.finish();
}

function paintSurfboards(): Sprite {
  const b = new Bitmap(72, 74);
  const boards = [[12, C.paintYellow, C.paintRed], [28, C.paintTeal, C.white], [44, C.paintRed, C.paintYellow], [60, C.white, C.paintBlue]] as const;
  for (const [x, color, stripe] of boards) {
    b.ellipse(x, 38, 7.5, 35, C.ink);
    b.ellipse(x, 38, 6.5, 34, color);
    b.rect(x - 1, 7, 2, 62, stripe);
  }
  b.rect(0, 46, 72, 4, C.woodDark);
  for (const x of [0, 68]) b.rect(x, 44, 4, 30, C.woodDark);
  return b.finish();
}

function paintRock(): Sprite {
  const b = new Bitmap(64, 34);
  b.poly([[2, 34], [8, 16], [20, 6], [34, 2], [50, 10], [60, 22], [63, 34]], C.rockDark);
  b.poly([[5, 32], [11, 17], [21, 8], [33, 4], [42, 10], [34, 20], [38, 32]], C.rock);
  b.poly([[14, 28], [18, 18], [26, 14], [24, 26]], C.rockDark);
  return b.finish();
}

function paintTuft(): Sprite {
  const b = new Bitmap(40, 24);
  const rng = new Rng(7);
  for (const color of [C.leafDark, C.leaf, C.leafLight]) {
    for (let i = 0; i < 9; i++) {
      const x = 8 + i * 3;
      b.line(20 + (x - 20) * 0.4, 23, x + (x - 20) * 0.5, rng.range(4, 14), color);
    }
  }
  return b.finish();
}

/** Bend marker with chevrons pointing right. Mirrored for left bends. */
function paintArrow(): Sprite {
  const b = new Bitmap(56, 60);
  for (const x of [12, 40]) b.rect(x, 36, 4, 24, C.woodDark);
  b.rect(0, 4, 56, 34, C.ink);
  b.rect(2, 6, 52, 30, C.paintYellow);
  for (const x of [8, 24, 40]) b.poly([[x - 2, 9], [x + 5, 9], [x + 12, 21], [x + 5, 33], [x - 2, 33], [x + 5, 21]], C.ink);
  return b.finish();
}

/** The checkpoint: a banner across the road between two chequered posts. */
function paintCheckpoint(): Sprite {
  const w = 236;
  const b = new Bitmap(w, 120);
  for (const x of [0, w - 14]) {
    for (let y = 0; y < 120; y += 7) {
      for (let i = 0; i < 2; i++) b.rect(x + i * 7, y, 7, 7, (y / 7 + i) % 2 ? C.white : C.ink);
    }
  }
  b.rect(14, 4, w - 28, 34, C.paintRed);
  b.rect(14, 4, w - 28, 3, C.white);
  b.rect(14, 35, w - 28, 3, C.white);
  b.text('CHECKPOINT', 40, 15, C.ink, 2);
  b.text('CHECKPOINT', 38, 13, C.white, 2);
  return b.finish();
}

/** The point between two roads: arrows both ways and a striped post. */
function paintNose(): Sprite {
  const b = new Bitmap(64, 72);
  b.rect(28, 30, 8, 42, C.woodDark);
  b.rect(0, 4, 64, 32, C.ink);
  b.rect(2, 6, 60, 28, C.paintYellow);
  b.rect(16, 18, 32, 5, C.ink);
  b.poly([[4, 20.5], [18, 10], [18, 31]], C.ink);
  b.poly([[60, 20.5], [46, 10], [46, 31]], C.ink);
  for (let i = 0; i < 4; i++) b.rect(22, 44 + i * 7, 20, 7, i % 2 ? C.white : C.paintRed);
  return b.finish();
}

// ---- 2-1 Stone Arches ----

/** A great stone arch over the road. */
function paintArch(): Sprite {
  const [w, h] = [264, 132];
  const b = new Bitmap(w, h);
  const rng = new Rng(21);
  const mid = w / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // The opening: a half circle on straight walls.
      const dx = (x + 0.5 - mid) / 95;
      const dy = y < 66 ? (66 - y) / 50 : 0;
      const inside = dx * dx + dy * dy;
      if (inside < 1) continue;
      const ring = inside < 1.22;
      const course = Math.floor(y / 11);
      const joint = y % 11 === 0 || (x + (course % 2) * 9) % 18 === 0;
      const lit = x < mid ? x % 18 < 4 : y % 11 < 3;
      b.set(x, y, joint ? C.stoneDark : ring ? C.stoneLight : lit ? C.stoneLight : C.stone);
    }
  }
  // A worn top with grass growing on it, and a cornice.
  b.rect(0, 5, w, 4, C.stoneLight);
  b.rect(0, 9, w, 2, C.stoneDark);
  for (let x = 0; x < w; x++) {
    const bite = rng.int(5) === 0 ? rng.range(2, 5) : rng.int(2);
    for (let y = 0; y < bite; y++) b.set(x, y, 0);
    if (rng.int(7) === 0) b.line(x, 6, x + rng.range(-3, 3), rng.range(0, 3), C.leaf);
  }
  // Ivy on one side.
  for (let i = 0; i < 70; i++) {
    const t = rng.next();
    b.ellipse(12 + rng.next() * 22 * (1 - t * 0.6), 8 + t * 74, 2.5, 2, rng.pick([C.leafDark, C.leaf, C.leaf]));
  }
  return b.finish();
}

/** Round tree made of leaf clumps. */
function paintTree(w: number, h: number, seed: number): Sprite {
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  b.poly([[w / 2 - 4, h * 0.5], [w / 2 + 4, h * 0.5], [w / 2 + 6, h], [w / 2 - 6, h]], C.trunkDark);
  b.rect(Math.floor(w / 2) - 3, Math.floor(h * 0.5), 3, Math.ceil(h * 0.5), C.trunk);
  const crown = h * 0.36;
  for (const [color, lift, size] of [[C.leafDark, 3, 1], [C.leaf, -1, 0.86], [C.leafLight, -5, 0.55]] as const) {
    for (let i = 0; i < 22; i++) {
      const angle = rng.next() * Math.PI * 2;
      const far = Math.sqrt(rng.next()) * 0.68 * size;
      const x = w / 2 + Math.cos(angle) * far * w * 0.5 - (color === C.leafLight ? w * 0.08 : 0);
      const y = crown + Math.sin(angle) * far * h * 0.38 + lift;
      b.ellipse(x, y, w * 0.15 * size, h * 0.1 * size, color);
    }
  }
  return b.finish();
}

function paintBush(berries: number): Sprite {
  const b = new Bitmap(56, 32);
  const rng = new Rng(4);
  for (const [color, lift, r] of [[C.leafDark, 0, 9], [C.leaf, -3, 7], [C.leafLight, -6, 4]] as const) {
    for (const x of [12, 22, 33, 44]) b.ellipse(x + rng.range(-2, 2), 22 + lift - (x > 15 && x < 40 ? 5 : 0), r * 1.2, r, color);
  }
  for (let i = 0; i < 9; i++) b.rect(rng.range(8, 46), rng.range(9, 26), 2, 2, berries);
  for (let x = 0; x < 56; x++) for (let y = 31; y < 32; y++) b.set(x, y, x > 6 && x < 50 ? C.leafDark : 0);
  return b.finish();
}

/** A stretch of dry stone wall, made to stand in a row. */
function paintWall(): Sprite {
  const b = new Bitmap(96, 22);
  const rng = new Rng(9);
  b.rect(0, 3, 96, 19, C.stoneDark);
  for (let y = 4; y < 22; y += 6) {
    for (let x = -rng.range(0, 6); x < 96; ) {
      const w = rng.range(7, 13);
      b.rect(x, y, w - 1, 5, rng.pick([C.stone, C.stone, C.stoneLight]));
      x += w;
    }
  }
  for (let x = 1; x < 94; x += 8) b.rect(x, rng.range(0, 1), 7, 4, C.stone);
  return b.finish();
}

function paintSheep(): Sprite {
  const b = new Bitmap(36, 26);
  for (const x of [10, 14, 23, 27]) b.rect(x, 18, 2, 8, C.ink);
  for (const [x, y] of [[10, 12], [16, 9], [22, 9], [27, 12], [18, 15], [24, 15]]) b.ellipse(x, y, 6, 5.5, C.snowShade);
  for (const [x, y] of [[10, 11], [16, 8], [22, 8], [27, 11], [19, 13]]) b.ellipse(x, y, 5, 4.5, C.white);
  b.ellipse(5, 11, 4, 4, C.ink);
  b.set(3, 10, C.white);
  return b.finish();
}

// ---- 2-2 Red Gorge ----

/** Layered rock face with a ragged top. The left edge is nearest the road. */
function paintCliff(w: number, h: number, seed: number): Sprite {
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  let top = h * 0.12;
  const tops: number[] = [];
  for (let x = 0; x < w; x++) {
    if (x % 9 === 0) top += rng.range(-7, 7);
    top = Math.max(1, Math.min(h * 0.3, top));
    // The ends round off, so that neighbours overlap into one wall.
    const end = Math.min(x, w - 1 - x);
    tops.push(top + (end < 10 ? (10 - end) ** 1.6 : 0));
  }
  for (let x = 0; x < w; x++) {
    // Vertical buttresses catch the light on their left side.
    const fold = (Math.sin(x / 7 + seed) + Math.sin(x / 3.1 + seed * 2) * 0.6) / 1.6;
    for (let y = Math.floor(tops[x]); y < h; y++) {
      const layer = Math.floor((y + Math.sin(x / 19) * 4) / 13);
      const crack = (y + Math.floor(Math.sin(x / 19) * 4)) % 13 === 0;
      let color: number = fold > 0.35 ? C.cliffLight : fold > -0.35 ? C.cliff : C.cliffDark;
      if (layer % 3 === 1 && color === C.cliffLight) color = C.cliff;
      if (crack || fold < -0.8) color = C.cliffShade;
      if (y < tops[x] + 3) color = C.cliffLight;
      b.set(x, y, color);
    }
  }
  // Rubble at the foot.
  for (let x = 4; x < w - 4; x += rng.range(7, 14)) b.ellipse(x, h - 2, rng.range(4, 8), rng.range(3, 6), rng.pick([C.cliff, C.cliffDark]));
  return b.finish();
}

function paintBoulder(): Sprite {
  const b = new Bitmap(60, 40);
  b.poly([[2, 40], [5, 20], [16, 6], [34, 2], [50, 10], [58, 26], [58, 40]], C.cliffDark);
  b.poly([[5, 38], [8, 21], [18, 9], [33, 4], [42, 11], [32, 22], [36, 38]], C.cliff);
  b.poly([[12, 20], [19, 11], [32, 6], [36, 11], [24, 18]], C.cliffLight);
  b.line(34, 22, 48, 36, C.cliffShade);
  return b.finish();
}

function paintDeadBush(): Sprite {
  const b = new Bitmap(44, 34);
  const rng = new Rng(13);
  for (let i = 0; i < 15; i++) {
    const angle = Math.PI * (0.12 + (i / 14) * 0.76);
    const r = rng.range(16, 28);
    const [x, y] = [22 + Math.cos(angle) * r * 0.8, 33 - Math.sin(angle) * r];
    b.line(22, 33, x, y, i % 2 ? C.woodDark : C.wood);
    b.line((22 + x) / 2, (33 + y) / 2, x + rng.range(-7, 7), y + rng.range(-3, 5), C.woodDark);
  }
  return b.finish();
}

// ---- 3-1 Dune Sea ----

function paintCactus(w: number, h: number, arms: readonly (readonly [side: number, from: number, up: number])[]): Sprite {
  const b = new Bitmap(w, h);
  const column = (x: number, top: number, bottom: number, half: number) => {
    b.ellipse(x, top + half, half, half, C.pine);
    for (let y = Math.round(top + half); y < bottom; y++) {
      for (let dx = -half; dx < half; dx++) {
        const rib = Math.floor(dx + half) % 4 === 3;
        b.set(Math.floor(x + dx), y, rib ? C.pineDark : dx < -half * 0.3 ? C.pineLight : C.pine);
      }
    }
  };
  for (const [side, from, up] of arms) {
    const x = w / 2 + side * w * 0.32;
    b.rect(Math.min(w / 2, x) - 1, from, Math.abs(x - w / 2) + 2, 7, C.pine);
    b.rect(Math.min(w / 2, x) - 1, from + 5, Math.abs(x - w / 2) + 2, 2, C.pineDark);
    column(x, up, from + 7, 5);
  }
  column(w / 2, 0, h, 7);
  return b.finish();
}

/** A low dune with its shaded side to the right. */
function paintDune(): Sprite {
  const b = new Bitmap(190, 40);
  for (let x = 0; x < 190; x++) {
    const t = x / 189;
    const top = 40 - 38 * (t < 0.62 ? Math.sin((t / 0.62) * Math.PI * 0.5) ** 1.6 : Math.cos(((t - 0.62) / 0.38) * Math.PI * 0.5) ** 0.9);
    const ridge = 118 - (40 - top) * 0.1;
    for (let y = Math.ceil(top); y < 40; y++) {
      const shade = x > ridge - (y - 2) * 0.9 + Math.sin(y / 3) * 2;
      const ripple = !shade && (y + Math.round(Math.sin(x / 11) * 2)) % 7 === 0;
      b.set(x, y, shade ? C.thatchDark : ripple ? C.thatch : C.sand);
    }
  }
  return b.finish();
}

// ---- 3-2 High Pastures ----

function paintFir(w: number, h: number, snowy: boolean, seed: number): Sprite {
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  b.rect(Math.floor(w / 2) - 3, h - 14, 6, 14, C.trunkDark);
  const tiers = 7;
  for (let i = tiers - 1; i >= 0; i--) {
    const top = (i / tiers) * (h - 18) * 0.9;
    const bottom = top + (h / tiers) * 1.55;
    const half = 5 + ((w / 2 - 6) * (i + 1)) / tiers;
    for (let y = Math.floor(top); y < bottom; y++) {
      const t = (y - top) / (bottom - top);
      const reach = half * t + rng.next() * 2.5 * t;
      for (let dx = -Math.floor(reach); dx <= reach; dx++) {
        const edge = t > 0.86;
        let color: number = dx < -reach * 0.25 ? C.pineLight : dx < reach * 0.4 ? C.pine : C.pineDark;
        if (edge) color = C.pineDark;
        if (snowy && t < 0.55 && t > 0.05 && Math.abs(dx) > reach * 0.15 + (dx > 0 ? reach * 0.3 : 0)) color = dx < 0 ? C.snow : C.snowShade;
        b.set(Math.floor(w / 2) + dx, y, color);
      }
    }
  }
  return b.finish();
}

/** Timber house on a stone base, with a balcony and flower boxes. */
function paintChalet(): Sprite {
  const b = new Bitmap(148, 104);
  b.rect(20, 76, 108, 28, C.stone);
  for (let y = 78; y < 104; y += 7) for (let x = 20 + (y % 2) * 6; x < 126; x += 13) b.rect(x, y, 1, 6, C.stoneDark);
  b.poly([[20, 76], [20, 44], [74, 10], [128, 44], [128, 76]], C.wood);
  for (let y = 16; y < 76; y += 5) {
    const half = Math.min(54, Math.max(0, (y - 10) * 1.6));
    b.rect(74 - half, y, half * 2, 1, C.woodDark);
  }
  // Windows with shutters, and a door.
  for (const [x, y] of [[36, 50], [98, 50], [67, 28]]) {
    b.rect(x - 5, y, 5, 13, C.pine);
    b.rect(x + 14, y, 5, 13, C.pine);
    b.rect(x, y, 14, 13, C.white);
    b.rect(x + 1, y + 1, 12, 11, C.glass);
    b.rect(x + 6, y + 1, 2, 11, C.white);
  }
  b.rect(64, 82, 20, 22, C.woodDark);
  b.rect(80, 92, 2, 2, C.paintYellow);
  // Balcony.
  b.rect(16, 70, 116, 3, C.woodDark);
  for (let x = 18; x < 130; x += 7) b.rect(x, 64, 3, 8, C.woodDark);
  b.rect(16, 62, 116, 3, C.trunkDark);
  for (let x = 20; x < 128; x += 4) b.rect(x, 59 + (x % 3), 3, 3, x % 8 ? C.paintRed : C.leaf);
  // Wide roof, weighed down with stones.
  b.poly([[74, 0], [146, 44], [146, 51], [74, 9], [2, 51], [2, 44]], C.trunkDark);
  b.poly([[74, 0], [146, 44], [142, 45], [74, 4], [6, 45], [2, 44]], C.thatchDark);
  for (const t of [0.3, 0.6, 0.88]) for (const s of [-1, 1]) b.ellipse(74 + s * 72 * t, 44 * t - 1, 4, 3, C.stoneLight);
  return b.finish();
}

function paintFence(): Sprite {
  const b = new Bitmap(84, 26);
  for (const y of [5, 14]) {
    b.rect(0, y, 84, 4, C.wood);
    b.rect(0, y + 3, 84, 1, C.woodDark);
  }
  for (const x of [8, 40, 72]) {
    b.rect(x, 0, 5, 26, C.woodDark);
    b.rect(x, 0, 2, 26, C.wood);
  }
  return b.finish();
}

function paintFlowers(): Sprite {
  const b = new Bitmap(52, 20);
  const rng = new Rng(17);
  for (let i = 0; i < 22; i++) {
    const x = rng.range(3, 47);
    const y = rng.range(3, 12);
    b.line(x + 1, y + 2, 26 + (x - 26) * 0.8, 19, i % 2 ? C.leaf : C.leafDark);
    if (i % 2) b.rect(x, y, 3, 3, rng.pick([C.paintYellow, C.white, C.dress, C.paintRed]));
  }
  return b.finish();
}

function paintCow(): Sprite {
  const b = new Bitmap(54, 38);
  for (const x of [12, 17, 35, 40]) b.rect(x, 24, 3, 14, C.white);
  for (const x of [12, 17, 35, 40]) b.rect(x, 36, 3, 2, C.ink);
  b.ellipse(27, 18, 19, 10, C.white);
  b.ellipse(20, 14, 6, 5, C.woodDark);
  b.ellipse(35, 18, 7, 6, C.woodDark);
  b.line(46, 14, 49, 27, C.white);
  b.rect(48, 26, 3, 4, C.woodDark);
  b.ellipse(7, 14, 6, 6, C.woodDark);
  b.ellipse(3, 17, 3.5, 3, C.skin);
  b.line(6, 8, 4, 5, C.stoneLight);
  b.line(10, 8, 12, 5, C.stoneLight);
  // Bell.
  b.rect(11, 22, 4, 4, C.paintYellow);
  return b.finish();
}

// ---- 3-3 Cloud Pass ----

/** Bare crag with snow on its ledges. */
function paintCrag(w: number, h: number, seed: number): Sprite {
  const b = new Bitmap(w, h);
  const rng = new Rng(seed);
  const spires = Array.from({ length: 5 }, (_, i) => ({ x: w * (0.14 + i * 0.18), top: rng.range(0, h * 0.4), half: w * (0.16 + rng.next() * 0.08) }));
  spires[2].top = 0;
  for (const { x, top, half } of spires) {
    b.poly([[x, top], [x + half, h], [x - half, h]], C.stoneDark);
    b.poly([[x, top], [x + half * 0.1, h], [x - half, h]], C.stone);
    b.poly([[x, top], [x + half * 0.36, top + h * 0.3], [x + half * 0.1, top + h * 0.2], [x - half * 0.1, top + h * 0.33], [x - half * 0.36, top + h * 0.28]], C.snow);
    b.poly([[x, top], [x + half * 0.36, top + h * 0.3], [x + half * 0.12, top + h * 0.2]], C.snowShade);
  }
  for (let x = 0; x < w; x += 8) b.ellipse(x + 3, h - 1, 7, rng.range(3, 6), C.snow);
  return b.finish();
}

/** Tall red and white pole that marks the edge of the road in snow. */
function paintPole(): Sprite {
  const b = new Bitmap(8, 72);
  for (let y = 0; y < 72; y++) b.rect(2, y, 4, 1, Math.floor(y / 12) % 2 ? C.white : C.paintRed);
  for (let y = 0; y < 72; y++) b.set(5, y, Math.floor(y / 12) % 2 ? C.snowShade : C.lampShade);
  b.ellipse(4, 71, 4, 2, C.snow);
  return b.finish();
}

/** Wooden barrier along a drop. */
function paintBarrier(): Sprite {
  const b = new Bitmap(100, 24);
  for (const x of [8, 48, 88]) b.rect(x, 2, 6, 22, C.stoneDark);
  b.rect(0, 4, 100, 9, C.white);
  b.rect(0, 11, 100, 2, C.snowShade);
  for (let x = 0; x < 100; x += 20) b.poly([[x, 4], [x + 9, 4], [x + 14, 11], [x + 5, 11]], C.paintRed);
  return b.finish();
}

const crowd = (seed: number) => {
  const frames = [late.paintCrowd(seed, 0), late.paintCrowd(seed, 1)];
  return { sprite: frames[0], frames, size: 1.25, hit: 0 };
};

const defs = {
  palm: { sprite: paintPalm(120, 150, 14, 3), size: 1.9, hit: 14, mirror: true },
  palmShort: { sprite: paintPalm(110, 100, -9, 11), size: 1.7, hit: 14, mirror: true },
  umbrellaRed: { sprite: paintUmbrella(C.paintRed), size: 1.5, hit: 30 },
  umbrellaBlue: { sprite: paintUmbrella(C.paintBlue), size: 1.5, hit: 30 },
  shack: { sprite: paintShack(), size: 1.8, hit: 100 },
  billboardTitle: { sprite: paintBillboard(['ESCAPADE', 'DRIVE!'], C.paintBlue, C.white), size: 1.7, hit: 95 },
  billboardSurf: { sprite: paintBillboard(['PALM', 'SHORE'], C.paintRed, C.paintYellow), size: 1.7, hit: 95 },
  tower: { sprite: paintTower(), size: 1.9, hit: 50 },
  surfboards: { sprite: paintSurfboards(), size: 1.4, hit: 45 },
  rock: { sprite: paintRock(), size: 1.5, hit: 36 },
  tuft: { sprite: paintTuft(), size: 1.4, hit: 0 },
  arrow: { sprite: paintArrow(), size: 1.6, hit: 36 },
  checkpoint: { sprite: paintCheckpoint(), size: 2.2, hit: 16, legs: 243 },
  nose: { sprite: paintNose(), size: 1.5, hit: 24 },

  arch: { sprite: paintArch(), size: 2.65, hit: 44, legs: 301 },
  tree: { sprite: paintTree(92, 112, 5), size: 2.2, hit: 16 },
  treeSmall: { sprite: paintTree(70, 78, 8), size: 2, hit: 14 },
  bush: { sprite: paintBush(C.paintRed), size: 1.6, hit: 0 },
  wall: { sprite: paintWall(), size: 1.9, hit: 88 },
  sheep: { sprite: paintSheep(), size: 1.5, hit: 0 },
  billboardArches: { sprite: paintBillboard(['STONE', 'ARCHES'], C.pine, C.white, C.leafLight), size: 1.7, hit: 95 },

  cliff: { sprite: paintCliff(176, 140, 1), size: 2.5, hit: 190, mirror: true },
  cliffLow: { sprite: paintCliff(150, 86, 6), size: 2.4, hit: 150, mirror: true },
  boulder: { sprite: paintBoulder(), size: 1.8, hit: 44 },
  deadBush: { sprite: paintDeadBush(), size: 1.5, hit: 0 },
  billboardGorge: { sprite: paintBillboard(['RED', 'GORGE'], C.cliffDark, C.paintYellow, C.cliff), size: 1.7, hit: 95 },

  cactus: { sprite: paintCactus(58, 104, [[-1, 56, 26], [1, 44, 12]]), size: 1.9, hit: 14 },
  cactusSmall: { sprite: paintCactus(46, 62, [[1, 34, 14]]), size: 1.7, hit: 13 },
  dune: { sprite: paintDune(), size: 2.6, hit: 0, mirror: true },
  billboardDune: { sprite: paintBillboard(['DUNE', 'SEA'], C.paintTeal, C.white, C.thatch), size: 1.7, hit: 95 },

  fir: { sprite: paintFir(66, 124, false, 2), size: 2.2, hit: 14 },
  firSmall: { sprite: paintFir(48, 78, false, 5), size: 2, hit: 12 },
  chalet: { sprite: paintChalet(), size: 2.4, hit: 135 },
  fence: { sprite: paintFence(), size: 1.8, hit: 74 },
  flowers: { sprite: paintFlowers(), size: 1.4, hit: 0 },
  cow: { sprite: paintCow(), size: 1.7, hit: 0 },
  billboardPastures: { sprite: paintBillboard(['HIGH', 'PASTURES'], C.paintBlue, C.white, C.leaf), size: 1.7, hit: 95 },

  crag: { sprite: paintCrag(130, 104, 3), size: 2.4, hit: 120, mirror: true },
  cragSmall: { sprite: paintCrag(76, 48, 8), size: 2, hit: 60, mirror: true },
  firSnow: { sprite: paintFir(56, 100, true, 4), size: 2, hit: 13 },
  pole: { sprite: paintPole(), size: 1.8, hit: 5 },
  barrier: { sprite: paintBarrier(), size: 1.9, hit: 92 },
  billboardPass: { sprite: paintBillboard(['CLOUD', 'PASS'], C.ink, C.white, C.snow), size: 1.7, hit: 95 },

  deadTree: { sprite: late.paintDeadTree(), size: 2.1, hit: 16, mirror: true },
  scrub: { sprite: late.paintBlades(46, 26, 5, [C.trunkDark, C.thatchDark, C.thatch]), size: 1.5, hit: 0 },
  windpump: { sprite: late.paintWindpump(), size: 2.4, hit: 50 },
  wireFence: { sprite: late.paintWireFence(), size: 1.8, hit: 0 },
  billboardBack: { sprite: paintBillboard(['BACK', 'COUNTRY'], C.woodDark, C.paintYellow, C.thatchDark), size: 1.7, hit: 95 },

  column: { sprite: late.paintColumn(140, false), size: 2.1, hit: 34 },
  columnBroken: { sprite: late.paintColumn(64, true), size: 2.1, hit: 34 },
  temple: { sprite: late.paintTemple(), size: 2.9, hit: 260 },
  ruin: { sprite: late.paintRuin(), size: 2.2, hit: 140 },
  cypress: { sprite: late.paintCypress(), size: 2.2, hit: 16 },
  billboardCity: { sprite: paintBillboard(['ANCIENT', 'CITY'], C.stoneDark, C.white, C.stone), size: 1.7, hit: 95 },

  grain: { sprite: late.paintGrain(), size: 2, hit: 0 },
  bale: { sprite: late.paintBale(), size: 1.8, hit: 46 },
  barn: { sprite: late.paintBarn(), size: 2.6, hit: 230 },
  scarecrow: { sprite: late.paintScarecrow(), size: 1.8, hit: 12 },
  billboardFields: { sprite: paintBillboard(['GOLDEN', 'FIELDS'], C.leafDark, C.paintYellow, C.thatch), size: 1.7, hit: 95 },

  houseBlue: { sprite: late.paintTownHouse(118, C.paintBlue, C.cliff, true), size: 2.1, hit: 112 },
  houseRed: { sprite: late.paintTownHouse(152, C.paintRed, C.cliffLight, false), size: 2.1, hit: 112 },
  houseGreen: { sprite: late.paintTownHouse(118, C.pine, C.cliff, false), size: 2.1, hit: 112 },
  bellTower: { sprite: late.paintBellTower(), size: 2.3, hit: 62 },
  fishingBoat: { sprite: late.paintFishingBoat(), size: 2.2, hit: 0 },
  lamp: { sprite: late.paintLamp(), size: 1.8, hit: 8 },
  bougainvillea: { sprite: paintBush(C.dress), size: 1.7, hit: 0 },
  billboardHarbor: { sprite: paintBillboard(['HARBOR', 'TOWN'], C.paintBlue, C.white), size: 1.7, hit: 95 },

  vines: { sprite: late.paintVines(), size: 1.9, hit: 0 },
  farmhouse: { sprite: late.paintFarmhouse(), size: 2.5, hit: 205 },
  barrels: { sprite: late.paintBarrels(), size: 1.6, hit: 50 },
  billboardWine: { sprite: paintBillboard(['WINE', 'COUNTRY'], C.grape, C.white, C.leaf), size: 1.7, hit: 95 },

  saltMound: { sprite: late.paintSaltMound(), size: 1.9, hit: 0 },
  spire: { sprite: late.paintSpire(), size: 2.6, hit: 60 },
  skull: { sprite: late.paintSkull(), size: 1.4, hit: 0 },
  billboardSalt: { sprite: paintBillboard(['SALT', 'FLATS'], C.paintTeal, C.white, C.white), size: 1.7, hit: 95 },

  standingStone: { sprite: late.paintStandingStone(), size: 1.9, hit: 32 },
  heather: { sprite: late.paintBlades(48, 26, 9, [C.leafDark, C.grape, C.leaf]), size: 1.5, hit: 0 },
  billboardHills: { sprite: paintBillboard(['LONELY', 'HILLS'], C.pine, C.white, C.leaf), size: 1.7, hit: 95 },

  highLamp: { sprite: late.paintHighLamp(), size: 2.6, hit: 10, mirror: true },
  rail: { sprite: late.paintRail(), size: 1.9, hit: 96 },
  officeBlue: { sprite: late.paintOffice(106, 176, C.blueBase, C.blueDark, 2), size: 3, hit: 158 },
  officePale: { sprite: late.paintOffice(126, 128, C.pearlBase, C.pearlDark, 5), size: 3, hit: 188 },
  officeBrown: { sprite: late.paintOffice(96, 210, C.cliff, C.cliffDark, 9), size: 3, hit: 144 },
  highwaySign: { sprite: late.paintHighwaySign(), size: 3.4, hit: 16, legs: 478 },
  billboardExpress: { sprite: paintBillboard(['EXPRESS', 'WAY'], C.ink, C.paintYellow, C.paintBlue), size: 1.7, hit: 95 },

  reeds: { sprite: late.paintBlades(48, 40, 12, [C.leafDark, C.leaf, C.leafLight], C.woodDark), size: 1.6, hit: 0 },
  boathouse: { sprite: late.paintBoathouse(), size: 2.2, hit: 130 },
  billboardLake: { sprite: paintBillboard(['LAKE', 'ROAD'], C.pineDark, C.white, C.paintBlue), size: 1.7, hit: 95 },

  goal: { sprite: late.paintGoal(), size: 2.35, hit: 16, legs: 312 },
  crowdA: crowd(3),
  crowdB: crowd(8),
  crowdC: crowd(15),
} as const satisfies Record<string, SceneryDef>;

export type SceneryName = keyof typeof defs;
export const SCENERY: Record<SceneryName, SceneryDef> = defs;
