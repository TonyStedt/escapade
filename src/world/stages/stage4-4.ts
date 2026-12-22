import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3520 m. */
const ROAD: readonly RoadSection[] = [
  { length: 180, lanes: 3 },
  // Into town.
  { length: 160, curve: 2.8 },
  { length: 70 },
  { length: 160, curve: -5.2 },
  { length: 100, slope: 14 },
  { length: 110, slope: -14 },
  { length: 200, curve: 2.4 },
  // 980: the promenade.
  { length: 360 },
  { length: 220, curve: -2 },
  { length: 80 },
  // 1640: the old streets.
  { length: 150, curve: 5.4 },
  { length: 60 },
  { length: 150, curve: -5.4 },
  { length: 110, slope: 18 },
  { length: 160, slope: -16, curve: -2.4 },
  { length: 100, curve: -2.4 },
  // 2370: second promenade.
  { length: 370 },
  { length: 170, curve: 5.2 },
  { length: 60 },
  { length: 170, curve: -3.1 },
  { length: 90, slope: 12 },
  { length: 100, slope: -12 },
  { length: 190 },
];

/**
 * 4-4 Harbor Town. The hardest fourth stage: white houses stand about 30 u from
 * the rumble strip and hide tight bends. The sea is on the right, seen from the
 * two promenades.
 */
export const STAGE_4_4: StageDef = {
  id: '4-4',
  name: 'Harbor Town',
  sea: { side: 1, from: 640 },
  horizon: 'harbor',
  endScenery: ['palm', 'bougainvillea', 'lamp'],
  colors: {
    sky0: '#0058d0',
    sky1: '#1070e0',
    sky2: '#2888f0',
    sky3: '#50a4f8',
    sky4: '#80c0f8',
    sky5: '#b0dcf8',
    sky6: '#e0f4f8',
    hillFar: '#88a890',
    hillNear: '#2888b0',
    hillCap: '#f8f8f8',
    groundA: '#d8d0c0',
    groundB: '#c8c0b0',
    groundFar: '#d0c8b8',
    wetSand: '#a89c88',
    seaA: '#1080d0',
    seaB: '#0870c0',
    seaFar: '#0c78c8',
    roadA: '#98989c',
    roadB: '#8c8c90',
    roadFar: '#929296',
    dust: '#d8d0c0',
    dustShade: '#a8a090',
  },
  road: ROAD,
  // The water begins at 640 u, so keep gap + spread + half the width under about 420 on the right.
  scenery: [
    { what: 'billboardHarbor', at: 60, side: -1, gap: 200 },
    { what: ['palm', 'bougainvillea', 'palmShort'], at: 30, to: 170, every: 14, side: 0, gap: 100, spread: 60 },
    { what: ['houseBlue', 'houseRed', 'houseGreen'], at: 180, to: 980, every: 13, side: -1, gap: 150, spread: 20 },
    { what: ['houseGreen', 'houseBlue', 'houseRed'], at: 185, to: 960, every: 13, side: 1, gap: 150, spread: 20 },
    { what: 'bellTower', at: 700, side: -1, gap: 330 },
    // First promenade: open to the sea.
    { what: ['lamp', 'palm'], at: 985, to: 1600, every: 17, side: 1, gap: 70 },
    { what: ['houseRed', 'houseBlue', 'houseGreen'], at: 990, to: 1620, every: 14, side: -1, gap: 165, spread: 40 },
    { what: 'fishingBoat', at: 1010, to: 1600, every: 55, side: 1, gap: 620, spread: 420 },
    { what: ['bougainvillea', 'umbrellaBlue', 'bougainvillea', 'umbrellaRed'], at: 992, to: 1590, every: 22, side: 1, gap: 150, spread: 90 },
    // The old streets.
    { what: ['houseBlue', 'houseGreen', 'houseRed'], at: 1615, to: 2360, every: 13, side: 0, gap: 145, spread: 12 },
    { what: 'bellTower', at: 2060, side: 1, gap: 320 },
    // Second promenade.
    { what: ['palm', 'lamp'], at: 2375, to: 2730, every: 15, side: 1, gap: 70 },
    { what: 'fishingBoat', at: 2380, to: 2750, every: 45, side: 1, gap: 620, spread: 420 },
    { what: ['houseGreen', 'houseRed', 'houseBlue'], at: 2375, to: 2740, every: 14, side: -1, gap: 165, spread: 40 },
    { what: ['houseRed', 'houseBlue', 'houseGreen'], at: 2750, to: 3350, every: 13, side: 0, gap: 150, spread: 15 },
    { what: 'bellTower', at: 3220, side: -1, gap: 330 },
    { what: ['palm', 'bougainvillea'], at: 3360, to: 3510, every: 14, side: 0, gap: 90, spread: 60 },
    ...arrows(ROAD, 40),
  ],
};
