import { CAR, ROAD } from './core/config';
import type { Controls } from './core/input';
import { Player } from './entities/player';
import type { Framebuffer } from './gfx/framebuffer';
import { C } from './gfx/palette';
import { drawSky } from './gfx/sky';
import { RoadView } from './road/road';
import { Track } from './road/track';
import { drawHud } from './ui/hud';
import { Scenery } from './world/scenery';
import { STAGE_1_1 } from './world/stages/stage1-1';

/** Phase 3: drive stage 1-1, which repeats until checkpoints arrive. */
export class Game {
  readonly player = new Player();
  readonly track = new Track(STAGE_1_1);
  readonly scenery = new Scenery(this.track);
  readonly road = new RoadView();
  paused = false;
  private frames = 0;

  constructor(private readonly controls: Controls) {}

  update(): void {
    if (this.controls.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;
    this.frames++;
    const { player } = this;
    const from = player.carZ;
    player.update(this.controls, this.track);
    if (!player.crash) {
      const hit = this.scenery.hitBetween(from, player.carZ, player.x, CAR.hitHalf, player.struckZ);
      if (hit) player.hit(hit);
    }
  }

  render(fb: Framebuffer): void {
    const { player, road, track } = this;
    road.project(track, player.distance, player.x);
    drawSky(fb, road.horizon, player.heading);
    road.draw(fb, track);
    const car = player.carZ;
    this.scenery.draw(fb, road, car, player.distance + ROAD.drawSegments * ROAD.segment);
    const onTop = player.crash?.onTop ?? false;
    if (!onTop) player.draw(fb);
    this.scenery.draw(fb, road, player.distance, car);
    drawHud(fb, {
      // The clock and scoring arrive in Phase 4, forks in Phase 5.
      time: 75,
      score: 0,
      lap: this.frames,
      speed: player.speed,
      revs: player.revs,
      gear: player.gear,
      auto: player.autoGear,
      route: [],
    });
    if (onTop) player.draw(fb);
    if (this.paused) fb.textCentered('PAUSED', 80, C.white, 2);
  }
}
