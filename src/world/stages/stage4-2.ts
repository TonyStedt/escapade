import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3120 m. */
const ROAD: readonly RoadSection[] = [
  { length: 220, lanes: 3 },
  { length: 260 },
  // 480
  { length: 240, curve: -4.6 },
  { length: 100 },
  { length: 110, slope: 14 },
  { length: 120, slope: -14 },
  // 1050
  { length: 220, curve: 2.6 },
  { length: 300 },
  // 1570
  { length: 180, curve: 2.2 },
  { length: 60 },
  { length: 180, curve: -4.8 },
  { length: 120, slope: 10 },
  { length: 130, slope: -10 },
  // 2240
  { length: 240 },
  { length: 200, curve: -2.4 },
  { length: 70 },
  { length: 180, curve: 4.8 },
  { length: 190 },
];

/**
 * 4-2 Ancient City. Avenues of columns and gateways over the road, with ruins
 * between them. Everything here is solid stone close to the road.
 */
export const STAGE_4_2: StageDef = {
  id: '4-2',
  name: 'Ancient City',
  horizon: 'temples',
  endScenery: ['cypress', 'columnBroken', 'cypress'],
  colors: {
    sky0: '#1868c8',
    sky1: '#3080d8',
    sky2: '#5098e0',
    sky3: '#78b0e8',
    sky4: '#a0c8e8',
    sky5: '#c8dce0',
    sky6: '#f0ecd0',
    hillFar: '#c0b498',
    hillNear: '#708858',
    groundA: '#d8c898',
    groundB: '#c8b888',
    groundFar: '#d0c090',
    roadA: '#b0a898',
    roadB: '#a49c8c',
    roadFar: '#aaa292',
    dust: '#d8c498',
    dustShade: '#a89468',
  },
  road: ROAD,
  scenery: [
    { what: 'billboardCity', at: 70, side: 1, gap: 200 },
    { what: ['cypress', 'bush'], at: 30, to: 215, every: 15, side: 0, gap: 100, spread: 40 },
    // First avenue.
    { what: 'column', at: 230, to: 490, every: 15, side: 0, gap: 75 },
    { what: ['temple', 'ruin'], at: 250, to: 500, every: 62, side: 0, gap: 430, spread: 40 },
    { what: ['ruin', 'cypress', 'columnBroken', 'cypress'], at: 500, to: 1050, every: 17, side: 0, gap: 175, spread: 200 },
    { what: ['columnBroken', 'deadBush', 'boulder'], at: 740, to: 1050, every: 21, side: 0, gap: 90, spread: 50 },
    { what: ['cypress', 'ruin', 'cypress'], at: 1055, to: 1270, every: 15, side: 0, gap: 180, spread: 160 },
    // Gateways, with temples behind them.
    { what: 'arch', at: 1300, to: 1560, every: 52, side: 'median', gap: 0 },
    { what: 'column', at: 1326, to: 1560, every: 52, side: 0, gap: 75 },
    { what: 'temple', at: 1320, to: 1560, every: 60, side: 0, gap: 440 },
    { what: ['cypress', 'columnBroken', 'ruin'], at: 1580, to: 2230, every: 14, side: 0, gap: 175, spread: 220 },
    // Second avenue.
    { what: ['column', 'column', 'columnBroken'], at: 2240, to: 2480, every: 13, side: 0, gap: 75 },
    { what: ['ruin', 'temple'], at: 2250, to: 2500, every: 50, side: 0, gap: 430, spread: 60 },
    { what: ['cypress', 'ruin', 'columnBroken', 'cypress'], at: 2490, to: 3110, every: 14, side: 0, gap: 175, spread: 180 },
    ...arrows(ROAD, 55),
  ],
};
