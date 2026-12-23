import type { Action } from '../core/input';
import type { Framebuffer } from '../gfx/framebuffer';

/** One screen of the game. The flow decides what comes after it. */
export interface Screen {
  /** Set once it has nothing more to show. */
  readonly done: boolean;
  update(): void;
  render(fb: Framebuffer): void;
}

/** Everything that means "yes" in the menus. The accelerator does too. */
export const CONFIRM: readonly Action[] = ['start', 'gear'];
