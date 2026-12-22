import { CAR, FPS, ROAD } from './core/config';
import type { Controls } from './core/input';
import { Rng } from './core/rng';
import { LOW_TIME, timeLimit, trafficLimit } from './core/rules';
import { drivingScore, SCORES } from './core/scores';
import { Player } from './entities/player';
import { Traffic } from './entities/traffic';
import type { Framebuffer } from './gfx/framebuffer';
import { C } from './gfx/palette';
import { byDistance, drawScene } from './gfx/scene';
import { drawSky } from './gfx/sky';
import { RoadView } from './road/road';
import { Track } from './road/track';
import { drawHud } from './ui/hud';
import { Scenery } from './world/scenery';
import { STAGE_1_1 } from './world/stages/stage1-1';

/**
 * driving  the clock is running
 * coasting time is up: the engine is dead and the car rolls to a stop
 * over     the car has stopped
 */
type Phase = 'driving' | 'coasting' | 'over';

/** Phase 4: drive stage 1-1 against the clock. It repeats until checkpoints arrive. */
export class Game {
  readonly track = new Track(STAGE_1_1);
  readonly scenery = new Scenery(this.track);
  readonly road = new RoadView();
  /** Shared by all runs, so that each one gets different traffic. */
  private readonly rng = new Rng();
  player = new Player();
  traffic = this.newTraffic();
  phase: Phase = 'driving';
  score = 0;
  /** Time left, in frames. */
  clock = timeLimit(STAGE_1_1.id) * FPS;
  paused = false;
  private lap = 0;
  private frame = 0;

  /** The player's controls without the engine. */
  private readonly deadEngine: Controls;

  constructor(private readonly controls: Controls) {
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
    if (this.phase === 'over') this.paused = false;
    else if (this.controls.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;
    this.frame++;
    if (this.phase === 'over' && this.controls.pressed('start')) this.restart();

    const { player } = this;
    player.update(this.phase === 'driving' ? this.controls : this.deadEngine, this.track);
    const { overtakes } = this.traffic.update(player, trafficLimit(this.track.stage.id));
    if (!player.crash) {
      const hit = this.scenery.hitBetween(player.previousZ, player.carZ, player.x, CAR.hitHalf, player.struckZ);
      if (hit) player.hit(hit);
    }
    if (this.phase === 'over') return;

    this.lap++;
    this.score += overtakes * SCORES.overtake;
    // Points are per tick of the original's 30 Hz logic.
    if (this.frame % 2 === 0 && !player.crash && !player.offRoad) this.score += drivingScore(player.speed);

    if (this.clock > 0) this.clock--;
    if (this.clock === 0) this.phase = player.speed === 0 && !player.crash ? 'over' : 'coasting';
  }

  private restart(): void {
    const { autoGear } = this.player;
    this.player = new Player();
    this.player.autoGear = autoGear;
    this.traffic = this.newTraffic();
    this.phase = 'driving';
    this.score = 0;
    this.clock = timeLimit(this.track.stage.id) * FPS;
    this.lap = 0;
  }

  private newTraffic(): Traffic {
    return new Traffic(this.track, this.rng);
  }

  render(fb: Framebuffer): void {
    const { player, road, track } = this;
    road.project(track, player.distance, player.x);
    drawSky(fb, road.horizon, player.heading);
    road.draw(fb, track);

    const end = player.distance + ROAD.drawSegments * ROAD.segment;
    const sprites = byDistance([
      ...this.scenery.sprites(road, player.distance, end),
      ...this.traffic.sprites(road, player.distance, end),
    ]);
    const beyond = sprites.findIndex((s) => s.z > player.carZ);
    const split = beyond < 0 ? sprites.length : beyond;
    const onTop = player.crash?.onTop ?? false;
    drawScene(fb, sprites.slice(split));
    if (!onTop) player.draw(fb);
    drawScene(fb, sprites.slice(0, split));

    // Rounded up, so that 0 shows only when time is up.
    const time = Math.ceil(this.clock / FPS);
    drawHud(fb, {
      time,
      timeLow: time <= LOW_TIME && this.frame % 30 < 15,
      score: this.score,
      lap: this.lap,
      speed: player.speed,
      revs: player.revs,
      gear: player.gear,
      auto: player.autoGear,
      // Forks arrive in Phase 5.
      route: [],
    });
    if (onTop) player.draw(fb);
    this.drawMessages(fb);
  }

  private drawMessages(fb: Framebuffer): void {
    if (this.paused) fb.textCentered('PAUSED', 80, C.white, 2);
    else if (this.phase === 'coasting') fb.textCentered('TIME OVER', 72, C.red, 2);
    else if (this.phase === 'over') {
      fb.textCentered('GAME OVER', 72, C.white, 2);
      if (this.frame % 60 < 40) fb.textCentered('PRESS ENTER', 100, C.yellow);
    }
  }
}
