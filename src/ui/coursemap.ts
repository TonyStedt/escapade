import { SCREENS, SCREEN_H, SCREEN_W } from '../core/config';
import type { Result } from '../core/highscores';
import type { Controls } from '../core/input';
import { Backdrop } from '../gfx/backdrop';
import { Bitmap, type Sprite } from '../gfx/bitmap';
import type { Framebuffer } from '../gfx/framebuffer';
import { miniCar } from '../gfx/minicar';
import { C } from '../gfx/palette';
import { SCENERY, type SceneryName } from '../gfx/scenery';
import { findStage, FIRST_STAGE } from '../world/stages';
import { formatLap, pad } from './hud';
import { CONFIRM, type Screen } from './screen';

const LEVELS = 5;
/** Size of a stage's picture. */
const W = 40;
const H = 26;

/** Middle of a stage on the map. Left forks go up, right forks go down, as in the small map while driving. */
function spot(level: number, branch: number): readonly [x: number, y: number] {
  return [28 + (level - 1) * 61, 108 + (branch - (level + 1) / 2) * 34];
}

/** What each stage looks like in a nutshell: its ground, and a landmark. */
const PICTURES: Record<string, readonly [ground: number, landmark: SceneryName]> = {
  '1-1': [C.sand, 'palm'],
  '2-1': [C.leafLight, 'arch'],
  '2-2': [C.cliffLight, 'cliff'],
  '3-1': [C.sand, 'cactus'],
  '3-2': [C.leafLight, 'chalet'],
  '3-3': [C.snowShade, 'firSnow'],
  '4-1': [C.thatchDark, 'deadTree'],
  '4-2': [C.stoneLight, 'temple'],
  '4-3': [C.thatch, 'barn'],
  '4-4': [C.stone, 'houseBlue'],
  '5-1': [C.leaf, 'farmhouse'],
  '5-2': [C.snow, 'spire'],
  '5-3': [C.leaf, 'standingStone'],
  '5-4': [C.pearlDark, 'officeBrown'],
  '5-5': [C.pineLight, 'boathouse'],
};

/** Land in the shape of the route tree, with the sea around it. Painted once. */
let land: Sprite | undefined;
function paintLand(): Sprite {
  const b = new Bitmap(SCREEN_W, SCREEN_H);
  const edge = (x: number, seed: number) => 40 + Math.max(0, x - 8) * 0.235 + Math.sin(x / 13 + seed) * 3 + Math.sin(x / 5 + seed * 2) * 1.5;
  for (let x = 4; x < SCREEN_W; x++) {
    const inset = Math.max(0, 14 - x) * 2.4;
    const [up, down] = [edge(x, 1) - inset, edge(x, 4) - inset].map(Math.round);
    b.rect(x, 108 - up, 1, up + down, C.sand);
    b.rect(x, 108 - up + 4, 1, up + down - 8, C.leafLight);
  }
  return b.finish();
}

/** The whole route tree. A small car drives the way that was just taken. */
export class CourseMap implements Screen {
  done = false;
  private frame = 0;
  private readonly backdrop = new Backdrop(FIRST_STAGE);
  /** Middles of the stages that were driven. */
  private readonly stops: (readonly [number, number])[];
  private readonly ids = new Set<string>();

  constructor(
    private readonly controls: Controls,
    private readonly result: Result,
  ) {
    let branch = 1;
    this.stops = [false, ...result.route].map((right, i) => {
      if (right) branch++;
      this.ids.add(`${i + 1}-${branch}`);
      return spot(i + 1, branch);
    });
  }

  /** Stages traced so far, as a fraction. */
  private get traced(): number {
    return Math.min(this.stops.length - 1, Math.max(0, this.frame - 30) / SCREENS.trace);
  }

  /** Stages the car has reached after the first. */
  get passed(): number {
    return Math.floor(this.traced);
  }

