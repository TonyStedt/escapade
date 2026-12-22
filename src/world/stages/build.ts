import type { RoadSection, SceneryRow } from './types';

/** Bends from this curve up get arrows. */
const ARROW_CURVE = 1.7;
/** Metres between them in the tightest bends. */
const CLOSEST = 18;

/** From this curve up a bend can't be held at full speed, so it gets warning boards. */
const TIGHT_CURVE = 4;
/** How far ahead they stand, and the straight road they need before the bend, in metres. */
const WARNING = { ahead: 110, clear: 85 } as const;

/**
 * Arrow boards along the outside of every real bend of a road, closer together
 * the tighter the bend. Bends too tight for full speed are announced by a board
 * on both sides, unless another bend comes right before.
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
  const rows = bends.map(({ from, to, curve }): SceneryRow => ({
    what: 'arrow',
    at: from - 5,
    to: to - 15,
    every: Math.max(CLOSEST, Math.round(60 - Math.abs(curve) * 11)),
    side: curve > 0 ? -1 : 1,
    gap,
    flip: curve < 0,
  }));
  bends.forEach(({ from, curve }, i) => {
    if (Math.abs(curve) < TIGHT_CURVE) return;
    const before = bends[i - 1];
    // A sweeper that tightens is announced too, but only on its outside.
    const tightens = before?.to === from && before.curve * curve > 0;
    if (before && !tightens && from - before.to < WARNING.clear) return;
    const side = !tightens ? 0 : curve > 0 ? -1 : 1;
    rows.push({ what: 'arrow', at: Math.max(from - WARNING.ahead, before && !tightens ? before.to + 10 : 0), side, gap, flip: curve < 0 });
  });
  return rows;
}
