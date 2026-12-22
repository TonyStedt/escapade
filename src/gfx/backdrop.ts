import type { StageDef } from '../world/stages/types';
import type { Framebuffer } from './framebuffer';
import { C, COLORS, type ColorName, rgba } from './palette';
import type { HorizonName } from './sky';

/** Colours a stage may set. Everything else looks the same everywhere. */
const STAGE_COLORS: readonly ColorName[] = [
  'sky0', 'sky1', 'sky2', 'sky3', 'sky4', 'sky5', 'sky6',
  'cloud', 'cloudShade', 'hillFar', 'hillNear', 'hillCap',
  'groundA', 'groundB', 'groundFar', 'wetSand', 'foam', 'seaA', 'seaB', 'seaFar',
  'roadA', 'roadB', 'roadFar', 'rumbleA', 'rumbleB', 'rumbleFar',
  'carShadow', 'dust', 'dustShade',
];
/** Length of the fade after a checkpoint, in frames. */
const FADE = 150;

/** The colours and horizon of the current stage, fading from one stage to the next. */
export class Backdrop {
  private from: Uint32Array;
  private to: Uint32Array;
  private oldHorizon: HorizonName;
  private newHorizon: HorizonName;
  private frame = FADE;

  constructor(stage: StageDef) {
    this.from = this.to = colorsOf(stage);
    this.oldHorizon = this.newHorizon = stage.horizon;
  }

  fadeTo(stage: StageDef): void {
    // Start from the colours on screen, in case a fade is still running.
    this.from = this.current();
    this.to = colorsOf(stage);
    this.oldHorizon = this.horizon;
    this.newHorizon = stage.horizon;
    this.frame = 0;
  }

  update(): void {
    if (this.frame < FADE) this.frame++;
  }

  apply(fb: Framebuffer): void {
    this.current().forEach((color, i) => (fb.palette[C[STAGE_COLORS[i]]] = color));
  }

  /** The old horizon sinks in the first half of the fade and the new one rises in the second. */
  get horizon(): HorizonName {
    return this.frame < FADE / 2 ? this.oldHorizon : this.newHorizon;
  }

  get sunk(): number {
    if (this.oldHorizon === this.newHorizon) return 0;
    return 1 - Math.abs((this.frame / FADE) * 2 - 1);
  }

  private current(): Uint32Array {
    if (this.frame === FADE) return this.to;
    const t = this.frame / FADE;
    return this.from.map((color, i) => mix(color, this.to[i], t));
  }
}

function colorsOf(stage: StageDef): Uint32Array {
  return Uint32Array.from(STAGE_COLORS, (name) => rgba(stage.colors?.[name] ?? COLORS[name]));
}

function mix(a: number, b: number, t: number): number {
  let out = 0;
  for (let shift = 0; shift < 32; shift += 8) {
    const x = (a >>> shift) & 0xff;
    const y = (b >>> shift) & 0xff;
    out |= Math.round(x + (y - x) * t) << shift;
  }
  return out >>> 0;
}
