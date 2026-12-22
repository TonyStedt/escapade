import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3530 m. */
const ROAD: readonly RoadSection[] = [
  { length: 160, lanes: 3 },
  { length: 160, lanes: 6 },
  { length: 300, lanes: 7 },
  // 620
  { length: 420, lanes: 7, curve: 1.8 },
  { length: 200, lanes: 8 },
  // 1240: two times four lanes.
  { length: 160, lanes: 8, median: 200 },
  { length: 440, lanes: 8, median: 200, curve: -2 },
  { length: 160, lanes: 8, median: 200 },
  { length: 140, lanes: 8 },
  // 2140: a flyover.
  { length: 120, lanes: 6, slope: 8 },
  { length: 130, lanes: 6, slope: -8 },
  { length: 360, lanes: 6, curve: 2.5 },
  { length: 160, lanes: 6 },
  // 2910
  { length: 320, lanes: 6, curve: -2.7 },
  { length: 180, lanes: 6 },
  { length: 120, lanes: 4 },
];

/**
 * 5-4 Expressway, to goal D. Up to eight lanes past the edge of a city. There is
 * room to pass everyone, but guard rails stand close on both sides, and the
 * extra lanes disappear before the last bends.
 */
export const STAGE_5_4: StageDef = {
  id: '5-4',
  name: 'Expressway',
  sign: 'Express Way',
  horizon: 'skyline',
  endScenery: ['highLamp', 'officePale', 'officeBlue'],
  colors: {
    sky0: '#3050a0',
    sky1: '#4868b0',
    sky2: '#6884c0',
    sky3: '#90a0cc',
    sky4: '#b8bcd0',
    sky5: '#e0d4c8',
    sky6: '#f8e4b8',
    cloud: '#fff4e8',
    cloudShade: '#c8c4d8',
    hillFar: '#8c94b8',
    hillNear: '#606c94',
    groundA: '#98a088',
    groundB: '#8c947c',
    groundFar: '#929a82',
    roadA: '#888890',
    roadB: '#7c7c84',
    roadFar: '#82828a',
    dust: '#b0ac98',
    dustShade: '#848070',
  },
  road: ROAD,
  scenery: [
    { what: 'billboardExpress', at: 60, side: 1, gap: 210 },
    { what: ['tree', 'bush'], at: 30, to: 250, every: 16, side: 0, gap: 120, spread: 200 },
    { what: 'highLamp', at: 200, to: 3500, every: 42, side: 0, gap: 45 },
    { what: 'rail', at: 300, to: 3480, every: 13, side: 0, gap: 135 },
    { what: ['officeBlue', 'officePale', 'officeBrown'], at: 270, to: 3500, every: 40, side: 0, gap: 460, spread: 160 },
    { what: ['treeSmall', 'bush'], at: 290, to: 3500, every: 33, side: 0, gap: 270, spread: 40 },
    { what: 'highwaySign', at: 420, side: 'median', gap: 0 },
    { what: 'highwaySign', at: 760, side: 'median', gap: 0 },
    { what: 'bush', at: 1310, to: 1960, every: 18, side: 'median', gap: 0 },
    { what: 'highwaySign', at: 2560, side: 'median', gap: 0 },
    { what: 'highwaySign', at: 2860, side: 'median', gap: 0 },
    ...arrows(ROAD, 45),
  ],
};
