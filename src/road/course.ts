import { FINISH, FORK, ROAD, UNITS_PER_M } from '../core/config';
import type { RoadSection, StageDef } from '../world/stages/types';

/** Edge line to the outer edge of the rumble strip, in u. */
export const VERGE = ROAD.shoulder + ROAD.rumble;

/** Curve 1 in stage data, as change of heading in radians per u. */
const CURVE_UNIT = 1e-4;
/** Length over which curves, slopes and widths blend into each other, in metres. */
const SMOOTH = { curve: 60, slope: 80, lanes: 80, median: 100 } as const;
/** Segments before the fork that move along when a road is chosen. The camera must be within them. */
const BEHIND = 10;

/** One stage as part of the course. All distances are in u from the start of the run. */
export interface Leg {
  readonly stage: StageDef;
  readonly start: number;
  /** Where the stage's own road ends and the approach to the fork or the goal begins. */
  readonly tail: number;
  /** Where the road splits, or Infinity if the stage has no fork. */
  readonly fork: number;
  /** The finish line, or Infinity if the stage has a fork. */
  readonly goal: number;
  /** Where the next stage begins. */
  readonly end: number;
  chosen: boolean;
}

/**
 * A short piece of road. Everything across the road is measured from a
 * reference line, which `curve` bends. The road's centre is usually on it; two
 * roads side by side each have their own centre. All widths are in u.
 */
interface Segment {
  readonly leg: Leg;
  curve: number;
  readonly slope: number;
  /** Half the width of one road, to its edge line. */
  readonly edge: number;
  /** Centre of the (left) road at the start and end of the segment. */
  a0: number;
  a1: number;
  /** Centre of the right road, or NaN if there is only one. */
  b0: number;
  b1: number;
}

/**
 * The road driven so far and the road ahead. Stages are added as they are
 * reached. After a fork both roads exist until the player picks one, which then
 * becomes the reference line.
 */
export class Course {
  readonly legs: Leg[] = [];
  private readonly segments: Segment[] = [];

  /** Distance where the known road ends. */
  get end(): number {
    return this.segments.length * ROAD.segment;
  }

  /** Append a stage, followed by its fork and both roads after it, or by the finish. */
  add(stage: StageDef, forks: boolean): Leg {
    const start = this.end;
    const own = compile(stage.road);
    const approach = compile(forks ? FORK.approach : FINISH.road, lastLanes(stage.road));
    const tail = start + own.length * ROAD.segment;
    const fork = forks ? tail + approach.length * ROAD.segment : Infinity;
    const leg: Leg = {
      stage,
      start,
      tail,
      fork,
      goal: forks ? Infinity : tail + FINISH.goal * UNITS_PER_M,
      end: tail + (approach.length + (forks ? BRANCH.curves.length : 0)) * ROAD.segment,
      chosen: false,
    };
    const merged = Math.round((FORK.merged * UNITS_PER_M) / ROAD.segment);
    own.forEach((s) => this.segments.push({ leg, ...s }));
    approach.forEach((s, i) => {
      // The last stretch is already two roads, side by side without a gap.
      const split = forks && i >= approach.length - merged;
      this.segments.push(split ? { leg, ...s, ...pair(s.edge, 0, 0) } : { leg, ...s });
    });
    if (forks) {
      BRANCH.curves.forEach((_, i) => {
        const [s0, s1] = [BRANCH.split[i], BRANCH.split[i + 1]];
        this.segments.push({ leg, curve: 0, slope: 0, edge: HALF_ROAD, a0: -s0, a1: -s1, b0: s0, b1: s1 });
      });
    }
    this.legs.push(leg);
    return leg;
  }

