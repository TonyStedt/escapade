import type { Sprite } from './bitmap';
import { type Ball, disc, type Face, type Model, renderModel, type Vec, wheel } from './model';
import { C } from './palette';

/** The traffic: five fictional designs, modelled in 3D and rendered at startup. */
export type VehicleType = 'bubble' | 'wedge' | 'notch' | 'cruiser' | 'truck';

export interface VehicleDef {
  /** Half the width that can be hit, and half the length, in u. */
  half: number;
  halfLength: number;
  paints: readonly Paint[];
}

type Paint = readonly [dark: number, base: number, light: number];
const BLUE: Paint = [C.blueDark, C.blueBase, C.blueLight];
const GOLD: Paint = [C.goldDark, C.goldBase, C.goldLight];
const PEARL: Paint = [C.pearlDark, C.pearlBase, C.pearlLight];
const GREEN: Paint = [C.greenDark, C.greenBase, C.greenLight];
const ORANGE: Paint = [C.orangeDark, C.orangeBase, C.orangeLight];
/** Models are built in this paint and then recoloured. */
const [DARK, BASE, LIGHT] = BLUE;

export const VEHICLES: Record<VehicleType, VehicleDef> = {
  bubble: { half: 31, halfLength: 66, paints: [GOLD, GREEN, PEARL, ORANGE] },
  wedge: { half: 37, halfLength: 92, paints: [BLUE, PEARL, GOLD] },
  notch: { half: 36, halfLength: 88, paints: [GREEN, BLUE, ORANGE] },
  cruiser: { half: 40, halfLength: 112, paints: [PEARL, GREEN, BLUE] },
  truck: { half: 48, halfLength: 160, paints: [BLUE, ORANGE, GREEN] },
};

type Outline = readonly (readonly [z: number, y: number])[];

/** Collects the faces of one vehicle. */
class Builder implements Model {
  readonly faces: Face[] = [];
  readonly balls: Ball[] = [];

  quad(color: number, ...points: Vec[]): void {
    this.faces.push({ points, color });
  }

  /** The same quad on both sides, given for the right one. */
  sides(color: number, x: number, ...zy: readonly (readonly [z: number, y: number])[]): void {
    for (const side of [-1, 1]) this.faces.push({ color, points: zy.map(([z, y]): Vec => [side * x, y, z]) });
  }

  /** A side view stretched to a width. `colors` run along the outline, from the tail over the top. */
  body(outline: Outline, half: number, colors: readonly number[]): void {
    outline.forEach(([z0, y0], i) => {
      const [z1, y1] = outline[(i + 1) % outline.length];
      this.quad(colors[i] ?? C.carTrim, [-half, y0, z0], [half, y0, z0], [half, y1, z1], [-half, y1, z1]);
    });
    this.sides(BASE, half, ...outline);
  }

  box(x: number, y0: number, y1: number, z0: number, z1: number, back: number, side: number, top: number): void {
    this.quad(back, [-x, y0, z0], [x, y0, z0], [x, y1, z0], [-x, y1, z0]);
    this.quad(top, [-x, y1, z0], [x, y1, z0], [x, y1, z1], [-x, y1, z1]);
    this.quad(side, [-x, y0, z1], [x, y0, z1], [x, y1, z1], [-x, y1, z1]);
    this.sides(side, x, [z0, y0], [z0, y1], [z1, y1], [z1, y0]);
  }

  wheels(half: number, r: number, width: number, ...zs: number[]): void {
    for (const side of [-1, 1]) {
      for (const z of zs) {
        this.faces.push(...wheel(side * (half - width), side * (half + 1), r, z, r, {
          treadA: C.treadA,
          treadB: C.treadB,
          side: C.carOutline,
          hub: C.carChrome,
        }));
      }
    }
  }

  shadow(half: number, halfLength: number): void {
    const [x, z] = [half + 5, halfLength + 4];
    this.quad(C.carShadow, [-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]);
  }

  /** Something flat on the tail, mirrored to both sides. */
  tail(color: number, x0: number, x1: number, y0: number, y1: number, z: number): void {
    for (const s of [-1, 1]) this.quad(color, [s * x0, y0, z], [s * x1, y0, z], [s * x1, y1, z], [s * x0, y1, z]);
  }

  plate(y: number, z: number): void {
    this.quad(C.carChrome, [-8, y, z], [8, y, z], [8, y + 5, z], [-8, y + 5, z]);
  }

  person(x: number, y: number, z: number, hair: number): void {
    this.balls.push({ center: [x, y, z], radius: 8, color: C.shirt });
    this.balls.push({ center: [x, y + 11, z + 1], radius: 5, color: C.skin });
    this.balls.push({ center: [x, y + 12.5, z - 2], radius: 5.8, color: hair });
  }
}

