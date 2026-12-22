import { noiseSource } from './synth';

/** Sounds that never stop, only get louder and softer. They are set once per frame. */

/** How fast they follow the game, in seconds. */
const FOLLOW = 0.03;

const slide = (ctx: BaseAudioContext, param: AudioParam, value: number, time = FOLLOW) =>
  param.setTargetAtTime(value, ctx.currentTime, time);

function gain(ctx: BaseAudioContext, value: number): GainNode {
  const node = ctx.createGain();
  node.gain.value = value;
  return node;
}

function filter(ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, q = 0.7): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  return node;
}

function oscillator(ctx: BaseAudioContext, type: OscillatorType, frequency: number): OscillatorNode {
  const node = ctx.createOscillator();
  node.type = type;
  node.frequency.value = frequency;
  node.start();
  return node;
}

let hisses = 0;
function hiss(ctx: BaseAudioContext): AudioBufferSourceNode {
  const node = noiseSource(ctx);
  // Each starts elsewhere in the noise, or they would all swing together.
  node.start(0, (hisses++ * 0.37) % 2);
  return node;
}

/** The player's engine. */
export class EngineLoop {
  /** Note at standstill and at full revs, in Hz. */
  private static readonly IDLE = 46;
  private static readonly REDLINE = 208;

  private readonly tones: { osc: OscillatorNode; ratio: number }[];
  private readonly muffler: BiquadFilterNode;
  private readonly amp: GainNode;
  private readonly growl: GainNode;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode) {
    this.muffler = filter(ctx, 'lowpass', 300, 1.1);
    this.amp = gain(ctx, 0);
    this.muffler.connect(this.amp).connect(out);
    // Two slightly different saws beat against each other; the square an octave down gives weight.
    const parts = [
      { type: 'sawtooth', ratio: 1, level: 0.36 },
      { type: 'sawtooth', ratio: 1.012, level: 0.3 },
      { type: 'square', ratio: 0.5, level: 0.24 },
      { type: 'sawtooth', ratio: 3.01, level: 0.1 },
    ] as const;
    this.tones = parts.map(({ type, ratio, level }) => {
      const osc = oscillator(ctx, type, EngineLoop.IDLE * ratio);
      osc.connect(gain(ctx, level)).connect(this.muffler);
      return { osc, ratio };
    });
    // Intake noise that comes in with the throttle.
    this.growl = gain(ctx, 0);
    hiss(ctx).connect(filter(ctx, 'bandpass', 420, 0.8)).connect(this.growl).connect(this.amp);
  }

  /** @param revs 0 to about 1.3, @param throttle 0 to 1, @param level 0 = off */
  set(revs: number, throttle: number, level: number): void {
    const { ctx } = this;
    const r = Math.max(0, Math.min(1.3, revs));
    const pitch = EngineLoop.IDLE + (EngineLoop.REDLINE - EngineLoop.IDLE) * r ** 1.15;
    for (const { osc, ratio } of this.tones) slide(ctx, osc.frequency, pitch * ratio);
    slide(ctx, this.muffler.frequency, 260 + r * 900 + throttle * (300 + r * 900));
    slide(ctx, this.growl.gain, throttle * (0.12 + r * 0.25));
    slide(ctx, this.amp.gain, level * (0.2 + r * 0.12 + throttle * 0.1), 0.05);
  }
}

/** Tyres on tarmac and on loose ground, and the wind around the open car. */
export class RoadLoop {
  private readonly squeal: GainNode;
  private readonly pitch: AudioParam[];
  private readonly rumble: GainNode;
  private readonly grit: GainNode;
  private readonly wind: GainNode;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode) {
    this.squeal = gain(ctx, 0);
    const wobble = gain(ctx, 260);
    hiss(ctx).connect(filter(ctx, 'lowpass', 60)).connect(wobble);
    const body = filter(ctx, 'bandpass', 1150, 1.4);
    const voices = [oscillator(ctx, 'sawtooth', 830), oscillator(ctx, 'sawtooth', 1130)];
    for (const osc of voices) {
      wobble.connect(osc.frequency);
      osc.connect(gain(ctx, 0.4)).connect(body);
    }
    this.pitch = voices.map((o) => o.detune);
    hiss(ctx).connect(filter(ctx, 'bandpass', 2300, 1.5)).connect(gain(ctx, 0.5)).connect(body);
    body.connect(this.squeal).connect(out);

    this.rumble = gain(ctx, 0);
    // Strong, slow swings in the noise make it sound like uneven ground.
    const uneven = gain(ctx, 1);
    hiss(ctx).connect(filter(ctx, 'lowpass', 14)).connect(gain(ctx, 14)).connect(uneven.gain);
    hiss(ctx).connect(filter(ctx, 'lowpass', 150, 1.5)).connect(uneven).connect(this.rumble).connect(out);
    this.grit = gain(ctx, 0);
    hiss(ctx).connect(filter(ctx, 'bandpass', 1700, 0.8)).connect(this.grit).connect(out);

    this.wind = gain(ctx, 0);
    hiss(ctx).connect(filter(ctx, 'bandpass', 900, 0.5)).connect(this.wind).connect(out);
  }

  /** All 0 to 1. `loose` is the share of the wheels off the road. */
  set(speed: number, squeal: number, loose: number): void {
    const { ctx } = this;
    slide(ctx, this.squeal.gain, squeal * 0.42, 0.04);
    for (const p of this.pitch) slide(ctx, p, -250 + speed * 350);
    const rough = loose * Math.min(1, speed * 3);
    slide(ctx, this.rumble.gain, rough * 1.1);
    slide(ctx, this.grit.gain, rough * 0.12);
    slide(ctx, this.wind.gain, speed * speed * 0.13, 0.1);
  }
}

