import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3520 m. */
const ROAD: readonly RoadSection[] = [
  { length: 160, lanes: 3 },
  { length: 100, slope: 18 },
  { length: 110, slope: -18 },
  { length: 180, curve: 2.4 },
  { length: 90, slope: 20 },
  { length: 100, slope: -20 },
  // 740: over the top into a left.
  { length: 100, slope: 20 },
  { length: 160, slope: -18, curve: -2.4 },
  { length: 100, curve: -2.4 },
  { length: 90 },
  // 1190: two in a row.
  { length: 90, slope: 22 },
  { length: 100, slope: -22 },
  { length: 90, slope: 22 },
  { length: 100, slope: -22 },
  { length: 200, curve: 2.8 },
  { length: 100, slope: 18 },
  { length: 110, slope: -18 },
  // 1980
  { length: 200, curve: -2.8 },
  { length: 90, slope: 20 },
  { length: 160, slope: -16, curve: 2.5 },
  { length: 120, curve: 2.5 },
  // 2550: two more.
  { length: 90, slope: 18 },
  { length: 100, slope: -18 },
  { length: 90, slope: 18 },
  { length: 100, slope: -18 },
  { length: 240, curve: -2.3 },
  { length: 110, slope: 14 },
  { length: 120, slope: -14 },
  { length: 120 },
];

/**
 * 5-3 Lonely Hills, to goal C. A roller coaster over bare green hills: hardly
 * ever level, with traffic and bends hidden behind the crests.
 */
export const STAGE_5_3: StageDef = {
  id: '5-3',
  name: 'Lonely Hills',
  horizon: 'downs',
  endScenery: ['heather', 'standingStone', 'bush'],
  colors: {
    sky0: '#4878b0',
    sky1: '#6090c0',
    sky2: '#78a4cc',
    sky3: '#94b8d8',
    sky4: '#b0cce0',
    sky5: '#ccdce8',
    sky6: '#e4ecf0',
    cloud: '#f4f8fc',
    cloudShade: '#a8bccc',
    hillFar: '#80a488',
    hillNear: '#5c8c58',
    groundA: '#88a848',
    groundB: '#7c9c40',
    groundFar: '#82a244',
    roadA: '#8c9094',
    roadB: '#808488',
    roadFar: '#868a8e',
    dust: '#98a060',
    dustShade: '#707840',
  },
  road: ROAD,
  scenery: [
    { what: 'billboardHills', at: 60, side: 1, gap: 200 },
    { what: ['heather', 'sheep', 'heather'], at: 30, to: 3500, every: 21, side: 0, gap: 90, spread: 480 },
    { what: ['standingStone', 'heather', 'bush'], at: 170, to: 740, every: 26, side: 0, gap: 100, spread: 260 },
    { what: 'wall', at: 380, to: 560, every: 6, side: 1, gap: 180 },
    { what: 'wall', at: 1100, to: 1560, every: 6, side: -1, gap: 150 },
    { what: ['treeSmall', 'standingStone'], at: 800, to: 1560, every: 90, side: 0, gap: 170, spread: 260 },
    // A stone circle, cut in two by the road.
    { what: 'standingStone', at: 1790, to: 1970, every: 14, side: 0, gap: 85 },
    { what: ['standingStone', 'bush'], at: 2000, to: 2550, every: 34, side: 0, gap: 120, spread: 240 },
    { what: 'wall', at: 2550, to: 2930, every: 6, side: 0, gap: 160 },
    { what: ['treeSmall', 'heather', 'standingStone'], at: 2950, to: 3500, every: 30, side: 0, gap: 120, spread: 260 },
    ...arrows(ROAD, 50),
  ],
};
