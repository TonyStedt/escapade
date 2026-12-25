import { SCREEN_W } from '../core/config';
import type { Gear } from '../entities/player';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';

export interface HudState {
  /** Seconds left. */
  time: number;
  /** Colour of the clock: red as a warning. */
  timeLow: boolean;
  score: number;
  /** Stage time in frames. */
  lap: number;
  speed: number;
  /** 0 to 1. */
  revs: number;
  gear: Gear;
  auto: boolean;
  /** 1 to 5. */
  stage: number;
  /** Forks taken so far: false = left, true = right. */
  route: readonly boolean[];
  /** Marks a run whose score won't be shared. */
  test: boolean;
  /** Before the start and past the finish: only what is along the top. */
  topOnly: boolean;
}

const REV_STEPS = 20;
/** Steps drawn in white, then green; the rest are red. As in the original. */
const REV_WHITE = 10;
const REV_GREEN = 14;
const STAGES = 5;

export function drawHud(fb: Framebuffer, s: HudState): void {
  fb.text('TIME', 8, 8, C.yellow);
  fb.text(pad(s.time, 2, ' '), 44, 8, s.timeLow ? C.red : C.white, 2);

  fb.text('SCORE', 104, 8, C.yellow);
  fb.textRight(pad(s.score, 8, ' '), 216, 8, C.white);
  fb.text('LAP', 236, 8, C.yellow);
  fb.textRight(formatLap(s.lap), SCREEN_W - 8, 18, C.white);
  if (s.test) fb.text('TEST', 104, 18, C.orangeLight);

  if (s.topOnly) return;
  drawRevs(fb, 8, 186, s.revs);
  fb.text(pad(s.speed, 3, ' '), 8, 200, C.white, 2);
  fb.text('KM/H', 60, 207, C.yellow);
  fb.text(s.gear, 60, 196, s.gear === 'high' ? C.green : C.white);
  // An A after the gear marks automatic gears.
  if (s.auto) fb.text('A', 94, 196, C.yellow);

  fb.text(`STAGE ${s.stage}`, 256, 207, C.yellow);
  drawRouteMap(fb, 264, 172, s.route);
}

/** Shown for a while after each checkpoint. */
export function drawExtendPlay(fb: Framebuffer, lastLap: number, frame: number): void {
  if (frame % 16 < 11) fb.textCentered('EXTEND PLAY!', 64, C.yellow, 2);
  fb.textCentered(`STAGE TIME ${formatLap(lastLap)}`, 88, C.white);
}

/** Past the finish line, while the time left is turned into points. */
export function drawGoal(fb: Framebuffer, bonus: number, frame: number): void {
  fb.textCentered('GOAL!', 44, frame % 16 < 11 ? C.yellow : C.white, 3);
  fb.textCentered(`TIME BONUS ${pad(bonus, 8, ' ')}`, 78, C.white);
}

/** After the ending. */
export function drawResult(fb: Framebuffer, total: number, frame: number): void {
  fb.textCentered(`TOTAL TIME ${formatLap(total)}`, 34, C.white);
  if (frame % 60 < 40) fb.textCentered('PRESS ENTER', 47, C.yellow);
}

/** Rev counter: 20 steps, rising in height. */
function drawRevs(fb: Framebuffer, x: number, bottom: number, revs: number): void {
  const lit = Math.round(revs * REV_STEPS);
  for (let i = 0; i < REV_STEPS; i++) {
    const h = 4 + Math.floor(i / 3);
    const on = i < REV_WHITE ? C.white : i < REV_GREEN ? C.green : C.red;
    fb.rect(x + i * 4 + 1, bottom - h + 1, 3, h, C.textShadow);
    fb.rect(x + i * 4, bottom - h, 3, h, i < lit ? on : C.dim);
  }
}

/** The 15 stages as a tree growing to the right, with the driven route lit. */
function drawRouteMap(fb: Framebuffer, x: number, y: number, route: readonly boolean[]): void {
  let current = 0;
  for (let stage = 0; stage < STAGES; stage++) {
    if (stage > 0 && stage <= route.length && route[stage - 1]) current++;
    for (let k = 0; k <= stage; k++) {
      // Left forks go up, right forks go down.
      const px = x + stage * 9;
      const py = y + 14 + k * 7 - Math.floor(stage * 3.5);
      const on = stage <= route.length && k === current;
      const color = !on ? C.dim : stage === route.length ? C.yellow : C.red;
      fb.rect(px + 1, py + 1, 5, 5, C.textShadow);
      fb.rect(px, py, 5, 5, color);
    }
  }
}

export function pad(value: number, width: number, fill: string): string {
  return String(Math.floor(value)).padStart(width, fill);
}

/** Frames as m'ss"cc. */
export function formatLap(frames: number): string {
  const cs = Math.floor((frames * 100) / 60);
  return `${Math.floor(cs / 6000)}'${pad((cs / 100) % 60, 2, '0')}"${pad(cs % 100, 2, '0')}`;
}
