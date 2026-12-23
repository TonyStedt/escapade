import { FPS, SCREEN_W, SCREENS } from '../core/config';
import { NAME_LENGTH, type Result } from '../core/highscores';
import type { MenuControls } from '../core/input';
import { Backdrop } from '../gfx/backdrop';
import { CAR_Y, drawShadow } from '../gfx/effects';
import { carFrame } from '../gfx/car';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';
import { drawSky } from '../gfx/sky';
import { FIRST_STAGE } from '../world/stages';
import { formatLap, pad } from './hud';
import { MenuInput } from './menuinput';
import type { Screen } from './screen';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-! ';
/** Between letters on the signs over the road, in pixels. */
const GAP = 26;
const HORIZON = 118;

/** Three initials for the table: steer to a letter, accelerate to take it, brake to go back. */
export class Initials implements Screen {
  done = false;
  /** Letters taken so far. */
  name = '';
  /** Counts letters taken, for the sound. */
  picked = 0;
  private frame = 0;
  /** Where the marker is, as an index into LETTERS that may run past its ends. */
  at: number;
  /** What the row of letters shows, gliding after `at`. In letters. */
  private scroll: number;
  private readonly menu: MenuInput;
  private readonly backdrop = new Backdrop(FIRST_STAGE);

  /**
   * @param place from 0
   * @param last  initials used before, to begin with
   */
  constructor(
    controls: MenuControls,
    private readonly result: Result,
    private readonly place: number,
    private readonly last: string,
  ) {
    this.menu = new MenuInput(controls, 6);
    this.at = this.scroll = this.suggested;
  }

  /** Letter under the marker. */
  get letter(): string {
    return LETTERS[wrap(this.at)];
  }

  private get suggested(): number {
    return Math.max(0, LETTERS.indexOf(this.last[this.name.length] ?? 'A'));
  }

  update(): void {
    this.frame++;
    const { menu } = this;
    menu.update();
    this.at += menu.step;
    this.scroll += (this.at - this.scroll) * 0.25;
    if (menu.back && this.name) this.name = this.name.slice(0, -1);
    else if (menu.confirm) this.take();
    // Out of time: whatever is there counts.
    if (this.frame >= SCREENS.initials) {
      this.name = (this.name + this.letter).slice(0, NAME_LENGTH);
      this.done = true;
    }
  }

  private take(): void {
    this.name += this.letter;
    this.picked++;
    if (this.name.length === NAME_LENGTH) {
      this.done = true;
      return;
    }
    // Go on from the letter used last time, or stay where we are.
    if (this.last) this.at = this.scroll = this.suggested;
  }

  render(fb: Framebuffer): void {
    this.backdrop.apply(fb);
    drawSky(fb, HORIZON, 0, FIRST_STAGE.horizon, 0);
    this.drawRoad(fb);
    fb.textCentered('ENTER YOUR INITIALS', 8, C.yellow, 2);
    const left = Math.ceil((SCREENS.initials - this.frame) / FPS);
    fb.textRight(pad(left, 2, ' '), SCREEN_W - 8, 28, left <= 5 ? C.red : C.white, 2);
    fb.text(`PLACE ${this.place + 1}`, 8, 30, C.white);
    fb.text(`SCORE ${pad(this.result.score, 8, ' ')}`, 88, 30, C.white);
    if (this.result.goal) fb.text(`TIME ${formatLap(this.result.time)}`, 88, 40, C.white);

    // The three places.
    for (let i = 0; i < NAME_LENGTH; i++) {
      const x = SCREEN_W / 2 + (i - 1) * 44 - 16;
      const current = i === this.name.length;
      fb.rect(x - 3, 52, 38, 38, C.ink);
      fb.rect(x - 1, 54, 34, 34, current ? C.paintBlue : C.textShadow);
      const letter = this.name[i] ?? (current && this.frame % 30 < 20 ? this.letter : '');
      fb.text(letter, x + 1, 57, current ? C.white : C.yellow, 4);
    }

    this.drawLetters(fb);
    fb.textCentered('ACCELERATE TO TAKE   BRAKE TO GO BACK', 213, C.white);
  }

  /** The alphabet on a sign across the road; the one over the car is chosen. */
  private drawLetters(fb: Framebuffer): void {
    fb.rect(0, 98, SCREEN_W, 26, C.ink);
    fb.rect(0, 100, SCREEN_W, 22, C.pine);
    fb.rect(SCREEN_W / 2 - 13, 98, 26, 26, C.yellow);
    fb.rect(SCREEN_W / 2 - 11, 100, 22, 22, C.paintRed);
    const middle = Math.round(this.scroll);
    for (let i = middle - 7; i <= middle + 7; i++) {
      const x = SCREEN_W / 2 + (i - this.scroll) * GAP;
      const letter = LETTERS[wrap(i)];
      fb.text(letter === ' ' ? '[]' : letter, letter === ' ' ? x - 8 : x - 7, letter === ' ' ? 107 : 104, C.white, letter === ' ' ? 1 : 2);
    }
  }

  private drawRoad(fb: Framebuffer): void {
    for (let y = HORIZON; y < 224; y++) {
      const depth = 1 / (y - HORIZON + 4);
      const band = Math.floor(depth * 900 + this.frame * 0.24) % 2 === 0;
      const half = (y - HORIZON + 3) * 1.5;
      fb.span(0, SCREEN_W, y, band ? C.groundA : C.groundB);
      fb.span(160 - half * 1.1, 160 + half * 1.1, y, band ? C.rumbleA : C.rumbleB);
      fb.span(160 - half, 160 + half, y, band ? C.roadA : C.roadB);
      if (band) for (const s of [-1, 1]) fb.span(160 + s * half * 0.33 - half * 0.015, 160 + s * half * 0.33 + half * 0.015 + 1, y, C.roadLine);
    }
    drawShadow(fb, 160);
    const lean = Math.max(-2, Math.min(2, Math.round((this.at - this.scroll) * 3)));
    fb.sprite(carFrame(lean, 0, (this.frame >> 3) & 1), 160, CAR_Y - (this.frame % 8 < 2 ? 1 : 0));
  }
}

const wrap = (i: number) => ((i % LETTERS.length) + LETTERS.length) % LETTERS.length;
