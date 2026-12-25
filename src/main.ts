import { AudioEngine } from './audio/audio';
import { SoundDirector } from './audio/director';
import { FPS } from './core/config';
import { Display } from './core/display';
import { HighScores, type Result } from './core/highscores';
import { Input } from './core/input';
import { startLoop } from './core/loop';
import { ScoreServer } from './core/scoreserver';
import { Flow } from './flow';
import { Framebuffer } from './gfx/framebuffer';
import { C } from './gfx/palette';
import { CourseMap } from './ui/coursemap';
import { DebugOverlay } from './ui/debug';
import { Initials } from './ui/initials';
import { MusicSelect } from './ui/musicselect';
import { ScoreTable } from './ui/scoretable';
import { findStage } from './world/stages';

const canvas = document.querySelector<HTMLCanvasElement>('#screen');
if (!canvas) throw new Error('Missing #screen canvas');

const display = new Display(canvas);
const fb = new Framebuffer();
const input = new Input();
// In dev builds, ?stage=2-1 starts at that stage, and ?goal=c just before that goal.
const options = new URLSearchParams(import.meta.env.DEV ? location.search : '');
const goal = 'abcde'.indexOf(options.get('goal')?.toLowerCase() || '-') + 1;
const first = findStage(goal ? `5-${goal}` : (options.get('stage') ?? ''));
const flow = new Flow(input, new HighScores(ScoreServer.fromEnv()), first ? { first, atGoal: goal > 0 } : null);
const debug = import.meta.env.DEV ? new DebugOverlay(flow) : null;
const audio = new AudioEngine();
const director = new SoundDirector(audio);
/** Frames left to show whether the sound is on. */
let soundNotice = 0;

startLoop({
  update: () => {
    debug?.begin();
    input.poll();
    if (soundNotice > 0) soundNotice--;
    if (input.pressed('mute')) {
      audio.toggleMute();
      soundNotice = 2.5 * FPS;
    }
    flow.update();
    audio.setPaused(flow.paused);
    if (!flow.paused) director.update(flow);
    debug?.end('updates');
  },
  render: () => {
    debug?.begin();
    flow.render(fb);
    debug?.render(fb);
    if (soundNotice > 0) {
      fb.rect(120, 34, 80, 12, C.ink);
      fb.textCentered(audio.muted ? 'SOUND OFF' : 'SOUND ON', 36, C.white);
    }
    display.present(fb);
    debug?.end('renders');
  },
});

if (import.meta.env.DEV) {
  // Expose the game for inspection from the browser console.
  Object.assign(window, { flow, fb, input, audio, director, debug });
  // ?screen=music, map, initials or scores goes straight to that screen, with a made-up run.
  const sample: Result = { score: 23_456_780, route: [false, true, true, false], stage: 5, goal: 'C', time: 19_234 };
  const show = {
    music: () => new MusicSelect(input, 0),
    map: () => new CourseMap(input, sample),
    initials: () => new Initials(input, sample, 0, ''),
    scores: () => new ScoreTable(flow.scores.entries, 2, input),
  }[options.get('screen') ?? ''];
  if (show) flow.go(show);
}
