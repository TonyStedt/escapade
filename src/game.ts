import { CAR, FINISH, FORK, FPS, ROAD, SCREENS, START, UNITS_PER_M } from './core/config';
import type { Result } from './core/highscores';
import type { Controls } from './core/input';
import type { Rng } from './core/rng';
import { LOW_TIME, MAX_TIME, timeLimit, trafficLimit } from './core/rules';
import { drivingScore, SCORES } from './core/scores';
import type { GoalName } from './entities/endings';
import { Finale } from './entities/finale';
import { Player } from './entities/player';
import { StartSequence } from './entities/start';
import { Traffic } from './entities/traffic';
import { Backdrop } from './gfx/backdrop';
import type { Framebuffer } from './gfx/framebuffer';
import { C } from './gfx/palette';
import { byDistance, drawScene } from './gfx/scene';
import { drawSky } from './gfx/sky';
import { Course, type Leg } from './road/course';
import { RoadView } from './road/road';
import { drawExtendPlay, drawGoal, drawHud, drawResult } from './ui/hud';
import { Scenery } from './world/scenery';
import { FIRST_STAGE, nextStage } from './world/stages';
import type { StageDef } from './world/stages/types';

/**
 * ready    at the start: waiting for the lights
 * driving  the clock is running
 * coasting time is up: the engine is dead and the car rolls to a stop
 * over     the car has stopped
 * goal     past the finish line: the finale runs
 */
type Phase = 'ready' | 'driving' | 'coasting' | 'over' | 'goal';

/** How long the message after a checkpoint shows, in frames (about 4 s in the original). */
const BANNER = 240;
/** For testing: how far before the goal to start, in metres. */
const TEST_RUN_UP = 180;

/** Help for testing, switched on and off during a run (see src/ui/debug.ts). */
export interface Aids {
  /** The clock stands still. */
  freeze: boolean;
  /** Nothing can be hit. */
  ghost: boolean;
}

export interface RunOptions {
  first?: StageDef;
  rng: Rng;
  /** Begin with the start sequence; otherwise the clock runs at once. */
  start?: boolean;
  /** Start just before the goal, for testing. */
  atGoal?: boolean;
  /** Not a real run: its score is not shared. */
  test?: boolean;
  aids?: Aids;
}

/** One drive through the route tree. */
export class Run {
  readonly course = new Course();
  readonly scenery = new Scenery(this.course);
  readonly player = new Player();
  readonly traffic: Traffic;
  readonly backdrop: Backdrop;
  /** Forks taken so far: false = left, true = right. */
  readonly route: boolean[] = [];
  phase: Phase = 'driving';
  score = 0;
  /** Time left, in frames. */
  clock: number;
  /** Time in this stage and the one before, in frames. */
  lap = 0;
  lastLap = 0;
  /** Time of the whole run, in frames. */
  total = 0;
  banner = 0;
  /** The start, until the car has left it behind. */
  start: StartSequence | null = null;
  /** Set when the car crosses the finish line. */
  finale: Finale | null = null;
  /** Started part of the way, or helped by Aids at any time. */
  test: boolean;
  /** The stage being driven. The next one starts at its checkpoint. */
  leg: Leg;

  constructor({ first = FIRST_STAGE, rng, start, atGoal, test = false }: RunOptions) {
    this.test = test;
    this.traffic = new Traffic(this.course, rng);
    this.backdrop = new Backdrop(first);
    this.leg = this.add(first);
    this.clock = timeLimit(first.id) * FPS;
    // Started somewhere else than 1-1 (for testing): pretend the last forks went right.
    const [level, branch] = first.id.split('-').map(Number);
    for (let i = 1; i < level; i++) this.route.push(i > level - branch);
    if (atGoal) this.player.distance = this.leg.goal - TEST_RUN_UP * UNITS_PER_M;
    if (start) {
      this.start = new StartSequence(this.player.carZ);
      this.phase = 'ready';
    }
  }

  get result(): Result {
    const stage = Number(this.leg.stage.id[0]);
    return {
      score: this.score,
      // A fork taken without reaching the checkpoint after it doesn't count.
      route: this.route.slice(0, stage - 1),
      stage,
      goal: this.finale?.goal ?? null,
      time: this.total,
    };
  }

