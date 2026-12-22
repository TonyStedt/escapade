import { Rng } from '../core/rng';
import { Bitmap, type Point, type Sprite } from './bitmap';
import { C } from './palette';

/** Roadside objects, all our own designs. Painted once at startup. */
export interface SceneryDef {
  sprite: Sprite;
  /** Size on the road: u per sprite pixel. For comparison, the car is 84 u wide. */
  size: number;
  /** Half the width that can be hit, in u, around the foot. 0 = drive straight through. */
  hit: number;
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

function paintBillboard(lines: readonly string[], back: number, front: number): Sprite {
  const b = new Bitmap(152, 104);
  for (const x of [28, 118]) b.rect(x, 62, 6, 42, C.woodDark);
  b.rect(0, 0, 152, 66, C.ink);
  b.rect(3, 3, 146, 60, back);
  // A low sun and waves behind the lettering.
  b.ellipse(120, 41, 21, 21, C.paintYellow);
  for (let x = 3; x < 149; x++) {
    const y = Math.round(51 + Math.sin(x / 6) * 2);
    b.rect(x, y, 1, 63 - y, C.paintTeal);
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
} as const satisfies Record<string, SceneryDef>;

export type SceneryName = keyof typeof defs;
export const SCENERY: Record<SceneryName, SceneryDef> = defs;