  /**
   * Take the left (-1) or right (1) road at a leg's fork. Its centre becomes the
   * reference line, so everything measured from the old one has to move.
   * @returns how far to move something at a given distance
   */
  choose(leg: Leg, side: -1 | 1): (z: number) => number {
    leg.chosen = true;
    const fork = leg.fork / ROAD.segment;
    const first = fork - BEHIND;
    const last = leg.end / ROAD.segment;
    const moves: number[] = [];
    for (let i = first; i < last; i++) {
      const s = this.segments[i];
      const [m0, m1] = [(-side * (s.b0 - s.a0)) / 2, (-side * (s.b1 - s.a1)) / 2];
      moves.push(m0);
      if (i === last - 1) moves.push(m1);
      s.a0 += m0;
      s.b0 += m0;
      s.a1 += m1;
      s.b1 += m1;
      if (i >= fork) s.curve = side * BRANCH.curves[i - fork];
    }
    return (z) => {
      const t = z / ROAD.segment - first;
      const i = Math.floor(t);
      if (i < 0 || i >= moves.length - 1) return 0;
      return moves[i] + (moves[i + 1] - moves[i]) * (t - i);
    };
  }

  legAt(z: number): Leg {
    return this.at(z).leg;
  }

  /** Curve in stage-data units at a distance. Positive bends right. */
  curveAt(z: number): number {
    return this.at(z).curve;
  }

  /** Change of heading per u at a distance, in radians. */
  bendAt(z: number): number {
    return this.at(z).curve * CURVE_UNIT;
  }

  slopeAt(z: number): number {
    return this.at(z).slope;
  }

  /** Half the width of one road, to its edge line. */
  edgeAt(z: number): number {
    return this.at(z).edge;
  }

  /** Centre of the left or only road. */
  firstRoad(z: number): number {
    const s = this.at(z);
    return s.a0 + (s.a1 - s.a0) * part(z);
  }

  /** Centre of the right road, or NaN if there is only one. */
  secondRoad(z: number): number {
    const s = this.at(z);
    return s.b0 + (s.b1 - s.b0) * part(z);
  }

  /** Centre of the road nearest to x. */
  nearestRoad(z: number, x: number): number {
    const a = this.firstRoad(z);
    const b = this.secondRoad(z);
    return Math.abs(b - x) < Math.abs(a - x) ? b : a;
  }

  /** Whether a point is on asphalt or rumble strip. */
  paved(z: number, x: number): boolean {
    return Math.abs(x - this.nearestRoad(z, x)) <= this.edgeAt(z) + VERGE;
  }

  /** The outer edge line on one side, counting both roads. */
  outerAt(z: number, side: number): number {
    const b = this.secondRoad(z);
    const centre = side > 0 && !Number.isNaN(b) ? b : this.firstRoad(z);
    return centre + side * this.edgeAt(z);
  }

  /** How far left and right a car may stray. After a fork it can't cross to the other road. */
  limitsAt(z: number, stray: number): [min: number, max: number] {
    const { leg } = this.at(z);
    // The crowd stands close to the road at the finish.
    stray *= Math.max(0.05, Math.min(1, (leg.goal - z) / (FINISH.funnel * UNITS_PER_M)));
    const min = this.outerAt(z, -1) - VERGE - stray;
    const max = this.outerAt(z, 1) + VERGE + stray;
    const [a, b] = [this.firstRoad(z), this.secondRoad(z)];
    if (!leg.chosen || z < leg.fork || Number.isNaN(b)) return [min, max];
    const middle = (a + b) / 2;
    return Math.abs(a) < Math.abs(b) ? [min, Math.min(middle, max)] : [Math.max(middle, min), max];
  }

  /** Lane centres of all roads, left to right. */
  lanesAt(z: number): number[] {
    const n = Math.max(1, Math.round((this.edgeAt(z) * 2) / ROAD.lane));
    const lanes = (centre: number) => Array.from({ length: n }, (_, i) => centre + (i - (n - 1) / 2) * ROAD.lane);
    const b = this.secondRoad(z);
    return Number.isNaN(b) ? lanes(this.firstRoad(z)) : [...lanes(this.firstRoad(z)), ...lanes(b)];
  }

  /** How far a road's centre moves sideways between two distances, for a vehicle keeping to it. */
  drift(from: number, to: number, x: number): number {
    const [a0, b0, a1, b1] = [this.firstRoad(from), this.secondRoad(from), this.firstRoad(to), this.secondRoad(to)];
    if (Number.isNaN(b0) !== Number.isNaN(b1)) return 0;
    return Math.abs(b0 - x) < Math.abs(a0 - x) ? b1 - b0 : a1 - a0;
  }