  private add(stage: StageDef): Leg {
    const leg = this.course.add(stage, nextStage(stage.id, 1) !== undefined);
    this.scenery.add(leg);
    return leg;
  }

  /** Take the fork, or pass the checkpoint or the goal, when the car gets there. */
  advance(): void {
    const { course, leg, player } = this;
    const last = course.legs[course.legs.length - 1];
    if (last === leg && !leg.chosen && player.carZ >= leg.fork) this.takeFork(leg, player.x < 0 ? -1 : 1);
    if (player.carZ >= leg.goal) this.finish(leg);
    const next = course.legs[course.legs.indexOf(leg) + 1];
    if (next && player.carZ >= next.start + FORK.checkpoint * UNITS_PER_M) this.checkpoint(next);
  }

  /** Vehicles allowed on screen. The road clears for the finish. */
  get traffickers(): number {
    const clear = this.player.carZ > this.leg.goal - FINISH.clear * UNITS_PER_M;
    return clear ? 0 : trafficLimit(this.leg.stage.id);
  }

  /** Even a car that rolls over the line with a dead engine has made it. */
  private finish(leg: Leg): void {
    this.phase = 'goal';
    this.banner = 0;
    const goal = 'ABCDE'[Number(leg.stage.id[2]) - 1] as GoalName;
    this.finale = new Finale(goal, this.player, leg.goal + FINISH.stop * UNITS_PER_M, this.clock);
  }

  private takeFork(leg: Leg, side: -1 | 1): void {
    const stage = nextStage(leg.stage.id, side);
    if (!stage) throw new Error(`No stage after ${leg.stage.id}`);
    const move = this.course.choose(leg, side);
    this.player.shift(move(this.player.carZ));
    this.traffic.shift(move);
    this.scenery.shift(leg, move);
    this.add(stage);
    this.route.push(side > 0);
  }

  private checkpoint(next: Leg): void {
    this.leg = next;
    this.clock = Math.min(MAX_TIME * FPS, this.clock + timeLimit(next.stage.id) * FPS);
    // Rolling over the line with a dead engine brings it back to life.
    this.phase = 'driving';
    this.lastLap = this.lap;
    this.lap = 0;
    this.banner = BANNER;
    this.backdrop.fadeTo(next.stage);
  }
}

/** A run being played: by the player, or by the computer in the attract mode. */
export class Game {
  readonly road = new RoadView();
  readonly run: Run;
  paused = false;
  /** The player has seen the end of the run. */
  done = false;
  private frame = 0;
  /** Frames since GAME OVER or the end of the ending. */
  private sinceEnd = 0;
  /** The player's controls without the engine. */
  private readonly deadEngine: Controls;
  private readonly aids: Aids | undefined;

  constructor(
    private readonly controls: Controls,
    options: RunOptions,
  ) {
    this.run = new Run(options);
    this.aids = options.aids;
    this.deadEngine = {
      get steer() {
        return controls.steer;
      },
      accel: 0,
      get brake() {
        return controls.brake;
      },
      pressed: (action) => controls.pressed(action),
    };
  }

