import { Display } from './core/display';
import { Input } from './core/input';
import { startLoop } from './core/loop';
import { Game } from './game';
import { Framebuffer } from './gfx/framebuffer';

const canvas = document.querySelector<HTMLCanvasElement>('#screen');
if (!canvas) throw new Error('Missing #screen canvas');

const display = new Display(canvas);
const fb = new Framebuffer();
const input = new Input();
const game = new Game(input);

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
