/**
 * Synthesis toolkit: FM notes, plain tones and filtered noise. Everything
 * schedules onto a BaseAudioContext, so sounds and songs can also be rendered
 * offline to check them without speakers.
 */

/** Where and when a sound plays. */
export interface Voice {
  ctx: BaseAudioContext;
  out: AudioNode;
  /** Start time, in ctx seconds. */
  t: number;
}

/** MIDI note number to Hz (69 = A4 = 440 Hz). */
export function mtof(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

/** Level over time: up to 1 in `attack`, then towards `sustain`. Times in seconds. */
export interface Shape {
  attack: number;
  decay: number;
  /** 0 to 1. */
  sustain: number;
}

/** A sine carrier whose frequency is modulated by another sine: the building block of FM sound. */
export interface OperatorPair extends Shape {
  /** Carrier frequency relative to the note. */
  ratio: number;
  level: number;
  mod: Shape & {
    /** Modulator frequency relative to the note. */
    ratio: number;
    /** Strength: 0 is a pure sine, 1 mellow, 5 harsh. */
    index: number;
  };
}

/** An instrument: like a four-operator chip voice, usually two pairs. */
export interface Patch {
  pairs: readonly OperatorPair[];
  release: number;
  /** Rate in Hz, depth in cents. Fades in after a moment, as a player would do it. */
  vibrato?: { rate: number; depth: number };
}

/** Play a note. `dur` is the time until it is let go. */
export function fm(v: Voice, patch: Patch, freq: number, dur: number, vol: number): void {
  const { ctx, t } = v;
  const end = t + dur;
  const stop = end + patch.release * 1.6 + 0.02;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(vol, t);
  amp.gain.setTargetAtTime(0, end, patch.release / 3.5);
  amp.connect(v.out);

  let vibrato: GainNode | null = null;
  if (patch.vibrato && dur > 0.25) {
    const lfo = ctx.createOscillator();
    vibrato = ctx.createGain();
    lfo.frequency.value = patch.vibrato.rate;
    vibrato.gain.setValueAtTime(0, t);
    vibrato.gain.setTargetAtTime(patch.vibrato.depth, t + 0.18, 0.15);
    lfo.connect(vibrato);
    lfo.start(t);
    lfo.stop(stop);
  }

  for (const pair of patch.pairs) {
    const carrier = ctx.createOscillator();
    carrier.frequency.value = freq * pair.ratio;
    const level = ctx.createGain();
    shape(level.gain, pair, pair.level, t);
    carrier.connect(level).connect(amp);

    const modulator = ctx.createOscillator();
    const modFreq = freq * pair.mod.ratio;
    modulator.frequency.value = modFreq;
    const depth = ctx.createGain();
    // High notes get less, or they turn shrill.
    shape(depth.gain, pair.mod, pair.mod.index * modFreq * Math.min(1, (700 / freq) ** 0.4), t);
    modulator.connect(depth).connect(carrier.frequency);

    if (vibrato) {
      vibrato.connect(carrier.detune);
      vibrato.connect(modulator.detune);
    }
    for (const osc of [carrier, modulator]) {
      osc.start(t);
      osc.stop(stop);
    }
  }
}

function shape(param: AudioParam, { attack, decay, sustain }: Shape, peak: number, t: number): void {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + attack);
  param.setTargetAtTime(peak * sustain, t + attack, decay / 3);
}

export interface ToneOptions {
  type: OscillatorType;
  /** Start and (optional) end frequency, Hz. */
  from: number;
  to?: number;
  /** Duration including release, s. */
  dur: number;
  /** Peak gain. */
  vol: number;
  /** Delay after the voice's start time, s. */
  at?: number;
  attack?: number;
}

export function tone(v: Voice, o: ToneOptions): void {
  const t = v.t + (o.at ?? 0);
  const end = t + o.dur;
  const osc = v.ctx.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.from, t);
  if (o.to !== undefined) osc.frequency.exponentialRampToValueAtTime(o.to, end);
  osc.connect(envelope(v.ctx, t, end, o.vol, o.attack ?? 0.003)).connect(v.out);
  osc.start(t);
  osc.stop(end + 0.02);
}

export interface NoiseOptions {
  dur: number;
  vol: number;
  filter: BiquadFilterType;
  /** Filter frequency at start and (optional) end, Hz. */
  from: number;
  to?: number;
  q?: number;
  at?: number;
  attack?: number;
}

export function noise(v: Voice, o: NoiseOptions): void {
  const { ctx } = v;
  const t = v.t + (o.at ?? 0);
  const end = t + o.dur;
  const src = noiseSource(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = o.filter;
  filter.Q.value = o.q ?? 0.7;
  filter.frequency.setValueAtTime(o.from, t);
  if (o.to !== undefined) filter.frequency.exponentialRampToValueAtTime(o.to, end);
  src.connect(filter).connect(envelope(ctx, t, end, o.vol, o.attack ?? 0.001)).connect(v.out);
  // Start somewhere else each time, so that repeated hits don't sound identical.
  src.start(t, (t * 7.31) % 1.5);
  src.stop(end + 0.02);
}

/** Smallest gain used for exponential ramps (they can't reach 0). */
const SILENT = 0.0001;

/** Quick attack, then an exponential decay to silence at `end`. */
function envelope(ctx: BaseAudioContext, t: number, end: number, vol: number, attack: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(SILENT, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + attack);
  gain.gain.exponentialRampToValueAtTime(SILENT, end);
  return gain;
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Endless white noise. The two seconds behind it are made once per context. */
export function noiseSource(ctx: BaseAudioContext): AudioBufferSourceNode {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // A fixed seed: the same noise in every run.
    let seed = 1986;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    noiseBuffers.set(ctx, buffer);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  return src;
}
