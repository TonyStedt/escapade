import { AudioEngine } from './audio/audio';
import { SoundDirector } from './audio/director';
import { song, type SongName } from './audio/songs';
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
const audio = new AudioEngine();
const director = new SoundDirector(audio);

startLoop({
  update: () => {
    input.poll();
    if (input.pressed('mute')) {
      audio.toggleMute();
      game.notify(audio.muted ? 'SOUND OFF' : 'SOUND ON');
    }
    game.update();
    audio.setPaused(game.paused);
    if (!game.paused) director.update(game);
  },
  render: () => {
    game.render(fb);
    display.present(fb);
  },
});

if (import.meta.env.DEV) {
  // Expose the game for inspection from the browser console.
  Object.assign(window, { game, fb, input, audio, director });
  // Keys 1 to 3 change the driving song and 4 plays the calm one, until there is a music select screen.
  window.addEventListener('keydown', ({ code }) => {
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
    if (n < 0) return;
    if (n < 3) director.choose(n);
    else audio.music('names');
    const name: SongName = n < 3 ? director.song : 'names';
    game.notify(song(name).title);
  });
}
