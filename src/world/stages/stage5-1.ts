import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3500 m. */
const ROAD: readonly RoadSection[] = [
  { length: 220, lanes: 3 },
  { length: 340, curve: 1.7 },
  { length: 120, slope: 9 },
  { length: 130, slope: -9 },
  // 810
  { length: 340, curve: -1.9 },
  { length: 180 },
  { length: 100, slope: 11 },
  { length: 100, slope: -11 },
  // 1530
  { length: 100, curve: 2.2 },
  { length: 200, curve: 4.6 },
  { length: 160 },
  { length: 280, curve: -2.2 },
  // 2270
  { length: 200, lanes: 4 },
  { length: 260, lanes: 4, curve: 1.5 },
  { length: 160, lanes: 3 },
  // 2890
  { length: 240, curve: -4.8 },
  { length: 100, slope: 8 },
  { length: 110, slope: -8 },
  { length: 160 },
];

/**
 * 5-1 Wine Country, to goal A. The easiest finish: wide bends over low hills in
 * mellow evening light, with soft vines along most of the road.
 */
export const STAGE_5_1: StageDef = {
  id: '5-1',
  name: 'Wine Country',
  horizon: 'vineyards',
  endScenery: ['cypress', 'barrels', 'bush'],
  colors: {
    sky0: '#4858a8',
    sky1: '#6c68b0',
    sky2: '#9878b0',
    sky3: '#c888a0',
    sky4: '#e89c88',
    sky5: '#f8b878',
    sky6: '#fcd888',
    cloud: '#ffe0c8',
    cloudShade: '#e0a0a0',
    hillFar: '#98709c',
    hillNear: '#685878',
    groundA: '#b0a048',
    groundB: '#a0903c',
    groundFar: '#a89842',
    roadA: '#988c8c',
    roadB: '#8c8080',
    roadFar: '#928686',
    dust: '#c8a060',
    dustShade: '#987040',
  },
  road: ROAD,
  scenery: [
    { what: 'billboardWine', at: 70, side: -1, gap: 200 },
    { what: ['cypress', 'bush'], at: 25, to: 180, every: 14, side: 0, gap: 100, spread: 50 },
    { what: 'vines', at: 190, to: 1140, every: 8, side: 0, gap: 150 },
    { what: 'vines', at: 194, to: 1140, every: 16, side: 0, gap: 380, spread: 30 },
    { what: ['cypress', 'tree'], at: 230, to: 1130, every: 48, side: 0, gap: 290, spread: 60 },
    // A farm on each side.
    { what: 'farmhouse', at: 1210, side: -1, gap: 310 },
    { what: 'farmhouse', at: 1420, side: 1, gap: 320 },
    { what: ['barrels', 'cypress', 'bush', 'cypress'], at: 1150, to: 1520, every: 15, side: 0, gap: 100, spread: 60 },
    { what: 'vines', at: 1530, to: 2260, every: 8, side: 0, gap: 150 },
    { what: 'vines', at: 1534, to: 2260, every: 16, side: 0, gap: 380, spread: 30 },
    { what: 'cypress', at: 2275, to: 2720, every: 17, side: 0, gap: 90 },
    { what: ['farmhouse', 'tree', 'tree'], at: 2330, to: 2720, every: 55, side: 0, gap: 380, spread: 120 },
    { what: 'vines', at: 2740, to: 3480, every: 8, side: 0, gap: 150 },
    { what: ['cypress', 'tree'], at: 2750, to: 3480, every: 40, side: 0, gap: 290, spread: 60 },
    ...arrows(ROAD, 50),
  ],
};
