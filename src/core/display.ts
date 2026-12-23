import type { Framebuffer } from '../gfx/framebuffer';
import { SCREEN_H, SCREEN_W } from './config';

/**
 * Converts the indexed framebuffer to RGBA and blits it to the visible canvas
 * at the largest integer scale (in device pixels) that fits the window.
 */
export class Display {
  private readonly buffer: HTMLCanvasElement;
  private readonly bufferCtx: CanvasRenderingContext2D;
  private readonly screenCtx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  /** The same memory as `image`, one 32-bit word per pixel. */
  private readonly words: Uint32Array;

  constructor(private readonly screen: HTMLCanvasElement) {
    this.buffer = document.createElement('canvas');
    this.buffer.width = SCREEN_W;
    this.buffer.height = SCREEN_H;
    this.bufferCtx = get2d(this.buffer);
    this.screenCtx = get2d(screen);
    this.image = this.bufferCtx.createImageData(SCREEN_W, SCREEN_H);
    this.words = new Uint32Array(this.image.data.buffer);

    this.resize();
    // Also covers moving to a monitor with another pixel ratio, which changes innerWidth.
    window.addEventListener('resize', () => this.resize());
  }

  present({ pixels, palette, brightness }: Framebuffer): void {
    const { words, screenCtx, screen } = this;
    if (brightness < 1) palette = palette.map((color) => dim(color, brightness));
    for (let i = 0; i < pixels.length; i++) words[i] = palette[pixels[i]];
    this.bufferCtx.putImageData(this.image, 0, 0);
    screenCtx.imageSmoothingEnabled = false;
    screenCtx.drawImage(this.buffer, 0, 0, screen.width, screen.height);
  }

  private resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.max(
      1,
      Math.floor(Math.min((innerWidth * dpr) / SCREEN_W, (innerHeight * dpr) / SCREEN_H)),
    );
    this.screen.width = SCREEN_W * scale;
    this.screen.height = SCREEN_H * scale;
    // CSS size maps each canvas pixel to exactly one device pixel.
    this.screen.style.width = `${this.screen.width / dpr}px`;
    this.screen.style.height = `${this.screen.height / dpr}px`;
  }
}

/** Darken an RGBA word. */
function dim(color: number, brightness: number): number {
  let out = 0xff000000;
  for (let shift = 0; shift < 24; shift += 8) out |= Math.round(((color >>> shift) & 0xff) * brightness) << shift;
  return out >>> 0;
}

function get2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D not supported');
  return ctx;
}