/** Small and round, with a big rear window. */
function bubble(): Model {
  const b = new Builder();
  b.shadow(33, 66);
  b.body(
    [[-60, 9], [-66, 18], [-64, 34], [-54, 44], [-38, 64], [-20, 70], [8, 68], [28, 46], [54, 38], [65, 26], [62, 9]],
    33,
    [C.carTrim, BASE, LIGHT, BASE, LIGHT, LIGHT, C.glass, LIGHT, BASE, BASE],
  );
  b.quad(C.carOutline, [-26, 45.5, -54.5], [26, 45.5, -54.5], [23, 62, -41], [-23, 62, -41]);
  b.quad(C.glass, [-24, 47, -54], [24, 47, -54], [21, 60.5, -43], [-21, 60.5, -43]);
  b.sides(C.glass, 33.6, [-44, 47], [-32, 62], [-10, 64], [-10, 47]);
  b.sides(C.glass, 33.6, [-6, 47], [-6, 64], [6, 63], [20, 47]);
  for (const s of [-1, 1]) {
    b.faces.push(disc([s * 25, 29, -66.6], 5.5, C.carChrome), disc([s * 25, 29, -67.2], 4.2, C.tail));
  }
  b.tail(C.carChrome, 0, 31, 14, 18, -67.4);
  b.plate(22, -66.8);
  b.wheels(33, 13, 10, -42, 42);
  return b;
}

/** Low fastback with louvres and a lamp strip across the tail. */
function wedge(): Model {
  const b = new Builder();
  b.shadow(41, 92);
  b.body(
    [[-88, 11], [-92, 20], [-90, 36], [-76, 39], [-18, 55], [12, 53], [44, 36], [84, 25], [92, 15], [88, 11]],
    41,
    [C.carTrim, BASE, LIGHT, BASE, LIGHT, C.glass, BASE, LIGHT, DARK],
  );
  for (let i = 0; i < 5; i++) {
    const z = -70 + i * 10;
    const y = 41 + ((z + 76) / 58) * 16;
    b.quad(C.carOutline, [-29, y, z], [29, y, z], [28, y + 1.6, z + 6], [-28, y + 1.6, z + 6]);
  }
  b.sides(C.glass, 41.6, [-34, 41], [-20, 51], [8, 50], [30, 39]);
  b.sides(DARK, 41.6, [-88, 12], [-90, 18], [88, 18], [86, 12]);
  b.tail(C.carOutline, 0, 38, 24, 33, -92.4);
  b.tail(C.tail, 11, 36, 26, 31, -93);
  b.plate(26, -93);
  b.wheels(41, 15, 14, -56, 58);
  return b;
}

/** Square-cut coupe with a boot and a spoiler. */
function notch(): Model {
  const b = new Builder();
  b.shadow(40, 88);
  b.body(
    [[-84, 11], [-88, 18], [-87, 41], [-52, 43], [-38, 61], [4, 61], [26, 42], [82, 35], [88, 16], [84, 11]],
    40,
    [C.carTrim, BASE, LIGHT, BASE, LIGHT, C.glass, LIGHT, BASE, DARK],
  );
  b.quad(C.carOutline, [-34, 44, -52.6], [34, 44, -52.6], [32, 59.5, -40.6], [-32, 59.5, -40.6]);
  b.quad(C.glass, [-32, 45.5, -52.4], [32, 45.5, -52.4], [30, 58, -42.6], [-30, 58, -42.6]);
  b.sides(C.glass, 40.6, [-44, 45], [-35, 58], [-14, 58], [-14, 45]);
  b.sides(C.glass, 40.6, [-10, 45], [-10, 58], [3, 58], [18, 45]);
  b.box(38, 48, 51, -88, -76, DARK, DARK, LIGHT);
  for (const s of [-1, 1]) b.quad(DARK, [s * 28, 41, -84], [s * 32, 41, -84], [s * 32, 48, -84], [s * 28, 48, -84]);
  b.tail(C.tail, 24, 38, 25, 36, -88.6);
  b.tail(C.amber, 19, 24, 25, 36, -88.6);
  b.tail(C.carTrim, 0, 39, 13, 19, -88.6);
  b.plate(27, -88.8);
  b.wheels(40, 15, 12, -54, 56);
  return b;
}

/** Long open-top cruiser with tail fins and two people out for a drive. */
function cruiser(): Model {
  const b = new Builder();
  b.shadow(44, 112);
  b.body(
    [[-106, 13], [-112, 20], [-108, 36], [-50, 40], [36, 39], [100, 34], [112, 20], [106, 13]],
    44,
    [C.carTrim, BASE, LIGHT, C.carTrim, LIGHT, BASE, DARK],
  );
  // Fins, with the lamps set into their ends.
  for (const s of [-1, 1]) {
    for (const x of [44.4, 37]) b.quad(BASE, [s * x, 34, -114], [s * x, 52, -116], [s * x, 40, -40], [s * x, 34, -40]);
    b.quad(LIGHT, [s * 37, 52, -116], [s * 44.4, 52, -116], [s * 44.4, 40, -40], [s * 37, 40, -40]);
    b.quad(BASE, [s * 37, 20, -114], [s * 44.4, 20, -114], [s * 44.4, 52, -116], [s * 37, 52, -116]);
    b.faces.push(disc([s * 40.7, 38, -116.6], 3.6, C.tail), disc([s * 40.7, 29, -116], 3, C.tail));
  }
  b.sides(C.carChrome, 44.8, [-104, 24], [-104, 27], [104, 26], [104, 23]);
  b.tail(C.carChrome, 0, 44, 14, 20, -114);
  b.plate(24, -112.8);
  // Bench seat, people and windscreen.
  b.quad(C.dress, [-34, 38, -32], [34, 38, -32], [33, 50, -36], [-33, 50, -36]);
  b.person(-16, 44, -18, C.hairDark);
  b.person(16, 44, -18, C.hairFair);
  b.quad(C.carChrome, [-35, 38, 24], [35, 38, 24], [31, 57, 12], [-31, 57, 12]);
  for (const dz of [-0.8, 0.8]) b.quad(C.glass, [-33, 40, 22.8 + dz], [33, 40, 22.8 + dz], [30, 55, 13 + dz], [-30, 55, 13 + dz]);
  b.wheels(44, 15, 12, -66, 68);
  return b;
}

