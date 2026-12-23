import { SCREEN_W, START } from '../core/config';
import type { Sprite } from '../gfx/bitmap';
import { carFrame } from '../gfx/car';
import { person, startFlag, startGantry } from '../gfx/cast';
import { CAR_Y, drawShadow, puffFrame } from '../gfx/effects';
import type { Framebuffer } from '../gfx/framebuffer';
import type { SceneSprite } from '../gfx/scene';
import type { Course } from '../road/course';
import type { RoadView } from '../road/road';

/** The start of a run: the car drives in, three red lights come on one by one, and then all turn green. */
export class StartSequence {
  frame = 0;

  /** @param z where the car stands, as a distance along the course */
  constructor(private readonly z: number) {}

  update(): void {
    this.frame++;
  }

  /** Red lights that are on, 0 to 3. They go out when the green one comes on. */
  get lights(): number {
    return this.green ? 0 : START.lights.filter((at) => this.frame >= at).length;
  }

  get green(): boolean {
    return this.frame >= START.go;
  }

  /** The car stands in its place, so the driver may play with the engine. */
  get parked(): boolean {
    return this.frame >= START.driveIn;
  }

  /** Revs of the engine on the way in, falling as the car slows down. */
  get rollRevs(): number {
    return 0.5 * (1 - this.frame / START.driveIn);
  }

  /** The car on its way in from the side of the road. */
  drawCar(fb: Framebuffer): void {
    const t = this.frame / START.driveIn;
    const gone = (1 - t) ** 2;
    const cx = SCREEN_W / 2 - gone * (SCREEN_W / 2 + 70);
    const turn = t < 0.72 ? 2 : t < 0.9 ? 1 : 0;
    drawShadow(fb, cx);
    fb.sprite(carFrame(turn, 0, t < 0.8 ? (this.frame >> 3) & 1 : 0), cx, CAR_Y - (t < 0.8 && this.frame % 8 < 2 ? 1 : 0));
    if (t > 0.85) return;
    for (const [i, x] of [-52, -34].entries()) fb.sprite(puffFrame('dust', (this.frame >> 2) + i * 2), cx + x, CAR_Y + 2);
  }

  /** The gantry with the lights, and the man with the flag. They stay behind when the car leaves. */
  sprites(road: RoadView, course: Course): SceneSprite[] {
    const out: SceneSprite[] = [];
    const put = (sprite: Sprite, x: number, ahead: number, size: number, up = 0) => {
      const z = this.z + ahead;
      const at = road.place(course, z, x);
      if (at) out.push({ z, sprite, at, size, flip: false, drop: -up / size });
    };
    put(startGantry(this.green ? 'green' : this.lights), 0, START.gantry, 1.6);
    const { x, ahead } = START.flagman;
    const size = 1.15;
    const wave = this.green ? (this.frame >> 3) % 2 : 0;
    put(person('flagman', this.green ? (wave ? 'flagHigh' : 'flagLow') : 'flagReady'), x, ahead, size);
    const [handX, handUp] = this.green ? (wave ? [15, 62] : [21, 44]) : [17, 34];
    put(startFlag(this.green, wave), x + handX * size, ahead - 1, size, handUp * size);
    return out;
  }
}
