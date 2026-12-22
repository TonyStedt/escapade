import type { StageDef } from './types';

/**
 * 3-1 Dune Sea. Fast and open: very long bends that can be held flat out until
 * the last two, and a dual carriageway through the middle of the stage. Hardly
 * anything close to the road, so mistakes are cheap.
 */
export const STAGE_3_1: StageDef = {
  id: '3-1',
  name: 'Dune Sea',
  horizon: 'dunes',
  endScenery: ['cactus', 'cactusSmall', 'dune'],
  colors: {
    sky0: '#0888b8',
    sky1: '#20a0c8',
    sky2: '#48b4d0',
    sky3: '#78c8d8',
    sky4: '#a8dce0',
    sky5: '#d0ece0',
    sky6: '#f0f4d8',
    hillFar: '#f0d490',
    hillNear: '#d8b468',
    groundA: '#f8e4a8',
    groundB: '#f0d898',
    groundFar: '#f4dea0',
    roadA: '#a8a498',
    roadB: '#9c988c',
    roadFar: '#a29e92',
    dust: '#f0d890',
    dustShade: '#c8a860',
  },
  road: [
    { length: 260, lanes: 3 },
    { length: 420, curve: 1.6 },
    { length: 140, slope: 7 },
    { length: 140, slope: -7 },
    { length: 120 },
    // Dual carriageway.
    { length: 160, lanes: 6 },
    { length: 180, lanes: 6, median: 260 },
    { length: 420, lanes: 6, median: 260, curve: -1.3 },
    { length: 160, lanes: 6, median: 260 },
    { length: 130, lanes: 6 },
    { length: 180, lanes: 3 },
    { length: 230, curve: 1.9 },
    // It tightens.
    { length: 210, curve: 4.4 },
    { length: 110, slope: 12 },
    { length: 130, slope: -12 },
    { length: 260, curve: -4.4 },
    { length: 160 },
  ],
  scenery: [
    { what: 'billboardDune', at: 80, side: 1, gap: 200 },
    { what: ['cactus', 'cactusSmall', 'deadBush'], at: 40, to: 1060, every: 21, side: 0, gap: 100, spread: 460 },
    { what: 'dune', at: 60, to: 1080, every: 48, side: 0, gap: 460, spread: 420 },
    { what: 'arrow', at: 280, to: 670, every: 48, side: -1, gap: 70, flip: false },
    // Between and beside the carriageways.
    { what: ['cactus', 'cactusSmall', 'cactusSmall'], at: 1300, to: 1930, every: 26, side: 'median', gap: 0 },
    { what: ['cactusSmall', 'deadBush', 'cactus'], at: 1100, to: 2120, every: 24, side: 0, gap: 110, spread: 380 },
    { what: 'dune', at: 1100, to: 2300, every: 44, side: 0, gap: 440, spread: 400 },
    { what: 'arrow', at: 1430, to: 1810, every: 48, side: 1, gap: 70, flip: true },
    { what: 'arrow', at: 2300, to: 2520, every: 44, side: -1, gap: 70, flip: false },
    // Warnings ahead of the two tight bends.
    { what: 'arrow', at: 2432, side: -1, gap: 85, flip: false },
    { what: 'arrow', at: 2880, side: 0, gap: 70, flip: true },
    { what: 'arrow', at: 2530, to: 2735, every: 18, side: -1, gap: 70, flip: false },
    { what: ['cactus', 'deadBush', 'cactusSmall'], at: 2140, to: 3390, every: 18, side: 0, gap: 120, spread: 420 },
    { what: 'dune', at: 2320, to: 3390, every: 42, side: 0, gap: 430, spread: 420 },
    { what: 'arrow', at: 2990, to: 3230, every: 18, side: 1, gap: 70, flip: true },
  ],
};
