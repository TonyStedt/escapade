import type { RoadSection, SceneryRow } from './types';

/** Bends from this curve up get arrows. */
const ARROW_CURVE = 1.7;

/**
 * Arrow boards along the outside of every real bend of a road, closer together
 * the tighter the bend.
 * @param gap from the rumble strip to the middle of the board, in u
 */
export function arrows(road: readonly RoadSection[], gap: number): SceneryRow[] {
  // Neighbouring sections with the same curve are one bend.
  const bends: { from: number; to: number; curve: number }[] = [];
  let at = 0;
  for (const { length, curve = 0 } of road) {
    const last = bends[bends.length - 1];
    if (last?.to === at && last.curve === curve) last.to += length;
    else if (Math.abs(curve) >= ARROW_CURVE) bends.push({ from: at, to: at + length, curve });
    at += length;
  }
  return bends.map(({ from, to, curve }) => ({
    what: 'arrow',
    at: from - 5,
    to: to - 15,
    every: Math.round(60 - Math.abs(curve) * 11),
    side: curve > 0 ? -1 : 1,
    gap,
    flip: curve < 0,
  }));
}