/** One of the other cars, near the player. */
export class PassingCar {
  private readonly osc: OscillatorNode;
  private readonly sub: OscillatorNode;
  private readonly tone: BiquadFilterNode;
  private readonly amp: GainNode;
  private readonly pan: StereoPannerNode;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode) {
    this.osc = oscillator(ctx, 'sawtooth', 100);
    this.sub = oscillator(ctx, 'square', 50);
    this.tone = filter(ctx, 'lowpass', 700, 0.9);
    this.amp = gain(ctx, 0);
    this.pan = ctx.createStereoPanner();
    const swish = gain(ctx, 0.5);
    this.osc.connect(gain(ctx, 0.5)).connect(this.tone);
    this.sub.connect(gain(ctx, 0.3)).connect(this.tone);
    hiss(ctx).connect(filter(ctx, 'bandpass', 1000, 0.6)).connect(swish).connect(this.tone);
    this.tone.connect(this.amp).connect(this.pan).connect(out);
  }

  /** @param near 0 (out of earshot) to 1, @param pan -1 to 1, @param pitch Hz */
  set(near: number, pan: number, pitch: number): void {
    const { ctx } = this;
    slide(ctx, this.osc.frequency, pitch, 0.02);
    slide(ctx, this.sub.frequency, pitch / 2, 0.02);
    slide(ctx, this.tone.frequency, 350 + near * 2200);
    slide(ctx, this.amp.gain, near * 0.42, 0.02);
    slide(ctx, this.pan.pan, pan, 0.02);
  }

  silence(): void {
    slide(this.ctx, this.amp.gain, 0, 0.04);
  }
}

/** A cheering crowd: noise shaped like many voices, coming and going, with whistles left to the imagination. */
export class CrowdLoop {
  private readonly amp: GainNode;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode) {
    this.amp = gain(ctx, 0);
    // The vowel "ah" at three pitches, each swelling at its own pace.
    const vowels = [[640, 0.31, -0.5], [930, 0.23, 0.1], [1240, 0.41, 0.55], [2500, 0.17, 0]];
    for (const [f, rate, side] of vowels) {
      const level = gain(ctx, f > 2000 ? 0.18 : 0.6);
      const swell = oscillator(ctx, 'sine', rate);
      swell.connect(gain(ctx, f > 2000 ? 0.06 : 0.22)).connect(level.gain);
      const pan = ctx.createStereoPanner();
      pan.pan.value = side;
      hiss(ctx).connect(filter(ctx, 'bandpass', f, 3)).connect(level).connect(pan).connect(this.amp);
    }
    this.amp.connect(out);
  }

  set(level: number): void {
    slide(this.ctx, this.amp.gain, level * 1.3, 0.25);
  }
}

/** Waves on a beach, for the music select screen. */
export class WavesLoop {
  private readonly amp: GainNode;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode) {
    this.amp = gain(ctx, 0);
    for (const [f, rate, side] of [[420, 0.11, -0.4], [1100, 0.083, 0.35]]) {
      const level = gain(ctx, 0.3);
      oscillator(ctx, 'sine', rate).connect(gain(ctx, 0.26)).connect(level.gain);
      const pan = ctx.createStereoPanner();
      pan.pan.value = side;
      hiss(ctx).connect(filter(ctx, 'lowpass', f, 0.5)).connect(level).connect(pan).connect(this.amp);
    }
    this.amp.connect(out);
  }

  set(level: number): void {
    slide(this.ctx, this.amp.gain, level * 0.6, 0.4);
  }
}
