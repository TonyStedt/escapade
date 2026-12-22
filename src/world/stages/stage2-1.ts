import type { StageDef } from './types';

/**
 * 2-1 Stone Arches. The easy second stage: green country, wide bends (only
 * one needs a lift), and three rows of arches that turn the road into a tunnel.
 * The arches' feet stand close to the road (about 53 u from the rumble strip), so
 * running wide there hurts.
 */
export const STAGE_2_1: StageDef = {
  id: '2-1',
  name: 'Stone Arches',
  horizon: 'hills',
  endScenery: ['tree', 'treeSmall', 'bush'],
  colors: {
    sky0: '#2068d0',
    sky1: '#3880e0',
    sky2: '#5098e8',
    sky3: '#70b0f0',
    sky4: '#90c8f8',
    sky5: '#b8e0f8',
    sky6: '#e0f4f8',
    hillFar: '#70b088',
    hillNear: '#489868',
    groundA: '#70c048',
    groundB: '#60b03c',
    groundFar: '#68b842',
    roadA: '#a09c94',
    roadB: '#94908a',
    roadFar: '#9a968f',
    dust: '#a8b468',
    dustShade: '#809048',
  },
  road: [
    { length: 240, lanes: 3 },
    // First arches, straight on.
    { length: 330 },
    { length: 260, curve: 1.5 },
    { length: 100 },
    { length: 130, slope: 14 },
    { length: 130, slope: -14 },
    { length: 240, curve: -1.8 },
    // Second row, in a bend.
    { length: 120 },
    { length: 360, curve: 1.2 },
    { length: 120 },
    { length: 260, curve: -4.6, slope: 6 },
    { length: 120, slope: -9 },
    { length: 220, curve: 2 },
    // Third row, over a rise.
    { length: 100 },
    { length: 120, slope: 12 },
    { length: 120, slope: -12 },
    { length: 260 },
  ],
  scenery: [
    { what: 'billboardArches', at: 90, side: 1, gap: 190 },
    { what: ['tree', 'treeSmall'], at: 60, to: 240, every: 22, side: 0, gap: 110, spread: 90 },
    { what: 'arch', at: 270, to: 540, every: 30, side: 'median', gap: 0 },
    { what: ['bush', 'treeSmall', 'tree'], at: 280, to: 560, every: 26, side: 0, gap: 280, spread: 260 },
    // Farmland with walls and sheep.
    { what: 'arrow', at: 590, to: 830, every: 34, side: -1, gap: 60, flip: false },
    { what: 'wall', at: 580, to: 840, every: 6, side: 1, gap: 170 },
    { what: 'sheep', at: 590, to: 1180, every: 11, side: 0, gap: 320, spread: 380 },
    { what: ['tree', 'bush'], at: 860, to: 1190, every: 19, side: 0, gap: 90, spread: 160 },
    { what: 'arrow', at: 1190, to: 1420, every: 34, side: 1, gap: 60, flip: true },
    { what: ['treeSmall', 'tree', 'bush'], at: 1200, to: 1430, every: 15, side: -1, gap: 80, spread: 200 },
    // Second row.
    { what: 'arch', at: 1530, to: 1890, every: 30, side: 'median', gap: 0 },
    { what: ['tree', 'treeSmall'], at: 1530, to: 1900, every: 18, side: 0, gap: 300, spread: 200 },
    { what: ['bush', 'treeSmall'], at: 1920, to: 2030, every: 12, side: 0, gap: 90, spread: 120 },
    // A pair of boards ahead of the one bend that can't be taken flat out.
    { what: 'arrow', at: 1920, side: 0, gap: 60, flip: true },
    { what: 'arrow', at: 2040, to: 2270, every: 18, side: 1, gap: 60, flip: true },
    { what: 'wall', at: 2040, to: 2280, every: 6, side: -1, gap: 190 },
    { what: 'sheep', at: 2050, to: 2400, every: 10, side: -1, gap: 340, spread: 300 },
    { what: ['tree', 'bush', 'treeSmall'], at: 2060, to: 2400, every: 16, side: 1, gap: 180, spread: 240 },
    { what: 'arrow', at: 2410, to: 2620, every: 32, side: -1, gap: 60, flip: false },
    { what: ['treeSmall', 'tree'], at: 2410, to: 2700, every: 17, side: 1, gap: 90, spread: 140 },
    // Third row.
    { what: 'arch', at: 2730, to: 3060, every: 30, side: 'median', gap: 0 },
    { what: ['tree', 'treeSmall', 'bush'], at: 2720, to: 3220, every: 20, side: 0, gap: 290, spread: 260 },
  ],
};
