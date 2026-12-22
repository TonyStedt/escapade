import type { Controls } from './core/input';
import { Player } from './entities/player';
import type { Framebuffer } from './gfx/framebuffer';
import { C } from './gfx/palette';
import { drawSky } from './gfx/sky';
import { RoadView } from './road/road';
import { Track } from './road/track';
import { drawHud } from './ui/hud';
import { STAGE_1_1 } from './world/stages/stage1-1';

/** Phase 2: drive stage 1-1, which repeats until checkpoints arrive. */
export class Game {
  readonly player = new Player();
  readonly track = new Track(STAGE_1_1);
  readonly road = new RoadView();
  paused = false;
  private frames = 0;

  constructor(private readonly controls: Controls) {}

  update(): void {
    if (this.controls.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;
    this.frames++;
    this.player.update(this.controls, this.track);
  }

  render(fb: Framebuffer): void {
    const { player, road, track } = this;
    road.project(track, player.distance, player.x);
    drawSky(fb, road.horizon, player.heading);
    road.draw(fb, track);
    player.draw(fb);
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
    if (this.paused) fb.textCentered('PAUSED', 80, C.white, 2);
  }
}
