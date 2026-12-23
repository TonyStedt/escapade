import { SCREENS, SCREEN_W } from '../core/config';
import type { Entry } from '../core/highscores';
import type { Controls } from '../core/input';
import { Backdrop } from '../gfx/backdrop';
import type { Framebuffer } from '../gfx/framebuffer';
import { miniCar } from '../gfx/minicar';
import { C } from '../gfx/palette';
import { FIRST_STAGE } from '../world/stages';
import { formatLap, pad } from './hud';
import { CONFIRM, type Screen } from './screen';

const TOP = 36;
const ROW = 9;
/** Columns, as characters from the left edge of a row. */
const HEAD = '      SCORE  NAME  ROUTE    TIME';
const LEFT = 28;
/** Each car starts this many frames after the one above, and drives this fast. */
const LAG = 5;
const SPEED = 5;

/** The best 20 runs. A small car drives across each row and leaves the text behind. */
export class ScoreTable implements Screen {
  done = false;
  private frame = 0;
  private readonly backdrop = new Backdrop(FIRST_STAGE);
  private readonly rows: readonly string[];

  /**
   * @param mine     place of the run just driven, or -1
   * @param controls lets the player leave early; without it only time does
   */
  constructor(
    entries: readonly Entry[],
    private readonly mine = -1,
    private readonly controls: Controls | null = null,
  ) {
    this.rows = entries.map(line);
  }

  update(): void {
    this.frame++;
    const leave = this.frame > 20 && this.controls && CONFIRM.some((action) => this.controls?.pressed(action));
    if (leave || this.frame >= SCREENS.scores) this.done = true;
  }

  render(fb: Framebuffer): void {
    this.backdrop.apply(fb);
    // Night over the beach.
    fb.rect(0, 0, SCREEN_W, 224, C.textShadow);
    fb.textCentered('BEST DRIVERS', 5, C.yellow, 2);
    fb.text(HEAD, LEFT, 25, C.orangeLight);
    this.rows.forEach((text, i) => {
      const y = TOP + i * ROW;
      const x = (this.frame - i * LAG) * SPEED - 24;
      if (i % 2 === 0) fb.rect(0, y - 1, Math.min(SCREEN_W, x), ROW, C.blueDark);
      const shown = Math.max(0, Math.min(text.length, Math.floor((x - LEFT) / 8)));
      const color = i === this.mine ? (this.frame % 20 < 12 ? C.yellow : C.red) : i < 3 ? C.white : C.pearlBase;
      fb.text(text.slice(0, shown), LEFT, y, color);
      if (x < SCREEN_W + 24) fb.sprite(miniCar(i), x + 6, y + 9);
    });
  }
}

/** One row as text: place, score, initials, forks with the goal, and the time of a finished run. */
function line({ score, name, route, goal, time, stage }: Entry, i: number): string {
  const forks = route.map((right) => (right ? 'R' : 'L')).join('') + (goal ? `-${goal}` : '');
  return `${pad(i + 1, 2, ' ')} ${pad(score, 8, ' ')}   ${name.padEnd(3)}  ${forks.padEnd(6)} ${goal ? formatLap(time) : `STAGE ${stage}`}`;
}
