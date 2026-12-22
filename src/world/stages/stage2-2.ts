import type { StageDef } from './types';

/**
 * 2-2 Red Gorge. The harder second stage: rock walls right beside the road hide
 * the next bend, and several bends need lifting off or a dab of the brakes.
 */
export const STAGE_2_2: StageDef = {
  id: '2-2',
  name: 'Red Gorge',
  horizon: 'mesas',
  endScenery: ['cliffLow', 'boulder', 'deadBush'],
  colors: {
    sky0: '#3878d0',
    sky1: '#5090d8',
    sky2: '#70a8e0',
    sky3: '#98c0e0',
    sky4: '#c8d0d0',
    sky5: '#e8d8b8',
    sky6: '#f8e0a8',
    hillFar: '#d08858',
    hillNear: '#a85c38',
    groundA: '#e09c60',
    groundB: '#d08c50',
    groundFar: '#d89458',
    roadA: '#a4948c',
    roadB: '#988880',
    roadFar: '#9e8e86',
    dust: '#d89058',
    dustShade: '#a86438',
  },
  road: [
    { length: 220, lanes: 3 },
    // Into the gorge.
    { length: 200, curve: 1.8 },
    { length: 60 },
    { length: 200, curve: -2.6 },
    { length: 90 },
    { length: 220, curve: 4.7 },
    { length: 80, slope: 8 },
    { length: 140, slope: 12 },
    // Blind crest into a left-hander.
    { length: 180, slope: -12, curve: -2.4 },
    { length: 120, slope: -8, curve: -2.4 },
    // Open basin to breathe.
    { length: 280 },
    { length: 180, curve: 1.4 },
    { length: 120 },
    // The narrows: quick left-right-left.
    { length: 160, curve: -3 },
    { length: 60 },
    { length: 170, curve: 4.7 },
    { length: 60 },
    { length: 170, curve: -4.9 },
    { length: 120, slope: 10 },
    { length: 140, slope: -10 },
    { length: 200, curve: 2.2 },
    { length: 200 },
  ],
  scenery: [
    { what: 'billboardGorge', at: 70, side: -1, gap: 190 },
    { what: ['boulder', 'deadBush'], at: 30, to: 200, every: 16, side: 0, gap: 90, spread: 260 },
    // Walls on both sides. Their near edge is 25-40 u from the rumble strip.
    { what: 'cliffLow', at: 170, to: 215, every: 9, side: 0, gap: 230, spread: 30 },
    { what: 'cliff', at: 220, to: 1500, every: 9, side: 0, gap: 215, spread: 15 },
    { what: 'cliffLow', at: 1510, to: 1550, every: 9, side: 0, gap: 220, spread: 60 },
    // The basin.
    { what: ['boulder', 'deadBush', 'deadBush'], at: 1530, to: 2090, every: 11, side: 0, gap: 90, spread: 480 },
    { what: 'cliffLow', at: 1580, to: 2060, every: 60, side: 0, gap: 460, spread: 200 },
    { what: 'arrow', at: 1810, to: 1980, every: 34, side: -1, gap: 60, flip: false },
    // The narrows.
    { what: 'cliff', at: 2100, to: 2960, every: 9, side: 0, gap: 215, spread: 15 },
    { what: ['cliffLow', 'boulder'], at: 2970, to: 3160, every: 14, side: 0, gap: 230, spread: 120 },
    // Arrows stand in front of the walls, on the outside of the tighter bends.
    { what: 'arrow', at: 490, to: 680, every: 28, side: 1, gap: 40, flip: true },
    { what: 'arrow', at: 692, side: 0, gap: 40, flip: false },
    { what: 'arrow', at: 775, to: 980, every: 18, side: -1, gap: 40, flip: false },
    { what: 'arrow', at: 1215, to: 1500, every: 28, side: 1, gap: 40, flip: true },
    { what: 'arrow', at: 2090, to: 2240, every: 26, side: 1, gap: 40, flip: true },
    { what: 'arrow', at: 2305, to: 2460, every: 18, side: -1, gap: 40, flip: false },
    { what: 'arrow', at: 2540, to: 2690, every: 18, side: 1, gap: 40, flip: true },
    { what: 'arrow', at: 2965, to: 3150, every: 30, side: -1, gap: 60, flip: false },
  ],
};