/** Box truck, tall enough to hide the road ahead. */
function truck(): Model {
  const b = new Builder();
  b.shadow(52, 160);
  b.box(44, 24, 98, 96, 156, DARK, BASE, LIGHT);
  b.box(52, 26, 152, -160, 88, C.box, C.boxShade, C.box);
  // Doors with bars and hinges, and a band of colour with our own sunrise badge.
  b.quad(C.carTrim, [-0.8, 28, -160.6], [0.8, 28, -160.6], [0.8, 150, -160.6], [-0.8, 150, -160.6]);
  b.tail(BASE, 0.8, 50, 78, 108, -160.6);
  b.tail(LIGHT, 0.8, 50, 104, 108, -160.8);
  b.faces.push(disc([0, 93, -161.2], 17, LIGHT), disc([0, 93, -161.6], 13, C.goldBase));
  b.tail(DARK, 0, 24, 78, 88, -162);
  b.tail(C.carChrome, 9, 11, 30, 76, -161);
  b.tail(C.carChrome, 9, 11, 110, 148, -161);
  b.tail(C.carTrim, 0, 52, 24, 28, -161);
  b.sides(BASE, 52.6, [-160, 78], [-160, 108], [88, 108], [88, 78]);
  // Underframe, lamps, plate and mud flaps.
  b.box(40, 14, 24, -154, 100, C.carTrim, C.carTrim, C.carTrim);
  b.tail(C.tail, 34, 48, 16, 23, -160.6);
  b.tail(C.amber, 28, 34, 16, 23, -160.6);
  b.plate(16, -160.8);
  b.tail(C.carOutline, 28, 50, 4, 14, -146);
  b.wheels(50, 18, 20, -118, -78, 122);
  return b;
}

const MODELS: Record<VehicleType, () => Model> = { bubble, wedge, notch, cruiser, truck };

/** Angles the traffic is drawn at, in radians. Mirrored for the other side. */
const YAWS = [0, 0.12, 0.25, 0.4, 0.6] as const;
const TALLEST: Record<VehicleType, number> = { bubble: 72, wedge: 58, notch: 63, cruiser: 64, truck: 154 };

interface Views {
  /** Pixels from the bottom of the sprite to the ground under the middle of the vehicle. */
  origin: number;
  /** By paint, then by angle. */
  sprites: Sprite[][];
}

function render(type: VehicleType): Views {
  const { half, halfLength, paints } = VEHICLES[type];
  const model = MODELS[type]();
  // Room for the near end, which perspective makes bigger.
  const near = 600 / (600 - halfLength - 20);
  const origin = Math.ceil(halfLength * 0.15 + 6);
  const h = Math.ceil(TALLEST[type] * near) + origin;
  const views = YAWS.map((yaw) => {
    const w = 2 * Math.ceil((half * Math.cos(yaw) + halfLength * Math.sin(yaw) + 8) * near);
    return renderModel(model, { yaw }, w, h, origin);
  });
  return { origin, sprites: paints.map((paint) => views.map((view) => repaint(view, paint))) };
}

function repaint(sprite: Sprite, paint: Paint): Sprite {
  const swap = (color: number) => {
    const i = BLUE.indexOf(color);
    return i < 0 ? color : paint[i];
  };
  return { w: sprite.w, h: sprite.h, data: sprite.data.map(swap) };
}

const VIEWS = Object.fromEntries(
  (Object.keys(VEHICLES) as VehicleType[]).map((type) => [type, render(type)]),
) as Record<VehicleType, Views>;

/**
 * @param yaw how far the nose points to the right as seen from the camera, in radians
 */
export function vehicleView(type: VehicleType, paint: number, yaw: number): { sprite: Sprite; flip: boolean; origin: number } {
  const { origin, sprites } = VIEWS[type];
  const angle = Math.abs(yaw);
  let best = 0;
  YAWS.forEach((y, i) => {
    if (Math.abs(y - angle) < Math.abs(YAWS[best] - angle)) best = i;
  });
  return { sprite: sprites[paint][best], flip: yaw < 0, origin };
}
