import { SCREENS } from './core/config';
import type { HighScores, Result } from './core/highscores';
import type { MenuControls } from './core/input';
import { Rng } from './core/rng';
import { type Aids, Game, type RunOptions } from './game';
import type { Framebuffer } from './gfx/framebuffer';
import { DemoScreen, TitleScreen } from './ui/attract';
import { CourseMap } from './ui/coursemap';
import { Initials } from './ui/initials';
import { MusicSelect } from './ui/musicselect';
import { ScoreTable } from './ui/scoretable';
import type { Screen } from './ui/screen';
import { FIRST_STAGE, stageFrom } from './world/stages';

/**
 * The order of the screens. While nobody plays: demo, high scores, title, and
 * again. A game: music select, start and drive, course map, initials if the
 * score is good enough, high scores.
 */
export class Flow {
  screen: Screen = new TitleScreen();
  /** Shown while nobody plays: Enter begins a game. */
  attract = true;
  /** Song chosen on the radio, as an index into DRIVING_SONGS. */
  track = 0;
  /** Used by every run the player drives. */
  readonly aids: Aids = { freeze: false, ghost: false };
  /** Shared by all runs, so that each one gets different traffic. */
  private readonly rng = new Rng();
  private demos = 0;
  private autoGear = false;
  private initials = '';
  /** The last run that ended. */
  private result: Result | null = null;
  private tested = false;
  /** Fading out towards this screen. */
  private next: (() => Screen) | null = null;
  /** -1 to 0 while fading in, 0 to 1 while fading out. */
  private fade = 0;

  /** @param test where runs begin, for testing. Such a run starts at once. */
  constructor(
    private readonly controls: MenuControls,
    readonly scores: HighScores,
    private readonly test: Omit<RunOptions, 'rng'> | null = null,
  ) {
    if (test) {
      this.attract = false;
      this.screen = this.drive();
    }
  }

  /** The game in progress, if there is one. */
  get game(): Game | null {
    return this.screen instanceof Game ? this.screen : null;
  }

  get paused(): boolean {
    return this.game?.paused ?? false;
  }

  /** Go to another screen, fading out and in. */
  go(to: () => Screen, attract = false): void {
    if (this.next) return;
    this.next = () => {
      this.attract = attract;
      return to();
    };
    this.fade = Math.abs(this.fade);
  }

  /** For testing: start at once at the stage before or after this one, or at 1-1 if nobody is driving. */
  jump(step: number): void {
    const run = this.attract ? null : this.game?.run;
    if (run) this.autoGear = run.player.autoGear;
    this.next = null;
    this.fade = 0;
    this.attract = false;
    this.screen = this.drive({ first: run ? stageFrom(run.leg.stage, step) : FIRST_STAGE });
  }

  update(): void {
    if (this.next) {
      // The old screen stands still while it fades.
      this.fade += 1 / SCREENS.fade;
      if (this.fade < 1) return;
      this.screen = this.next();
      this.next = null;
      this.fade = -1;
      return;
    }
    if (this.fade < 0) this.fade = Math.min(0, this.fade + 1 / SCREENS.fade);
    if (this.attract && this.controls.pressed('start')) {
      this.go(() => new MusicSelect(this.controls, this.track));
      return;
    }
    this.screen.update();
    if (this.screen.done) this.leave(this.screen);
  }

  /** What comes after a screen. */
  private leave(screen: Screen): void {
    const { controls } = this;
    if (screen instanceof MusicSelect) {
      this.track = screen.track;
      this.go(() => this.drive());
    } else if (screen instanceof Game) {
      const { result, player } = screen.run;
      this.autoGear = player.autoGear;
      this.result = result;
      this.tested = screen.run.test;
      // The course map gives it time to arrive before the run gets its place.
      this.scores.refresh();
      this.go(() => new CourseMap(controls, result));
    } else if (screen instanceof CourseMap && this.result) {
      const { result } = this;
      const place = this.scores.rank(result.score);
      if (place < 0) this.go(() => new ScoreTable(this.scores.entries, -1, controls));
      else this.go(() => new Initials(controls, result, place, this.initials));
    } else if (screen instanceof Initials && this.result) {
      this.initials = screen.name;
      const place = this.scores.add(screen.name, this.result, !this.tested);
      this.go(() => new ScoreTable(this.scores.entries, place, controls));
    } else if (screen instanceof DemoScreen) {
      this.go(() => new ScoreTable(this.scores.entries), true);
    } else if (screen instanceof ScoreTable) {
      this.go(() => new TitleScreen(), true);
    } else {
      this.scores.refresh();
      this.go(() => new DemoScreen(this.demos++), true);
    }
  }

  private drive(test = this.test): Game {
    const { rng, aids } = this;
    const game = new Game(this.controls, test ? { ...test, test: true, rng, aids } : { start: true, rng, aids });
    game.run.player.autoGear = this.autoGear;
    return game;
  }

  render(fb: Framebuffer): void {
    this.screen.render(fb);
    fb.brightness = 1 - Math.abs(this.fade);
  }
}
