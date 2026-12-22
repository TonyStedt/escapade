import type { StageDef } from './types';

/**
 * 3-2 High Pastures. Rolling meadows: medium bends linked by rises, with fences
 * and firs fairly close and timber houses set back.
 */
export const STAGE_3_2: StageDef = {
  id: '3-2',
  name: 'High Pastures',
  horizon: 'peaks',
  endScenery: ['fir', 'firSmall', 'flowers'],
  colors: {
    sky0: '#1050c0',
    sky1: '#2068d0',
    sky2: '#3880e0',
    sky3: '#5898e8',
    sky4: '#80b4f0',
    sky5: '#a8d0f8',
    sky6: '#d0e8f8',
    hillFar: '#7088b0',
    hillNear: '#388058',
    groundA: '#58b858',
    groundB: '#4ca84c',
    groundFar: '#52b052',
    roadA: '#9498a0',
    roadB: '#888c94',
    roadFar: '#8e929a',
    dust: '#90a860',
    dustShade: '#688040',
  },
  road: [
    { length: 200, lanes: 3 },
    { length: 130, slope: 12 },
    { length: 200, slope: -10, curve: 2 },
    { length: 80, curve: 2 },
    { length: 120 },
    { length: 260, curve: -4.4 },
    { length: 100, slope: 14 },
    { length: 120, slope: -14 },
    { length: 100, slope: 14 },
    { length: 120, slope: -14 },
    // Through the village.
    { length: 200, lanes: 4 },
    { length: 260, lanes: 4, curve: 1.4 },
    { length: 160, lanes: 3 },
    { length: 200, curve: -4.6 },
    { length: 80 },
    { length: 200, curve: 4.4, slope: 10 },
    { length: 140, slope: -12 },
    { length: 220, curve: -2 },
    { length: 180 },
  ],
  scenery: [
    { what: 'billboardPastures', at: 80, side: -1, gap: 200 },
    { what: 'fence', at: 20, to: 330, every: 6, side: 0, gap: 130 },
    { what: ['cow', 'flowers', 'cow'], at: 30, to: 600, every: 12, side: 0, gap: 260, spread: 420 },
    { what: ['fir', 'firSmall'], at: 340, to: 1100, every: 13, side: 0, gap: 100, spread: 200 },
    { what: ['flowers', 'firSmall', 'flowers'], at: 340, to: 1500, every: 12, side: 0, gap: 70, spread: 420 },
    { what: 'arrow', at: 350, to: 600, every: 32, side: -1, gap: 55, flip: false },
    { what: 'arrow', at: 622, side: 0, gap: 55, flip: true },
    { what: 'arrow', at: 735, to: 985, every: 18, side: 1, gap: 55, flip: true },
    // The village.
    { what: 'chalet', at: 1130, to: 1960, every: 62, side: 0, gap: 270, spread: 90 },
    { what: 'fence', at: 1440, to: 1890, every: 6, side: 1, gap: 105 },
    { what: ['flowers', 'firSmall'], at: 1440, to: 1960, every: 14, side: -1, gap: 70, spread: 60 },
    // Fir forest, down to the fork.
    { what: ['fir', 'fir', 'firSmall'], at: 2010, to: 3060, every: 11, side: 0, gap: 90, spread: 150 },
    { what: ['fir', 'firSmall'], at: 2010, to: 3060, every: 14, side: 0, gap: 290, spread: 260 },
    { what: 'arrow', at: 1942, side: 0, gap: 50, flip: true },
    { what: 'arrow', at: 2055, to: 2250, every: 18, side: 1, gap: 50, flip: true },
    { what: 'arrow', at: 2335, to: 2530, every: 18, side: -1, gap: 50, flip: false },
    { what: 'arrow', at: 2675, to: 2890, every: 32, side: 1, gap: 50, flip: true },
  ],
};
