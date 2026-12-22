import { Bitmap, type Point, type Sprite } from './bitmap';

/** x to the right, y up, z forward (away from the camera), in u. */
export type Vec = readonly [x: number, y: number, z: number];

/** A flat, single-colour polygon. */
export interface Face {
  points: readonly Vec[];
  color: number;
}

/** A ball that always faces the camera. */
export interface Ball {
  center: Vec;
  radius: number;
  color: number;
}

export interface Model {
  faces: readonly Face[];
  balls: readonly Ball[];
}

export interface Pose {
  /** Radians. Positive yaw turns the nose to the right. */
  yaw: number;
  /** Radians around the length of the model, about the height `pivot`. */
  roll?: number;
  pivot?: number;
}

/** The camera looks slightly down on the model. */
const ELEVATION = 0.12;
/** Strength of the perspective: the distance at which things halve in size, in u. */
const VIEW_DISTANCE = 600;
/** Pixels per u. Makes the near end of the car as wide as the painted sprite. */
const SCALE = 0.88;

/**
 * Draws a simple 3D model as a sprite, one flat colour per face. Used at
 * startup for poses that would be impractical to paint by hand.
 * The model's origin lands `originY` pixels above the bottom centre.
 */
export function renderModel(model: Model, pose: Pose, w: number, h: number, originY: number): Sprite {
  const b = new Bitmap(w, h);
  const nearest = new Float64Array(w * h).fill(0);
  // Closeness is the perspective scale, which unlike depth is linear on screen.
  const plot = (x: number, y: number, closeness: number, color: number) => {
    const i = y * w + x;
    if (x < 0 || x >= w || y < 0 || y >= h || closeness <= nearest[i]) return;
    nearest[i] = closeness;
    b.set(x, y, color);
  };
  const project = (v: Vec) => {
    const [x, y, z] = rotate(v, pose);
    const up = y * Math.cos(ELEVATION) + z * Math.sin(ELEVATION);
    const depth = z * Math.cos(ELEVATION) - y * Math.sin(ELEVATION);
    const s = (SCALE * VIEW_DISTANCE) / (VIEW_DISTANCE + depth);
    return { x: w / 2 + x * s, y: h - originY - up * s, depth, s };
  };

  for (const { points, color } of model.faces) {
    const p = points.map(project);
    const plane = closenessPlane(p);
    if (!plane) continue; // edge-on
    b.scan(
      p.map((q): Point => [q.x, q.y]),
      (x, y) => plot(x, y, plane.a * (x + 0.5) + plane.b * (y + 0.5) + plane.c, color),
    );
  }
  for (const { center, radius, color } of model.balls) {
    const c = project(center);
    const front = (SCALE * VIEW_DISTANCE) / (VIEW_DISTANCE + c.depth - radius / 2);
    const r = radius * c.s;
    for (let y = Math.floor(c.y - r); y <= c.y + r; y++) {
      for (let x = Math.floor(c.x - r); x <= c.x + r; x++) {
        if ((x + 0.5 - c.x) ** 2 + (y + 0.5 - c.y) ** 2 <= r * r) plot(x, y, front, color);
      }
    }
  }
  return b.finish();
}

function rotate([x, y, z]: Vec, { yaw, roll = 0, pivot = 0 }: Pose): Vec {
  const up = y - pivot;
  const rx = x * Math.cos(roll) + up * Math.sin(roll);
  const ry = up * Math.cos(roll) - x * Math.sin(roll) + pivot;
  return [rx * Math.cos(yaw) + z * Math.sin(yaw), ry, z * Math.cos(yaw) - rx * Math.sin(yaw)];
}

/** Closeness as a linear function of screen position, or null for faces seen edge-on. */
function closenessPlane(p: readonly { x: number; y: number; s: number }[]) {
  const [o] = p;
  for (let i = 1; i + 1 < p.length; i++) {
    const [ux, uy, ud] = [p[i].x - o.x, p[i].y - o.y, p[i].s - o.s];
    const [vx, vy, vd] = [p[i + 1].x - o.x, p[i + 1].y - o.y, p[i + 1].s - o.s];
    const area = ux * vy - uy * vx;
    if (Math.abs(area) < 0.5) continue;
    const a = (ud * vy - uy * vd) / area;
    const b = (ux * vd - ud * vx) / area;
    return { a, b, c: o.s - a * o.x - b * o.y };
  }
  return null;
}

/** Faces of a cylinder lying across the model, from x0 to x1. */
export function wheel(x0: number, x1: number, y: number, z: number, r: number, colors: {
  treadA: number;
  treadB: number;
  side: number;
  hub: number;
}): Face[] {
  const n = 12;
  const rim = (x: number, radius: number): Vec[] =>
    Array.from({ length: n }, (_, i) => {
      const angle = (i / n) * Math.PI * 2;
      return [x, y + Math.sin(angle) * radius, z + Math.cos(angle) * radius] as const;
    });
  const inner = rim(x0, r);
  const outer = rim(x1, r);
  const out = Math.sign(x1 - x0);
  return [
    ...inner.map((_, i): Face => {
      const j = (i + 1) % n;
      return { points: [inner[i], inner[j], outer[j], outer[i]], color: i % 2 ? colors.treadA : colors.treadB };
    }),
    { points: outer, color: colors.side },
    { points: inner, color: colors.side },
    { points: rim(x1 + out * 0.8, r * 0.5), color: colors.hub },
  ];
}

/** An upright disc facing the tail. */
export function disc([x, y, z]: Vec, r: number, color: number): Face {
  return {
    color,
    points: Array.from({ length: 10 }, (_, i): Vec => {
      const a = (i / 10) * Math.PI * 2;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
    }),
  };
}
