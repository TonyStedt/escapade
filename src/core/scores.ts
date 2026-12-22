/** Every score value in the game. Defaults are the original's. */
export const SCORES = {
  /**
   * Points per tick (1/30 s) with all wheels on the road, by speed in steps of
   * `stepKmh` from 0.
   */
  driving: [0, 10, 20, 30, 40, 50, 60, 80, 110, 150, 200, 260, 330, 410, 500, 600, 710, 830, 960],
  stepKmh: 16,
  overtake: 20_000,
  /** At a goal, for every tenth of a second left on the clock. */
  bonusPerTenth: 100_000,
} as const;

export function drivingScore(speed: number): number {
  const step = Math.floor(speed / SCORES.stepKmh);
  return SCORES.driving[Math.min(step, SCORES.driving.length - 1)];
}
