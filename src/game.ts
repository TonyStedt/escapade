import { CAR, FINISH, FORK, FPS, ROAD, UNITS_PER_M } from './core/config';
import type { Controls } from './core/input';
import { Rng } from './core/rng';
import { LOW_TIME, MAX_TIME, timeLimit, trafficLimit } from './core/rules';
import { drivingScore, SCORES } from './core/scores';
import type { GoalName } from './entities/endings';
import { Finale } from './entities/finale';
import { Player } from './entities/player';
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
 * driving  the clock is running
 * coasting time is up: the engine is dead and the car rolls to a stop
 * over     the car has stopped
 * goal     past the finish line: the finale runs
 */
type Phase = 'driving' | 'coasting' | 'over' | 'goal';

/** How long the message after a checkpoint shows, in frames (about 4 s in the original). */
const BANNER = 240;
/** How long a notice shows, in frames. */
const NOTICE = 150;
/** For testing: how far before the goal to start, in metres. */
const TEST_RUN_UP = 180;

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
  /** Set when the car crosses the finish line. */
  finale: Finale | null = null;
  /** The stage being driven. The next one starts at its checkpoint. */
  leg: Leg;

  /** @param atGoal start just before the goal, for testing */
  constructor(first: StageDef, rng: Rng, atGoal: boolean) {
    this.traffic = new Traffic(this.course, rng);
    this.backdrop = new Backdrop(first);
    this.leg = this.add(first);
    this.clock = timeLimit(first.id) * FPS;
    // Started somewhere else than 1-1 (for testing): pretend the last forks went right.
    const [level, branch] = first.id.split('-').map(Number);
    for (let i = 1; i < level; i++) this.route.push(i > level - branch);
    if (atGoal) this.player.distance = this.leg.goal - TEST_RUN_UP * UNITS_PER_M;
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

export class Game {
  readonly road = new RoadView();
  run: Run;
  paused = false;
  private notice = { text: '', left: 0 };
  private frame = 0;
  /** Shared by all runs, so that each one gets different traffic. */
  private readonly rng = new Rng();
  /** The player's controls without the engine. */
  private readonly deadEngine: Controls;

  constructor(
    private readonly controls: Controls,
    private readonly first: StageDef = FIRST_STAGE,
    private readonly atGoal = false,
  ) {
    this.run = new Run(first, this.rng, atGoal);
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

  /** Show a short message for a moment. */
  notify(text: string): void {
    this.notice = { text, left: NOTICE };
  }

  update(): void {
    if (this.notice.left > 0) this.notice.left--;
    if (this.run.phase === 'over') this.paused = false;
    else if (this.controls.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;
    this.frame++;
    if ((this.run.phase === 'over' || this.run.finale?.playing) && this.controls.pressed('start')) this.restart();

    const { run } = this;
    const { player, finale } = run;
    if (finale) {
      player.update(finale.controls, run.course);
      run.traffic.leave(player);
      run.backdrop.update();
      run.score += finale.update();
      return;
    }
    player.update(run.phase === 'driving' ? this.controls : this.deadEngine, run.course);
    const { overtakes } = run.traffic.update(player, run.traffickers);
    if (!player.crash) {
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
    if (run.clock > 0) run.clock--;
    run.advance();
    if (run.clock === 0 && !run.finale) run.phase = player.speed === 0 && !player.crash ? 'over' : 'coasting';
  }

  private restart(): void {
    const { autoGear } = this.run.player;
    this.run = new Run(this.first, this.rng, this.atGoal);
    this.run.player.autoGear = autoGear;
  }

  render(fb: Framebuffer): void {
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
      ...(finale?.sprites(road, course) ?? []),
    ]);
    const beyond = sprites.findIndex((s) => s.z > player.carZ);
    const split = beyond < 0 ? sprites.length : beyond;
    const onTop = player.crash?.onTop ?? false;
    drawScene(fb, sprites.slice(split));
    if (finale) finale.drawCar(fb);
    else if (!onTop) player.draw(fb);
    drawScene(fb, sprites.slice(0, split));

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
      finished: finale !== null,
    });
    if (onTop && !finale) player.draw(fb);
    finale?.overlay(fb);
    this.drawMessages(fb);
  }

  private drawMessages(fb: Framebuffer): void {
    const { run } = this;
    const { finale } = run;
    if (this.notice.left > 0) fb.textCentered(this.notice.text, 36, C.white);
    if (this.paused) fb.textCentered('PAUSED', 80, C.white, 2);
    else if (finale?.over) drawResult(fb, run.total, this.frame);
    else if (finale && !finale.playing) drawGoal(fb, finale.bonus, this.frame);
    else if (run.phase === 'coasting') fb.textCentered('TIME OVER', 72, C.red, 2);
    else if (run.phase === 'over') {
      fb.textCentered('GAME OVER', 72, C.white, 2);
      if (this.frame % 60 < 40) fb.textCentered('PRESS ENTER', 100, C.yellow);
    } else if (run.banner > 0) drawExtendPlay(fb, run.lastLap, run.banner);
  }
}
