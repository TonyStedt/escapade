import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3260 m. */
const ROAD: readonly RoadSection[] = [
  { length: 150, lanes: 3 },
  { length: 170, curve: 3 },
  { length: 60 },
  { length: 170, curve: -3.2 },
  { length: 90, slope: 14 },
  { length: 100, slope: -14 },
  // 740
  { length: 180, curve: 3.4 },
  { length: 80 },
  { length: 160, curve: -2.8 },
  { length: 160, curve: 2.8 },
  { length: 200 },
  // 1520: the tightest pair in the game. Lift off or brake.
  { length: 150, curve: -3.8 },
  { length: 70 },
  { length: 150, curve: 3.6 },
  { length: 100, slope: 18 },
  { length: 150, slope: -16, curve: -2.6 },
  { length: 90, curve: -2.6 },
  { length: 140 },
  // 2370
  { length: 150, curve: 3.4 },
  { length: 60 },
  { length: 160, curve: -3.6 },
  { length: 100, slope: 16 },
  { length: 110, slope: -16 },
  { length: 170, curve: 3 },
  { length: 140 },
];

/**
 * 5-5 Lake Road, to goal E. The hardest finish: one tight bend after another,
 * squeezed between a lake on the left and dense forest on the right.
 */
export const STAGE_5_5: StageDef = {
  id: '5-5',
  name: 'Lake Road',
  sea: { side: -1, from: 470 },
  horizon: 'forest',
  endScenery: ['fir', 'tree', 'firSmall'],
  colors: {
    sky0: '#1050b0',
    sky1: '#2068c0',
    sky2: '#3880d0',
    sky3: '#589ce0',
    sky4: '#80b8e8',
    sky5: '#a8d0f0',
    sky6: '#d0e8f4',
    hillFar: '#7890b8',
    hillNear: '#306850',
    groundA: '#489c48',
    groundB: '#3c8c3c',
    groundFar: '#429442',
    wetSand: '#a09468',
    foam: '#c0e4f0',
    seaA: '#2878b8',
    seaB: '#206cac',
    seaFar: '#2472b2',
    roadA: '#90949c',
    roadB: '#848890',
    roadFar: '#8a8e96',
    dust: '#90885c',
    dustShade: '#686040',
  },
  road: ROAD,
  // The water begins at 470 u, so keep gap + spread under about 190 on the left.
  scenery: [
    { what: 'billboardLake', at: 60, side: 1, gap: 190 },
    { what: ['fir', 'tree', 'firSmall'], at: 30, to: 3250, every: 10, side: 1, gap: 80, spread: 60 },
    { what: ['tree', 'fir'], at: 35, to: 3250, every: 12, side: 1, gap: 220, spread: 260 },
    { what: ['reeds', 'firSmall', 'reeds', 'treeSmall', 'reeds', 'fir'], at: 30, to: 3250, every: 11, side: -1, gap: 90, spread: 90 },
    { what: 'barrier', at: 145, to: 320, every: 6.5, side: -1, gap: 115 },
    { what: 'barrier', at: 735, to: 920, every: 6.5, side: -1, gap: 115 },
    { what: 'boathouse', at: 640, side: -1, gap: 200 },
    { what: 'boathouse', at: 1400, side: -1, gap: 200 },
    { what: 'fishingBoat', at: 200, to: 3200, every: 170, side: -1, gap: 520, spread: 500 },
    { what: 'barrier', at: 1735, to: 1890, every: 6.5, side: -1, gap: 115 },
    { what: 'boathouse', at: 2310, side: -1, gap: 200 },
    { what: 'barrier', at: 2365, to: 2520, every: 6.5, side: -1, gap: 115 },
    ...arrows(ROAD, 42),
  ],
};