  /** Where open water begins on a side at a distance, from the reference line. Infinity if there is none. */
  seaAt(z: number, side: -1 | 1): number {
    const { sea } = this.legAt(z).stage;
    if (!sea || (sea.side !== 0 && sea.side !== side)) return Infinity;
    const leg = this.legAt(z);
    // The shore swings away before the fork, and in again after it.
    const away = Math.max(0, z - leg.tail + SHORE, leg.start > 0 ? leg.start + SHORE - z : 0);
    return sea.from + away * away * SHORE_RATE;
  }

  private at(z: number): Segment {
    const i = Math.floor(z / ROAD.segment);
    return this.segments[Math.max(0, Math.min(this.segments.length - 1, i))];
  }
}

const SHORE = 250 * UNITS_PER_M;
const SHORE_RATE = 7e-5;

/** Position within a segment, 0 to 1. */
function part(z: number): number {
  const t = z / ROAD.segment;
  return t - Math.floor(t);
}

function lastLanes(road: readonly RoadSection[]): number {
  return road.reduce((lanes, s) => s.lanes ?? lanes, 3);
}

type Piece = Omit<Segment, 'leg'>;

/** Two roads next to each other, from the half width of both together and half the gap between them. */
function pair(edge: number, gap0: number, gap1: number): Pick<Segment, 'edge' | 'a0' | 'a1' | 'b0' | 'b1'> {
  const half = edge / 2;
  return { edge: half, a0: -half - gap0, a1: -half - gap1, b0: half + gap0, b1: half + gap1 };
}

/** Turn road sections into equal segments, smoothing where sections meet. */
function compile(road: readonly RoadSection[], startLanes = 3): Piece[] {
  const curves: number[] = [];
  const slopes: number[] = [];
  const edges: number[] = [];
  const medians: number[] = [];
  let lanes = startLanes;
  let end = 0;
  for (const section of road) {
    lanes = section.lanes ?? lanes;
    end += (section.length * UNITS_PER_M) / ROAD.segment;
    // Rounding the running total keeps the overall length exact.
    while (curves.length < Math.round(end)) {
      curves.push(section.curve ?? 0);
      slopes.push((section.slope ?? 0) / 100);
      edges.push((lanes * ROAD.lane) / 2);
      medians.push((section.median ?? 0) / 2);
    }
  }
  const curve = smooth(curves, SMOOTH.curve);
  const slope = smooth(slopes, SMOOTH.slope);
  const edge = smooth(edges, SMOOTH.lanes);
  const gap = smooth(medians, SMOOTH.median);
  return curves.map((_, i) => {
    const next = gap[Math.min(i + 1, gap.length - 1)];
    const base = { curve: curve[i], slope: slope[i], edge: edge[i], a0: 0, a1: 0, b0: NaN, b1: NaN };
    return gap[i] > 0 || next > 0 ? { ...base, ...pair(edge[i], gap[i], next) } : base;
  });
}

/** Moving average over `metres`. Beyond the ends the first and last values continue. */
function smooth(values: readonly number[], metres: number): number[] {
  const n = values.length;
  const reach = Math.round((metres * UNITS_PER_M) / ROAD.segment / 2);
  return values.map((_, i) => {
    let sum = 0;
    for (let k = -reach; k <= reach; k++) sum += values[Math.max(0, Math.min(n - 1, i + k))];
    return sum / (reach * 2 + 1);
  });
}

const HALF_ROAD = (FORK.lanes * ROAD.lane) / 2;

/**
 * The two roads after a fork, as mirror images. `split` is each road's distance
 * from the middle at every segment boundary. It is worked out exactly like the
 * view does it, so choosing a road doesn't move the picture.
 */
const BRANCH = (() => {
  const curves = compile(FORK.branch).map((s) => s.curve);
  const split = [HALF_ROAD];
  let heading = 0;
  for (const curve of curves) {
    const bend = curve * CURVE_UNIT;
    split.push(split[split.length - 1] + heading * ROAD.segment + (bend * ROAD.segment ** 2) / 2);
    heading += bend * ROAD.segment;
  }
  return { curves, split };
})();