  update(): void {
    if (this.run.phase === 'over') this.paused = false;
    else if (this.controls.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;
    this.frame++;
    const { run, aids } = this;
    const { player, finale, start } = run;
    if (aids?.freeze || aids?.ghost) run.test = true;
    if (run.phase === 'over' || finale?.over) this.sinceEnd++;
    const canLeave = run.phase === 'over' || finale?.playing === true;
    if (this.sinceEnd > SCREENS.gameOver || (canLeave && this.controls.pressed('start'))) this.done = true;

    if (start) {
      start.update();
      if (player.distance > START.gantry) run.start = null;
    }
    if (run.phase === 'ready' && start) {
      if (!start.parked) player.rollIn(start.rollRevs);
      else player.wait(this.controls);
      if (!start.green) return;
      player.launch();
      run.phase = 'driving';
    }
    if (finale) {
      player.update(finale.controls, run.course);
      run.traffic.leave(player);
      run.backdrop.update();
      run.score += finale.update();
      return;
    }
    player.update(run.phase === 'driving' ? this.controls : this.deadEngine, run.course);
    const { overtakes } = run.traffic.update(player, run.traffickers, !aids?.ghost);
    if (!player.crash && !aids?.ghost) {
      const hit = run.scenery.hitBetween(player.previousZ, player.carZ, player.x, CAR.hitHalf, player.struckZ);
      if (hit) player.hit(hit);
    }
    run.backdrop.update();
    if (run.phase === 'over') return;

    run.lap++;
    run.total++;
    run.score += overtakes * SCORES.overtake;
    // Points are per tick of the original's 30 Hz logic.
    if (this.frame % 2 === 0 && !player.crash && !player.offRoad) run.score += drivingScore(player.speed);

    if (run.banner > 0) run.banner--;
    if (run.clock > 0 && !aids?.freeze) run.clock--;
    run.advance();
    if (run.clock === 0 && !run.finale) run.phase = player.speed === 0 && !player.crash ? 'over' : 'coasting';
  }

  /** @param hud draw the instruments and messages too */
  render(fb: Framebuffer, hud = true): void {
    const { road, run } = this;
    const { player, course, backdrop, finale } = run;
    backdrop.apply(fb);
    road.project(course, player.distance, player.x + (finale?.pan ?? 0));
    drawSky(fb, road.horizon, player.heading, backdrop.horizon, backdrop.sunk);
    road.draw(fb, course);

    const end = player.distance + ROAD.drawSegments * ROAD.segment;
    const sprites = byDistance([
      ...run.scenery.sprites(road, player.distance, end, this.frame),
      ...run.traffic.sprites(road, player.distance, end),
      ...(run.start?.sprites(road, course) ?? []),
      ...(finale?.sprites(road, course) ?? []),
    ]);
    const beyond = sprites.findIndex((s) => s.z > player.carZ);
    const split = beyond < 0 ? sprites.length : beyond;
    const onTop = player.crash?.onTop ?? false;
    drawScene(fb, sprites.slice(split));
    if (finale) finale.drawCar(fb);
    else if (run.start && !run.start.parked) run.start.drawCar(fb);
    else if (!onTop) player.draw(fb);
    drawScene(fb, sprites.slice(0, split));

    if (hud) this.drawHud(fb);
    if (onTop && !finale) player.draw(fb);
    finale?.overlay(fb);
    if (hud) this.drawMessages(fb);
  }

  private drawHud(fb: Framebuffer): void {
    const { run } = this;
    const { player, finale } = run;
    // Rounded up, so that 0 shows only when time is up.
    const time = Math.ceil(finale ? finale.tenths / 10 : run.clock / FPS);
    drawHud(fb, {
      time,
      timeLow: !finale && time <= LOW_TIME && this.frame % 30 < 15,
      score: run.score,
      lap: run.lap,
      speed: player.speed,
      revs: player.revs,
      gear: player.gear,
      auto: player.autoGear,
      stage: Number(run.leg.stage.id[0]),
      route: run.route,
      test: run.test,
      topOnly: finale !== null || run.start?.parked === false,
    });
  }

  private drawMessages(fb: Framebuffer): void {
    const { run } = this;
    const { finale } = run;
    if (this.paused) fb.textCentered('PAUSED', 92, C.white, 2);
    else if (finale?.over) drawResult(fb, run.total, this.frame);
    else if (finale && !finale.playing) drawGoal(fb, finale.bonus, this.frame);
    else if (run.phase === 'coasting') fb.textCentered('TIME OVER', 72, C.red, 2);
    else if (run.phase === 'over') {
      fb.textCentered('GAME OVER', 72, C.white, 2);
      if (this.frame % 60 < 40) fb.textCentered('PRESS ENTER', 100, C.yellow);
    } else if (run.start?.green) {
      if (run.start.frame < START.go + START.goShown) fb.textCentered('GO!', 40, C.green, 3);
    } else if (run.start?.parked) fb.textCentered('GET READY', 40, C.yellow, 2);
    else if (run.banner > 0) drawExtendPlay(fb, run.lastLap, run.banner);
  }
}
