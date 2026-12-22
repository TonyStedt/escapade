import { Display } from './core/display';
import { Input } from './core/input';
import { startLoop } from './core/loop';
import { Game } from './game';
import { Framebuffer } from './gfx/framebuffer';
import { findStage } from './world/stages';

const canvas = document.querySelector<HTMLCanvasElement>('#screen');
if (!canvas) throw new Error('Missing #screen canvas');

const display = new Display(canvas);
const fb = new Framebuffer();
const input = new Input();
// In dev builds, ?stage=2-1 starts at that stage, and ?goal=c just before that goal.
const options = new URLSearchParams(import.meta.env.DEV ? location.search : '');
const goal = 'abcde'.indexOf(options.get('goal')?.toLowerCase() || '-') + 1;
const game = new Game(input, findStage(goal ? `5-${goal}` : (options.get('stage') ?? '')), goal > 0);

startLoop({
  update: () => {
    input.poll();
    game.update();
  },
  render: () => {
    game.render(fb);
    display.present(fb);
  },
});

if (import.meta.env.DEV) {
  // Expose the game for inspection from the browser console.
  Object.assign(window, { game, fb, input });
}
