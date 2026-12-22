import { ROAD, UNITS_PER_M } from '../core/config';
import type { StageDef } from '../world/stages/types';

/** Curve 1 in stage data, as change of heading in radians per u. */
const CURVE_UNIT = 1e-4;
/** Length over which curves, slopes and widths blend into each other, in metres. */
const SMOOTH = { curve: 60, slope: 80, lanes: 80 } as const;

/**
 * A stage's road, compiled to equal segments. Positions are distances in u from
 * the start; the road repeats after its end.
 */
export class Track {
  /** Number of segments. */
  readonly count: number;
  /** Total length in u. */
  readonly length: number;
  private readonly curves: Float64Array;
  private readonly slopes: Float64Array;
  private readonly edges: Float64Array;

  constructor(readonly stage: StageDef) {
    const curves: number[] = [];
    const slopes: number[] = [];
    const edges: number[] = [];
    let lanes = 3;
    let end = 0;
    for (const section of stage.road) {
      lanes = section.lanes ?? lanes;
      end += (section.length * UNITS_PER_M) / ROAD.segment;
      // Rounding the running total keeps the overall length exact.
      while (curves.length < Math.round(end)) {
        curves.push(section.curve ?? 0);
        slopes.push((section.slope ?? 0) / 100);
        edges.push((lanes * ROAD.lane) / 2);
      }
    }
    this.count = curves.length;
    this.length = this.count * ROAD.segment;
    this.curves = smooth(curves, SMOOTH.curve);
    this.slopes = smooth(slopes, SMOOTH.slope);
    this.edges = smooth(edges, SMOOTH.lanes);
  }

  /** Curve in stage-data units at a distance. Positive bends right. */
  curveAt(distance: number): number {
    return this.curves[this.index(distance)];
  }

  slopeAt(distance: number): number {
    return this.slopes[this.index(distance)];
  }

  /** Centre of the road to its edge line, in u. */
  edgeAt(distance: number): number {
    return this.edges[this.index(distance)];
  }

  /** Change of heading per u at a distance, in radians. */
  bendAt(distance: number): number {
    return this.curveAt(distance) * CURVE_UNIT;
  }

  private index(distance: number): number {
    const i = Math.floor(distance / ROAD.segment) % this.count;
    return i < 0 ? i + this.count : i;
  }
}

/** Moving average over `metres`, wrapping around the ends. */
function smooth(values: readonly number[], metres: number): Float64Array {
  const n = values.length;
  const reach = Math.round((metres * UNITS_PER_M) / ROAD.segment / 2);
  return Float64Array.from(values, (_, i) => {
    let sum = 0;
    for (let k = -reach; k <= reach; k++) sum += values[(i + k + n) % n];
    return sum / (reach * 2 + 1);
  });
}
