import type { ColorName } from '../../gfx/palette';
import type { SceneryName } from '../../gfx/scenery';
import type { HorizonName } from '../../gfx/sky';

/**
 * One stretch of road. Values left out are 0 (straight, level) or carry on from
 * the previous section (lanes). Changes are smoothed where sections meet, so
 * keep sections at least 80 m long or they won't reach their full value.
 */
export interface RoadSection {
  /** Metres. At 293 km/h the car covers about 80 m per second. */
  length: number;
  /**
   * Positive bends right, negative left. The radius is 333 m / curve: 1 is a
   * gentle bend, 2 needs real steering, 3.5 is the limit at top speed, and
   * tighter means lifting off: 4.5 holds at about 225 km/h, 5.4 at about 185. It takes
   * 160 m or more of that to push a flat-out car off the road.
   */
  curve?: number;
  /** Percent, positive uphill. 8 is a mild hill, 20 a steep one. */
  slope?: number;
  /** Road width as a number of 3.7 m lanes. */
  lanes?: number;
  /**
   * Splits the road into two carriageways with this much ground between them, in
   * u. Needs an even number of lanes, constant for 50 m before and after.
   */
  median?: number;
}

/** One roadside object, or a row of them. */
export interface SceneryRow {
  /** One name, or several to alternate between. */
  what: SceneryName | readonly SceneryName[];
  /** Metres from the start of the stage. */
  at: number;
  /** End of the row and spacing, in metres. Leave out for a single object. */
  to?: number;
  every?: number;
  /** -1 left, 1 right, 0 both sides, or on the ground between two carriageways. */
  side: -1 | 0 | 1 | 'median';
  /** From the outer edge of the rumble strip to the middle of the object, in u. */
  gap: number;
  /** Random extra gap, up to this many u. Always the same for a given stage. */
  spread?: number;
  /** Mirror the sprite, e.g. to point an arrow left. Defaults to the object's own rule. */
  flip?: boolean;
}

export interface StageDef {
  /** Position in the route tree, e.g. '1-1'. */
  id: string;
  name: string;
  /** The name as written on fork signs, if it needs splitting. Up to two words of 8 letters. */
  sign?: string;
  /**
   * The stage's own road, from checkpoint to the approach to the fork or the goal. It must
   * start with 3 lanes, and start and end straight and level.
   */
  road: readonly RoadSection[];
  scenery: readonly SceneryRow[];
  /** What lines the road at the end: at the fork, or around the goal. */
  endScenery: readonly SceneryName[];
  /** Open water (or whatever `sea` colours show) on one side or both (0), this many u from the centre. */
  sea?: { side: -1 | 0 | 1; from: number };
  horizon: HorizonName;
  /** Colours that differ from the defaults, which are those of 1-1. Faded in at the checkpoint. */
  colors?: Partial<Record<ColorName, string>>;
}
