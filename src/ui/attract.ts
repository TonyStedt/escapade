import { SCREENS } from '../core/config';
import { Rng } from '../core/rng';
import { Autopilot } from '../entities/autopilot';
import { Game } from '../game';
import type { Framebuffer } from '../gfx/framebuffer';
import { LOGO } from '../gfx/logo';
import { C } from '../gfx/palette';
import { findStage } from '../world/stages';
import type { Screen } from './screen';

/** The demos, one after the other: where they start, which way they go, and the seed for the traffic. */
const DEMOS = [
  { stage: '1-1', side: -1, seed: 1986 },
  { stage: '3-2', side: 1, seed: 61 },
  { stage: '2-2', side: 1, seed: 224 },
  { stage: '4-4', side: -1, seed: 320 },
] as const;
/** Demos that begin further on start at this speed, in km/h. */
const ROLLING = 200;

/** The computer drives. The same demo always goes the same way. */
class AutoDrive {
  readonly game: Game;
  private readonly pilot: Autopilot;

  constructor({ stage, side, seed }: (typeof DEMOS)[number], rolling: boolean) {
    this.pilot = new Autopilot(side);
    this.game = new Game(this.pilot, { first: findStage(stage), rng: new Rng(seed) });
    const { player } = this.game.run;
    player.autoGear = true;
    if (rolling) player.speed = ROLLING;
  }

  update(): void {
    this.pilot.plan(this.game.run);
    this.game.update();
  }
}

export class DemoScreen implements Screen {
  private frame = 0;
  private readonly drive: AutoDrive;

  /** @param round counts the demos shown so far */
  constructor(round: number) {
    const demo = DEMOS[round % DEMOS.length];
    this.drive = new AutoDrive(demo, demo.stage !== '1-1');
  }

  get done(): boolean {
    return this.frame >= SCREENS.demo;
  }

  update(): void {
    this.frame++;
    this.drive.update();
  }

  render(fb: Framebuffer): void {
    this.drive.game.render(fb);
    pressEnter(fb, 128, this.frame);
  }
}

/** The name of the game over a drive along the beach. */
export class TitleScreen implements Screen {
  private frame = 0;
  private readonly drive = new AutoDrive(DEMOS[0], true);

  get done(): boolean {
    return this.frame >= SCREENS.title;
  }

  update(): void {
    this.frame++;
    this.drive.update();
  }

  render(fb: Framebuffer): void {
    this.drive.game.render(fb, false);
    // The logo drops in and settles.
    const t = Math.min(1, this.frame / 40);
    const y = 82 - Math.abs(Math.cos(t * Math.PI * 1.5)) * (1 - t) * 90;
    fb.sprite(LOGO, 160, y);
    if (t < 1) return;
    pressEnter(fb, 100, this.frame);
    fb.textCentered('ARROWS DRIVE   SPACE GEAR', 4, C.white);
    fb.textCentered('G AUTO GEARS   P PAUSE   M SOUND', 14, C.white);
  }
}

export function pressEnter(fb: Framebuffer, y: number, frame: number): void {
  if (frame % 60 < 40) fb.textCentered('PRESS ENTER', y, C.yellow);
}
