import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3390 m. */
const ROAD: readonly RoadSection[] = [
  { length: 220, lanes: 3 },
  { length: 420, curve: 1.9 },
  { length: 120 },
  { length: 130, slope: 10 },
  { length: 140, slope: -10 },
  // 1030
  { length: 240, curve: -2.2 },
  { length: 200, curve: -4.6 },
  { length: 140 },
  // 1610: past the farm.
  { length: 300, lanes: 4 },
  { length: 260, lanes: 4, curve: 2.4 },
  { length: 160, lanes: 3 },
  { length: 120, slope: 12 },
  { length: 130, slope: -12 },
  // 2580
  { length: 120, curve: -2.6 },
  { length: 200, curve: -4.8 },
  { length: 90 },
  { length: 220, curve: 4.6 },
  { length: 180 },
];

/**
 * 4-3 Golden Fields. Long, fast bends that tighten towards the end, between
 * walls of tall grain. The grain is soft, but it hides how the road goes on.
 */
export const STAGE_4_3: StageDef = {
  id: '4-3',
  name: 'Golden Fields',
  horizon: 'plain',
  endScenery: ['bale', 'tree', 'bush'],
  colors: {
    sky0: '#1870d8',
    sky1: '#3088e8',
    sky2: '#50a0f0',
    sky3: '#78b8f8',
    sky4: '#a0d0f8',
    sky5: '#c8e4f8',
    sky6: '#f0f4e0',
    hillFar: '#88a868',
    hillNear: '#b09848',
    groundA: '#e8c050',
    groundB: '#d8b044',
    groundFar: '#e0b84a',
    roadA: '#98948c',
    roadB: '#8c8880',
    roadFar: '#928e86',
    dust: '#e0c070',
    dustShade: '#a88840',
  },
  road: ROAD,
  scenery: [
    { what: 'billboardFields', at: 60, side: 1, gap: 200 },
    { what: ['tree', 'bush', 'bale'], at: 30, to: 120, every: 14, side: 0, gap: 110, spread: 120 },
    // Grain on both sides. Its near edge is about 30 u from the rumble strip.
    { what: 'grain', at: 130, to: 1580, every: 7, side: 0, gap: 145 },
    { what: 'grain', at: 133, to: 1580, every: 14, side: 0, gap: 360, spread: 40 },
    { what: ['scarecrow', 'tree', 'treeSmall'], at: 260, to: 1560, every: 85, side: 0, gap: 300, spread: 160 },
    // The farm.
    { what: 'barn', at: 1690, side: 1, gap: 330 },
    { what: 'barn', at: 1850, side: -1, gap: 340 },
    { what: ['bale', 'bale', 'treeSmall'], at: 1600, to: 1990, every: 15, side: 0, gap: 110, spread: 330 },
    { what: 'fence', at: 1600, to: 1980, every: 6, side: -1, gap: 105 },
    { what: 'cow', at: 1610, to: 1980, every: 14, side: -1, gap: 260, spread: 300 },
    { what: 'grain', at: 2000, to: 3200, every: 7, side: 0, gap: 145 },
    { what: 'grain', at: 2003, to: 3200, every: 14, side: 0, gap: 360, spread: 40 },
    { what: ['scarecrow', 'treeSmall', 'tree'], at: 2050, to: 3190, every: 80, side: 0, gap: 300, spread: 160 },
    { what: ['bale', 'tree', 'bush'], at: 3215, to: 3380, every: 13, side: 0, gap: 110, spread: 240 },
    ...arrows(ROAD, 45),
  ],
};
