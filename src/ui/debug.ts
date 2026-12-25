import { CAR, ROAD, SCREEN_H, SCREEN_W, TILE, TRAFFIC, UNITS_PER_M } from '../core/config';
import type { Flow } from '../flow';
import type { Game } from '../game';
import type { Framebuffer } from '../gfx/framebuffer';
import { C } from '../gfx/palette';
import { VEHICLES } from '../gfx/vehicles';

const LEFT = 8;
const TOP = 30;
/** The strip that shows the bends ahead: metres per pixel, pixels per unit of curve, and half its height. */
const STRIP = { metres: 2.5, rise: 2, half: 10 } as const;
/** Height of the boxes around things that stand still, in u. Only their width counts. */
const POST = 50;
/** Things closer to the camera than this can't be drawn. */
const NEAR = 50;

/**
 * Developer overlay, in dev builds only:
 *   F1   panel: speed of the game itself, position, road data and the bends ahead
 *   F2   the clock stands still        F3   nothing can be hit
 *   F4   hitboxes
 *   B N  previous / next stage, while the panel is open
 * F2, F3 and the stage keys make the run a test run.
 */
export class DebugOverlay {
  panel = false;
  hitboxes = false;

  // Per second of real time: frames drawn, updates, and the work behind them.
  private since = performance.now();
  private renders = 0;
  private updates = 0;
  private busy = 0;
  private began = 0;
  private stats = 'FPS --';

  constructor(private readonly flow: Flow) {
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !this.takes(e.code)) return;
      // The browser has its own uses for the F keys.
      e.preventDefault();
      if (!e.repeat) this.press(e.code);
    });
  }

  private takes(code: string): boolean {
    return /^F[1-4]$/.test(code) || (this.panel && (code === 'KeyB' || code === 'KeyN'));
  }

  private press(code: string): void {
    const { aids } = this.flow;
    if (code === 'F1') this.panel = !this.panel;
    else if (code === 'F2') aids.freeze = !aids.freeze;
    else if (code === 'F3') aids.ghost = !aids.ghost;
    else if (code === 'F4') this.hitboxes = !this.hitboxes;
    else this.flow.jump(code === 'KeyN' ? 1 : -1);
  }

  /** Call around each update and each render, to measure the work they do. */
  begin(): void {
    this.began = performance.now();
  }

  end(what: 'updates' | 'renders'): void {
    const now = performance.now();
    this.busy += now - this.began;
    this[what]++;
    const elapsed = now - this.since;
    if (elapsed < 1000) return;
    const rate = (n: number) => Math.round((n * 1000) / elapsed);
    this.stats = `FPS ${rate(this.renders)}/${rate(this.updates)}  ${(this.busy / this.renders || 0).toFixed(1)} MS`;
    this.since = now;
    this.renders = this.updates = this.busy = 0;
  }

  /** Call after the screen has been drawn. */
  render(fb: Framebuffer): void {
    const { game, aids } = this.flow;
    if (this.hitboxes && game) drawHitboxes(fb, game, aids.ghost);
    if (this.panel) this.drawPanel(fb, game);
  }

  /** Low enough on the screen to leave the clock free, and high enough to see the road under it. */
  private drawPanel(fb: Framebuffer, game: Game | null): void {
    const { aids } = this.flow;
    const data = game ? roadData(game) : [];
    const switches = TOP + (data.length + 1) * TILE;
    const middle = switches + TILE + STRIP.half + 1;
    fb.rect(0, TOP - 2, SCREEN_W, (game ? middle + STRIP.half + 1 : switches + TILE) - TOP + 3, C.ink);
    fb.text(this.stats, LEFT, TOP, C.green);
    fb.textRight('B/N STAGE', SCREEN_W - LEFT, TOP, C.yellow);
    data.forEach((text, i) => fb.text(text, LEFT, TOP + (i + 1) * TILE, C.white));
    // Lit while they are on.
    let x = LEFT;
    for (const [text, on] of [
      ['F2 STOP CLOCK', aids.freeze],
      ['F3 NO CRASH', aids.ghost],
      ['F4 BOXES', this.hitboxes],
    ] as const) {
      fb.text(text, x, switches, on ? C.yellow : C.dim);
      x += (text.length + 2) * TILE;
    }
    if (game) drawBends(fb, game, middle);
  }
}

/** The fastest a bend can be held at full lock, in km/h. */
function holds(curve: number): number {
  const speed = (CAR.steerRate * CAR.topSpeed.high) / (Math.abs(curve) * CAR.curvePush);
  // Below full steering speed, steering and push weaken together.
  return speed >= CAR.fullSteerSpeed ? Math.min(CAR.topSpeed.high, speed) : 0;
}

