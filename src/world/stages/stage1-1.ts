import type { StageDef } from './types';

/**
 * 1-1 Palm Shore. Wide and welcoming: long bends that can be taken flat out,
 * low hills, and one tighter pair near the end. About 4.6 km, or a minute at a
 * good pace. Until checkpoints arrive in Phase 5 the stage simply repeats.
 */
export const STAGE_1_1: StageDef = {
  id: '1-1',
  name: 'Palm Shore',
  sea: { side: -1, from: 780 },
  road: [
    // Start line and a long run-up to get through the gears.
    { length: 420, lanes: 3 },
    // First sweepers.
    { length: 260, curve: 1 },
    { length: 120 },
    { length: 280, curve: -1.4 },
    { length: 140 },
    // Two low dunes; the second hides the bend behind it.
    { length: 130, slope: 10 },
    { length: 130, slope: -10 },
    { length: 120, slope: 15 },
    { length: 140, slope: -13, curve: 1.6 },
    { length: 160, curve: 1.6 },
    // Wide beach front.
    { length: 200, lanes: 5 },
    { length: 280, lanes: 5, curve: -1 },
    { length: 160, lanes: 5 },
    // Back to three lanes, climbing in a bend.
    { length: 200, lanes: 3, curve: 1.2, slope: 12 },
    { length: 120, slope: 20 },
    { length: 160, slope: -20 },
    { length: 120, slope: -7 },
    // The tighter pair.
    { length: 200, curve: -2.4 },
    { length: 90 },
    { length: 200, curve: 2.6 },
    { length: 140 },
    // Rolling run to the end.
    { length: 100, slope: 12 },
    { length: 100, slope: -12 },
    { length: 100, slope: 12 },
    { length: 100, slope: -12 },
    { length: 200, curve: -0.8 },
    { length: 200 },
  ],
};
