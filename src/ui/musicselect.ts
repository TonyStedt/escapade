import { DRIVING_SONGS, song } from '../audio/songs';
import { FPS, SCREEN_W, SCREENS } from '../core/config';
import type { MenuControls } from '../core/input';
import { Backdrop } from '../gfx/backdrop';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';
import { knob, RADIO, radioFace } from '../gfx/radio';
import { SCENERY } from '../gfx/scenery';
import { drawSky } from '../gfx/sky';
import { FIRST_STAGE } from '../world/stages';
import { MenuInput } from './menuinput';
import type { Screen } from './screen';

/** Where each song is on the dial, 0 to 1. */
const STATIONS = [0.16, 0.5, 0.84] as const;
const HORIZON = 66;
const SHORE = 98;
/** Top of the dashboard. */
const DASH = 112;
const RADIO_X = (SCREEN_W - RADIO.w) / 2;
const RADIO_Y = 118;

/** A car radio with one song per station, on a parking place by the sea. Every song is played as it is tuned in. */
export class MusicSelect implements Screen {
  done = false;
  private frame = 0;
  private readonly menu: MenuInput;
  private readonly backdrop = new Backdrop(FIRST_STAGE);
  private needle: number;

  /** @param track index into DRIVING_SONGS */
  constructor(
    controls: MenuControls,
    public track: number,
  ) {
    this.menu = new MenuInput(controls, 28);
    this.needle = STATIONS[track];
  }

  update(): void {
    this.frame++;
    this.menu.update();
    this.track = Math.max(0, Math.min(DRIVING_SONGS.length - 1, this.track + this.menu.step));
    this.needle += (STATIONS[this.track] - this.needle) * 0.16;
    if (this.menu.confirm || this.frame >= SCREENS.music) this.done = true;
  }

  render(fb: Framebuffer): void {
    this.backdrop.apply(fb);
    this.drawBeach(fb);
    this.drawRadio(fb);
    fb.textCentered('SELECT MUSIC', 10, C.yellow, 2);
    const left = Math.ceil((SCREENS.music - this.frame) / FPS);
    fb.textRight(String(left), SCREEN_W - 8, 10, left <= 5 ? C.red : C.white, 2);
    fb.textCentered('STEER TO TUNE   ACCELERATE TO DRIVE', 213, C.white);
  }

  private drawBeach(fb: Framebuffer): void {
    drawSky(fb, HORIZON, 0, FIRST_STAGE.horizon, 0);
    const t = this.frame;
    for (let y = HORIZON; y < DASH; y++) {
      const near = (y - HORIZON) / (SHORE - HORIZON);
      fb.span(0, SCREEN_W, y, y < HORIZON + 4 ? C.seaFar : (y + (t >> 4)) % 6 < 3 ? C.seaA : C.seaB);
      if (y >= SHORE) continue;
      // Glints on the water, wider and faster near the shore.
      for (let i = 0; i < 5; i++) {
        const x = (((i * 71 + y * 37 + t * (0.1 + near * 0.25)) % 360) + 360) % 360;
        if ((y * 7 + i * 3) % 5 === 0) fb.span(x - 20, x - 16 + near * 9, y, C.foam);
      }
    }
    // The surf runs up the sand and back.
    for (let x = 0; x < SCREEN_W; x += 2) {
      const edge = SHORE + Math.sin(t / 45) * 3 + Math.sin(x / 26 + t / 60) * 1.8;
      fb.rect(x, edge + 4, 2, DASH - edge, C.wetSand);
      fb.rect(x, edge + 7, 2, DASH - edge, C.groundA);
      fb.rect(x, edge, 2, 2, C.foam);
    }
    fb.sprite(SCENERY.fishingBoat.sprite, 212 - ((t / 14) % 40), HORIZON + 11 + Math.sin(t / 30), 0.24);
    fb.sprite(SCENERY.palm.sprite, 26, 128, 0.95, true);
    fb.sprite(SCENERY.palmShort.sprite, 296, 126, 0.9);
  }

  private drawRadio(fb: Framebuffer): void {
    // The dashboard, with a padded edge.
    fb.rect(0, DASH, SCREEN_W, 112, C.carDark);
    fb.rect(0, DASH, SCREEN_W, 1, C.carOutline);
    fb.rect(0, DASH + 1, SCREEN_W, 2, C.carLight);
    fb.sprite(radioFace(this.track), SCREEN_W / 2, RADIO_Y + RADIO.h);
    const { dial, display, knobs } = RADIO;
    const x = Math.round(RADIO_X + dial.x + 8 + this.needle * (dial.w - 16));
    fb.rect(x, RADIO_Y + dial.y, 2, dial.h, C.red);
    knobs.forEach(([kx, ky], i) => {
      const turn = i === 0 ? -0.12 : (this.needle - 0.5) * 2.2;
      fb.sprite(knob(turn), RADIO_X + kx, RADIO_Y + ky + 16);
    });
    const { title } = song(DRIVING_SONGS[this.track]);
    fb.textCentered(title, RADIO_Y + display.y + 4, C.green);
    // Level meters beside the title, moving with the music in spirit only.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const h = 3 + Math.round(Math.abs(Math.sin(this.frame / (5 + i * 2) + i * 2)) * 8);
        fb.rect(SCREEN_W / 2 + side * (74 + i * 4), RADIO_Y + display.y + 13 - h, 3, h, C.goldBase);
      }
    }
  }
}