/** Numbers about the car's place in the course, and the road there. */
function roadData({ run }: Game): string[] {
  const { course, player, leg, traffic } = run;
  const z = player.carZ;
  const metres = (u: number) => Math.round(u / UNITS_PER_M);
  const curve = course.curveAt(z);
  const lanes = Math.round((course.edgeAt(z) * 2) / ROAD.lane) * (Number.isNaN(course.secondRoad(z)) ? 1 : 2);
  const cars = traffic.vehicles.filter((v) => v.inView).length;
  const ends = Math.min(leg.fork, leg.goal);
  return [
    `${leg.stage.id}  ${metres(z - leg.start)}/${metres(ends - leg.start)} M  LANES ${lanes}  CARS ${cars}/${run.traffickers}`,
    `CURVE ${curve.toFixed(1)} HOLDS ${Math.round(holds(curve))} SLOPE ${Math.round(course.slopeAt(z) * 100)}% X ${Math.round(player.x - player.roadX)}`,
  ];
}

/**
 * The bends on the way: right-hand ones rise, left-hand ones fall, and where it
 * is red the car is too fast to hold them.
 */
function drawBends(fb: Framebuffer, { run }: Game, middle: number): void {
  const { course, player } = run;
  for (let x = 0; x < SCREEN_W; x++) {
    const z = player.carZ + x * STRIP.metres * UNITS_PER_M;
    if (z >= course.end) break;
    const curve = course.curveAt(z);
    const h = Math.min(STRIP.half, Math.round(Math.abs(curve) * STRIP.rise));
    const color = player.speed > holds(curve) ? C.red : C.green;
    fb.rect(x, curve > 0 ? middle - h : middle, 1, Math.max(1, h), h === 0 ? C.dim : color);
  }
  // A mark every 100 m.
  for (let x = 0; x < SCREEN_W; x += 100 / STRIP.metres) fb.rect(x, middle + STRIP.half - 1, 1, 2, C.white);
}

/** What the game checks when things run into each other. */
function drawHitboxes(fb: Framebuffer, { road, run }: Game, ghost: boolean): void {
  const { course, player, scenery, traffic } = run;
  const place = (z: number, x: number) => road.place(course, z, x);
  const line = (a: ReturnType<typeof place>, b: ReturnType<typeof place>, color: number, up = 0) => {
    if (!a || !b) return;
    // Like the sprites, everything stands on the row above its foot.
    fb.line(a.x, a.y - 1 - up * a.scale, b.x, b.y - 1 - up * b.scale, color, Math.max(a.clip, b.clip));
  };

  // Solid objects count as a line across the road: only their width matters.
  for (const { x, z, half } of scenery.solids(road.cameraZ + NEAR, road.cameraZ + ROAD.drawSegments * ROAD.segment)) {
    const [a, b] = [place(z, x - half), place(z, x + half)];
    if (!a || !b) continue;
    const color = ghost ? C.dim : C.orangeLight;
    line(a, b, color);
    line(a, b, color, POST);
    for (const p of [a, b]) fb.line(p.x, p.y - 1, p.x, p.y - 1 - POST * p.scale, color, p.clip);
  }

  // Vehicles: the stretch of road where the nose of the player's car touches them.
  for (const v of traffic.vehicles) {
    const { half, halfLength } = VEHICLES[v.type];
    const near = Math.max(road.cameraZ + NEAR, v.z - halfLength - TRAFFIC.reachAhead);
    const far = v.z + halfLength;
    if (far <= near) continue;
    const [a, b] = [place(near, v.x - half), place(near, v.x + half)];
    const [c, d] = [place(far, v.x + half), place(far, v.x - half)];
    const color = ghost ? C.dim : v.immune > 0 ? C.yellow : C.red;
    line(a, b, color);
    line(b, c, color);
    line(c, d, color);
    line(d, a, color);
  }

  // The player: also a line, with marks where the wheels are. It is right at the bottom of the screen.
  const { carZ, x } = player;
  const [left, right] = [place(carZ, x - CAR.hitHalf), place(carZ, x + CAR.hitHalf)];
  if (left && right) fb.line(left.x, SCREEN_H - 3, right.x, SCREEN_H - 3, C.green);
  for (const [side, off] of [[-1, player.leftOff], [1, player.rightOff]] as const) {
    const wheel = place(carZ, x + side * CAR.wheelX);
    if (wheel) fb.rect(wheel.x - 1, SCREEN_H - 6, 3, 6, off ? C.red : C.green);
  }
}
