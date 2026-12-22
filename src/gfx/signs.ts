import { nextStage } from '../world/stages';
import { Bitmap } from './bitmap';
import { C } from './palette';
import type { SceneryDef } from './scenery';

const cache = new Map<string, SceneryDef>();

/** The sign over the road before a fork, naming the stages to the left and right. */
export function forkSign(stage: string): SceneryDef {
  let def = cache.get(stage);
  if (!def) {
    const names = ([-1, 1] as const).map((side) => {
      const next = nextStage(stage, side);
      return next?.sign ?? next?.name ?? '';
    });
    def = paintForkSign(names[0], names[1]);
    cache.set(stage, def);
  }
  return def;
}

function paintForkSign(left: string, right: string): SceneryDef {
  const w = 276;
  const h = 126;
  const b = new Bitmap(w, h);
  for (const x of [2, w - 10]) {
    b.rect(x, 8, 8, h - 8, C.stoneDark);
    b.rect(x + 2, 8, 2, h - 8, C.stoneLight);
  }
  b.rect(2, 20, w - 4, 6, C.stoneDark);
  b.rect(2, 52, w - 4, 6, C.stoneDark);
  for (const [text, x, color, dir] of [[left, 5, C.paintBlue, -1], [right, w / 2 + 2, C.pine, 1]] as const) {
    const width = w / 2 - 7;
    b.rect(x, 0, width, 64, C.white);
    b.rect(x + 2, 2, width - 4, 60, color);
    text
      .toUpperCase()
      .split(' ')
      .forEach((word, i) => b.text(word, Math.round(x + (width - word.length * 16) / 2), 5 + i * 19, C.white, 2));
    // Arrow.
    const mid = x + width / 2;
    b.rect(Math.round(mid - 26), 50, 52, 5, C.paintYellow);
    b.poly([[mid + dir * 40, 52.5], [mid + dir * 22, 44], [mid + dir * 22, 61]], C.paintYellow);
  }
  return { sprite: b.finish(), size: 3.1, hit: 14, legs: 412 };
}
