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
  // The waterline is at 780 u, so on the left keep gap + spread under about 480
  // (about 370 on the five-lane stretch).
  scenery: [
    // Start: a proper palm avenue.
    { what: 'billboardTitle', at: 60, side: 1, gap: 190 },
    { what: 'palm', at: 20, to: 420, every: 20, side: 0, gap: 70 },
    { what: ['umbrellaRed', 'umbrellaBlue'], at: 110, to: 420, every: 26, side: -1, gap: 260, spread: 160 },
    { what: 'shack', at: 230, side: 1, gap: 260 },
    // First sweepers, marked on the outside.
    { what: 'arrow', at: 440, to: 660, every: 36, side: -1, gap: 70, flip: false },
    { what: ['palmShort', 'palm', 'tuft'], at: 430, to: 800, every: 15, side: 1, gap: 110, spread: 420 },
    { what: ['tuft', 'umbrellaRed', 'rock'], at: 450, to: 800, every: 24, side: -1, gap: 220, spread: 200 },
    { what: 'arrow', at: 820, to: 1060, every: 36, side: 1, gap: 70, flip: true },
    { what: ['palm', 'palmShort'], at: 810, to: 1210, every: 22, side: -1, gap: 90, spread: 60 },
    { what: ['rock', 'tuft', 'palmShort'], at: 810, to: 1210, every: 16, side: 1, gap: 200, spread: 400 },
    { what: 'tower', at: 1130, side: -1, gap: 330 },
    // Dunes: sparse, so the crests stand out.
    { what: ['tuft', 'tuft', 'rock'], at: 1220, to: 1740, every: 12, side: 0, gap: 60, spread: 380 },
    { what: ['palmShort', 'palm'], at: 1240, to: 1740, every: 44, side: 0, gap: 100, spread: 120 },
    { what: 'arrow', at: 1620, to: 1880, every: 36, side: -1, gap: 60, flip: false },
    // Wide beach front: busiest part of the stage.
    { what: 'billboardSurf', at: 1900, side: 1, gap: 180 },
    { what: ['palm', 'palmShort'], at: 1920, to: 2540, every: 24, side: 1, gap: 70 },
    { what: 'palm', at: 1900, to: 2540, every: 30, side: -1, gap: 60 },
    { what: ['umbrellaBlue', 'umbrellaRed'], at: 1930, to: 2540, every: 17, side: -1, gap: 170, spread: 180 },
    { what: ['shack', 'surfboards'], at: 2000, to: 2500, every: 70, side: 1, gap: 270, spread: 60 },
    { what: 'tower', at: 2280, side: -1, gap: 320 },
    // Climb over the big dune.
    { what: ['rock', 'tuft', 'palmShort'], at: 2560, to: 3140, every: 13, side: 0, gap: 90, spread: 330 },
    { what: 'palm', at: 2740, to: 3120, every: 40, side: 0, gap: 70 },
    // The tighter pair: arrows close together.
    { what: 'arrow', at: 3150, to: 3340, every: 24, side: 1, gap: 60, flip: true },
    { what: 'arrow', at: 3440, to: 3640, every: 24, side: -1, gap: 60, flip: false },
    { what: ['palm', 'rock', 'palmShort'], at: 3140, to: 3760, every: 18, side: -1, gap: 150, spread: 200 },
    { what: ['palmShort', 'tuft', 'palm'], at: 3140, to: 3760, every: 14, side: 1, gap: 160, spread: 420 },
    // Rolling run to the end, back into an avenue.
    { what: 'surfboards', at: 3800, side: 1, gap: 120 },
    { what: 'palm', at: 3780, to: 4560, every: 22, side: 0, gap: 70 },
    { what: ['umbrellaRed', 'tuft', 'umbrellaBlue'], at: 3800, to: 4560, every: 21, side: -1, gap: 230, spread: 180 },
    { what: ['tuft', 'palmShort', 'rock'], at: 3800, to: 4560, every: 17, side: 1, gap: 240, spread: 350 },
    { what: 'billboardSurf', at: 4280, side: 1, gap: 200 },
  ],
};
