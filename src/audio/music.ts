import { DRUMS } from './drums';
import { PATCHES } from './patches';
import type { Part, Song } from './song';
import { fm, mtof } from './synth';

/** Notes are handed to the audio system this long before they sound, in seconds. */
const LOOKAHEAD = 0.2;
/** Longer gaps than this (a stalled page) move the song along instead of playing it all at once. */
const MAX_LATE = 0.1;

/** Plays one song, round and round. Call pump() every frame. */
export class MusicPlayer {
  private readonly out: GainNode;
  private readonly echo: GainNode;
  private readonly channels = new Map<Part, AudioNode>();
  private readonly drums: AudioNode;
  /** Next note, and the time of step 0 of the current round. */
  private index = 0;
  private origin: number;
  private stopped = false;

  constructor(
    private readonly ctx: BaseAudioContext,
    destination: AudioNode,
    private readonly song: Song,
    /** Start time, in ctx seconds. */
    at: number,
    /** Start this many steps into the song. */
    fromStep = 0,
  ) {
    this.out = ctx.createGain();
    this.out.connect(destination);
    this.echo = this.makeEcho();
    this.drums = this.out;
    this.origin = at - fromStep * song.stepTime;
    while (this.index < song.notes.length && song.notes[this.index].step < fromStep) this.index++;
  }

  /** Hand over the notes that are due soon. */
  pump(until = this.ctx.currentTime + LOOKAHEAD): void {
    if (this.stopped) return;
    const { song, ctx } = this;
    const late = ctx.currentTime - MAX_LATE - (this.origin + (song.notes[this.index]?.step ?? song.end) * song.stepTime);
    if (late > 0) this.origin += late;
    for (;;) {
      if (this.index >= song.notes.length) {
        this.origin += (song.end - song.loopTo) * song.stepTime;
        this.index = song.notes.findIndex((n) => n.step >= song.loopTo);
      }
      const note = song.notes[this.index];
      const t = this.origin + note.step * song.stepTime;
      if (t >= until) return;
      this.index++;
      const at = Math.max(t, ctx.currentTime);
      if ('drum' in note) DRUMS[note.drum]({ ctx, out: this.drums, t: at }, note.vol);
      else fm({ ctx, out: this.channel(note.part), t: at }, PATCHES[note.part.patch], mtof(note.midi), note.steps * song.stepTime, note.vol * note.part.vol);
    }
  }

  /** Fade out and stop. */
  stop(fade: number): void {
    if (this.stopped) return;
    this.stopped = true;
    this.out.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 4);
    setTimeout(() => this.out.disconnect(), (fade + 1) * 1000);
  }

  private channel(part: Part): AudioNode {
    let node = this.channels.get(part);
    if (!node) {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = part.pan ?? 0;
      pan.connect(this.out);
      if (part.echo) {
        const send = this.ctx.createGain();
        send.gain.value = part.echo;
        pan.connect(send).connect(this.echo);
      }
      this.channels.set(part, pan);
      node = pan;
    }
    return node;
  }

  /** Repeats after three steps, each one softer and duller. */
  private makeEcho(): GainNode {
    const { ctx, song, out } = this;
    const input = ctx.createGain();
    const delay = ctx.createDelay(1);
    const dull = ctx.createBiquadFilter();
    const back = ctx.createGain();
    delay.delayTime.value = song.stepTime * 3;
    dull.type = 'lowpass';
    dull.frequency.value = 2600;
    back.gain.value = 0.35;
    input.connect(delay).connect(dull).connect(out);
    dull.connect(back).connect(delay);
    return input;
  }
}
