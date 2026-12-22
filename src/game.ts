import type { Controls } from './core/input';
import { Player } from './entities/player';
import type { Framebuffer } from './gfx/framebuffer';
import { C } from './gfx/palette';
import { drawSky } from './gfx/sky';
import { drawRoad } from './road/road';
import { drawHud } from './ui/hud';

/** Phase 1: drive along an endless straight road. */
export class Game {
  readonly player = new Player();
  paused = false;
  private frames = 0;

  constructor(private readonly controls: Controls) {}

  update(): void {
    if (this.controls.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;
    this.frames++;
    this.player.update(this.controls);
  }

  render(fb: Framebuffer): void {
    const { player } = this;
    drawSky(fb);
    drawRoad(fb, player.distance, player.x);
    player.draw(fb);
    drawHud(fb, {
      // The clock and scoring arrive in Phase 4, forks in Phase 5.
      time: 75,
      score: 0,
      lap: this.frames,
      speed: player.speed,
      revs: player.revs,
      gear: player.gear,
      route: [],
    });
    if (this.paused) fb.textCentered('PAUSED', 80, C.white, 2);
  }
}
