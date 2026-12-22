import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3520 m. */
const ROAD: readonly RoadSection[] = [
  { length: 260, lanes: 3 },
  { length: 260, curve: 2.2 },
  { length: 200, curve: 4.8 },
  { length: 300 },
  // 1020: dual carriageway.
  { length: 160, lanes: 6 },
  { length: 180, lanes: 6, median: 300 },
  { length: 380, lanes: 6, median: 300, curve: -1.5 },
  { length: 160, lanes: 6, median: 300 },
  { length: 130, lanes: 6 },
  { length: 180, lanes: 3 },
  // 2210
  { length: 160, curve: 2.7 },
  { length: 200, curve: 5 },
  { length: 160 },
  { length: 140, curve: -2.9 },
  { length: 200, curve: -5 },
  { length: 130, slope: 6 },
  { length: 130, slope: -6 },
  { length: 190 },
];

/**
 * 5-2 Salt Flats, to goal B. Flat, bleached and empty. There is little to hit
 * and little to judge the speed by, and the last two bends tighten a lot.
 */
export const STAGE_5_2: StageDef = {
  id: '5-2',
  name: 'Salt Flats',
  horizon: 'ranges',
  endScenery: ['saltMound', 'cactusSmall', 'saltMound'],
  colors: {
    sky0: '#1080c8',
    sky1: '#3098d0',
    sky2: '#60b0d8',
    sky3: '#90c8e0',
    sky4: '#b8dce8',
    sky5: '#dcecec',
    sky6: '#f8f8f0',
    cloud: '#ffffff',
    cloudShade: '#d8e8f0',
    hillFar: '#c0b0b8',
    hillNear: '#d8ccc8',
    groundA: '#f4f0e8',
    groundB: '#e8e2d8',
    groundFar: '#eee9e0',
    roadA: '#a8a4a4',
    roadB: '#9c9898',
    roadFar: '#a29e9e',
    dust: '#f8f4ec',
    dustShade: '#ccc4bc',
  },
  road: ROAD,
  scenery: [
    { what: 'billboardSalt', at: 80, side: 1, gap: 200 },
    { what: ['saltMound', 'deadBush', 'saltMound'], at: 40, to: 3500, every: 34, side: 0, gap: 110, spread: 520 },
    { what: ['skull', 'cactusSmall', 'saltMound'], at: 150, to: 3480, every: 95, side: 0, gap: 90, spread: 200 },
    { what: 'spire', at: 430, side: 1, gap: 480 },
    { what: 'spire', at: 860, side: -1, gap: 380 },
    // Between the carriageways.
    { what: ['saltMound', 'cactusSmall', 'saltMound', 'cactus'], at: 1230, to: 1870, every: 32, side: 'median', gap: 0 },
    { what: 'spire', at: 1540, side: -1, gap: 300 },
    { what: 'windpump', at: 1950, side: 1, gap: 300 },
    { what: 'spire', at: 2380, side: 1, gap: 420 },
    { what: 'spire', at: 2700, side: -1, gap: 300 },
    { what: 'spire', at: 2960, side: -1, gap: 480 },
    { what: 'spire', at: 3340, side: 1, gap: 260 },
    ...arrows(ROAD, 65),
  ],
};
