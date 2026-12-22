import { arrows } from './build';
import type { RoadSection, StageDef } from './types';

/** Own length 3550 m. */
const ROAD: readonly RoadSection[] = [
  { length: 200, lanes: 3 },
  { length: 300, curve: 1.8 },
  { length: 90, slope: 10 },
  { length: 90, slope: -10 },
  { length: 320, curve: -2 },
  { length: 150 },
  // 1150: rough ground, one hump after the other.
  { length: 80, slope: 12 },
  { length: 90, slope: -12 },
  { length: 80, slope: 12 },
  { length: 90, slope: -12 },
  // 1490
  { length: 240, curve: 4.6 },
  { length: 120 },
  { length: 300, lanes: 4, curve: -1.6 },
  { length: 260, lanes: 4 },
  { length: 160, lanes: 3 },
  // 2570
  { length: 240, curve: -4.8 },
  { length: 90 },
  { length: 240, curve: 4.6 },
  { length: 90, slope: 14 },
  { length: 110, slope: -14 },
  { length: 210 },
];

/**
 * 4-1 Backcountry. The easy fourth stage: dry scrub on rough, bumpy ground. The
 * bends are medium, three of them tight, and the roadside is mostly open.
 */
export const STAGE_4_1: StageDef = {
  id: '4-1',
  name: 'Backcountry',
  sign: 'Back Country',
  horizon: 'scrub',
  endScenery: ['deadTree', 'scrub', 'boulder', 'scrub'],
  colors: {
    sky0: '#2878c8',
    sky1: '#4090d0',
    sky2: '#60a4d8',
    sky3: '#88bce0',
    sky4: '#b0d0e0',
    sky5: '#d8e0d0',
    sky6: '#f0e8c8',
    hillFar: '#b09878',
    hillNear: '#8c8458',
    groundA: '#c8a868',
    groundB: '#b89858',
    groundFar: '#c0a060',
    roadA: '#a09888',
    roadB: '#948c7c',
    roadFar: '#9a9282',
    dust: '#c8a060',
    dustShade: '#987440',
  },
  road: ROAD,
  scenery: [
    { what: 'billboardBack', at: 80, side: -1, gap: 200 },
    { what: ['deadTree', 'scrub', 'scrub'], at: 40, to: 1140, every: 15, side: 0, gap: 100, spread: 380 },
    { what: 'wireFence', at: 20, to: 470, every: 6, side: 1, gap: 130 },
    { what: 'windpump', at: 560, side: 1, gap: 260 },
    { what: 'cow', at: 480, to: 1000, every: 24, side: 0, gap: 330, spread: 340 },
    // The rough stretch, with rocks near the road.
    { what: ['boulder', 'scrub', 'boulder', 'deadBush'], at: 1130, to: 1500, every: 10, side: 0, gap: 95, spread: 220 },
    { what: ['scrub', 'deadTree', 'deadBush'], at: 1500, to: 2560, every: 13, side: 0, gap: 100, spread: 420 },
    { what: 'wireFence', at: 1880, to: 2420, every: 6, side: -1, gap: 130 },
    { what: 'windpump', at: 2300, side: -1, gap: 300 },
    { what: 'windpump', at: 2980, side: 1, gap: 330 },
    { what: ['deadTree', 'boulder', 'scrub', 'deadBush'], at: 2570, to: 3540, every: 11, side: 0, gap: 95, spread: 360 },
    ...arrows(ROAD, 60),
  ],
};
