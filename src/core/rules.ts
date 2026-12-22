/** Difficulty settings, time limits and traffic density. Values are the original's. */
export type Difficulty = 'easy' | 'normal' | 'hard' | 'hardest';

/** Time and traffic are set separately, as in the original. */
export const SETTINGS: { time: Difficulty; traffic: Difficulty } = { time: 'normal', traffic: 'normal' };

const LEVELS: readonly Difficulty[] = ['easy', 'normal', 'hard', 'hardest'];

/** Seconds given on entering each stage: easy, normal, hard, hardest. */
const TIME_LIMITS: Record<string, readonly [number, number, number, number]> = {
  '1-1': [80, 75, 72, 70],
  '2-1': [62, 62, 62, 62],
  '2-2': [65, 65, 65, 65],
  '3-1': [60, 60, 59, 58],
  '3-2': [62, 60, 60, 60],
  // Normal below Hard is the original's own data.
  '3-3': [57, 55, 57, 57],
  '4-1': [65, 65, 63, 63],
  '4-2': [61, 60, 58, 58],
  '4-3': [63, 62, 60, 60],
  '4-4': [66, 65, 64, 62],
  '5-1': [56, 56, 56, 56],
  '5-2': [58, 56, 54, 54],
  '5-3': [56, 56, 54, 54],
  '5-4': [55, 56, 54, 54],
  '5-5': [58, 56, 54, 54],
};

/** Most vehicles on screen at once, for stages 1 to 5. */
const TRAFFIC_LIMITS: Record<Difficulty, readonly number[]> = {
  easy: [2, 2, 3, 4, 5],
  normal: [3, 4, 5, 6, 7],
  hard: [4, 5, 6, 7, 8],
  hardest: [5, 6, 7, 8, 8],
};

/** Seconds for a stage, by its id. */
export function timeLimit(stage: string): number {
  return TIME_LIMITS[stage][LEVELS.indexOf(SETTINGS.time)];
}

/** Most vehicles on screen at once in a stage, by its id. */
export function trafficLimit(stage: string): number {
  return TRAFFIC_LIMITS[SETTINGS.traffic][Number(stage[0]) - 1];
}

/** The clock never shows more than this. */
export const MAX_TIME = 99;
/** The clock turns red from this many seconds down. */
export const LOW_TIME = 10;