  update(): void {
    this.frame++;
    const waited = this.frame - 30 - (this.stops.length - 1) * SCREENS.trace;
    if (waited > SCREENS.map || (this.frame > 20 && CONFIRM.some((a) => this.controls.pressed(a)))) this.done = true;
  }

  render(fb: Framebuffer): void {
    this.backdrop.apply(fb);
    for (let y = 0; y < SCREEN_H; y++) fb.span(0, SCREEN_W, y, (y + (this.frame >> 4)) % 8 < 4 ? C.seaA : C.seaB);
    fb.sprite((land ??= paintLand()), SCREEN_W / 2, SCREEN_H);
    this.drawRoads(fb);
    this.drawStages(fb);
    this.drawCar(fb);
    fb.textCentered('COURSE MAP', 6, C.yellow, 2);
    this.drawResult(fb);
  }

  private drawRoads(fb: Framebuffer): void {
    for (let level = 1; level < LEVELS; level++) {
      for (let branch = 1; branch <= level; branch++) {
        for (const next of [branch, branch + 1]) road(fb, spot(level, branch), spot(level + 1, next), 1, C.stoneDark, C.white);
      }
    }
    const t = this.traced;
    for (let i = 0; i < t; i++) road(fb, this.stops[i], this.stops[i + 1], Math.min(1, t - i), C.red, C.yellow);
  }

  private drawStages(fb: Framebuffer): void {
    for (const [id, [ground, landmark]] of Object.entries(PICTURES)) {
      const [level, branch] = id.split('-').map(Number);
      const [x, y] = spot(level, branch);
      const [left, top] = [x - W / 2, y - H / 2];
      const reached = this.ids.has(id) && level - 1 <= this.traced;
      const last = reached && level === this.stops.length;
      const frame = !reached ? C.ink : last && this.frame % 24 < 12 ? C.white : C.red;
      fb.rect(left - 2, top - 2, W + 4, H + 4, frame);
      fb.rect(left, top, W, H - 8, C.sky4);
      fb.rect(left, top + H - 8, W, 8, ground);
      const { sprite } = SCENERY[landmark];
      fb.sprite(sprite, x + 6, top + H - 3, Math.min((H - 5) / sprite.h, (W - 14) / sprite.w));
      fb.text(id, left + 1, top + 1, C.white);
      if (level === LEVELS) fb.text('ABCDE'[branch - 1], x + W / 2 + 5, y - 4, last && this.result.goal ? C.yellow : C.white);
    }
  }

  private drawCar(fb: Framebuffer): void {
    const t = this.traced;
    const i = Math.min(this.stops.length - 1, Math.floor(t));
    const [x0, y0] = this.stops[i];
    const [x1, y1] = this.stops[i + 1] ?? [x0, y0];
    const hop = t % 1 !== 0 && this.frame % 8 < 4 ? 1 : 0;
    fb.sprite(miniCar(0), x0 + (x1 - x0) * (t - i), y0 + (y1 - y0) * (t - i) + 14 - hop);
  }

  private drawResult(fb: Framebuffer): void {
    const { score, goal, time, stage } = this.result;
    const name = findStage([...this.ids][stage - 1])?.name ?? '';
    fb.text(goal ? `GOAL ${goal}` : `STAGE ${stage}`, 8, 200, C.yellow);
    fb.text(name, 8, 211, C.white);
    fb.textRight(`SCORE ${pad(score, 8, ' ')}`, SCREEN_W - 8, 200, C.white);
    fb.textRight(`TIME ${formatLap(time)}`, SCREEN_W - 8, 211, C.white);
  }
}

/** A road between two stages, drawn up to a fraction of its length. */
function road(fb: Framebuffer, [x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number], part: number, side: number, middle: number): void {
  for (let x = 0; x <= (x1 - x0) * part; x++) {
    const y = y0 + ((y1 - y0) * x) / (x1 - x0);
    fb.rect(x0 + x, y - 2, 1, 5, side);
    if (x % 6 < 3) fb.rect(x0 + x, y, 1, 1, middle);
  }
}
