import type { SceneryName } from '../../gfx/scenery';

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
   * anything tighter means braking or lifting off.
   */
  curve?: number;
  /** Percent, positive uphill. 8 is a mild hill, 20 a steep one. */
  slope?: number;
  /** Road width as a number of 3.7 m lanes. */
  lanes?: number;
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
  /** -1 left, 1 right, 0 both sides. */
  side: -1 | 0 | 1;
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
  road: readonly RoadSection[];
  scenery: readonly SceneryRow[];
  /** Open water along one side, starting this many u from the centre of the road. */
  sea?: { side: -1 | 1; from: number };
}
