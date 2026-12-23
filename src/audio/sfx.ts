import { DRUMS } from './drums';
import { PATCHES, type PatchName } from './patches';
import { fm, mtof, noise, tone, type Voice } from './synth';

/** The voice a little later. */
const later = (v: Voice, seconds: number): Voice => ({ ...v, t: v.t + seconds });

/** A jingle: [MIDI note or null for a rest, length in beats], 60 = C4. Several notes at once make a chord. */
type Tune = readonly (readonly [notes: number | readonly number[] | null, beats: number])[];

function jingle(v: Voice, patch: PatchName, beat: number, vol: number, tune: Tune): void {
  let at = 0;
  for (const [notes, beats] of tune) {
    for (const note of notes === null ? [] : [notes].flat()) fm(later(v, at), PATCHES[patch], mtof(note), beats * beat * 0.85, vol);
    at += beats * beat;
  }
}

const thud = (v: Voice, vol: number, at = 0) => {
  noise(v, { dur: 0.22, vol: vol * 0.8, filter: 'lowpass', from: 1400, to: 110, at });
  tone(v, { type: 'sine', from: 120, to: 38, dur: 0.24, vol, at });
};
/** Bending metal. */
const crunch = (v: Voice, vol: number, at = 0) => {
  noise(v, { dur: 0.3, vol, filter: 'bandpass', from: 2600, to: 500, q: 1.2, at });
  for (const f of [311, 467, 733]) tone(v, { type: 'square', from: f, to: f * 0.8, dur: 0.12, vol: vol * 0.1, at });
};
const clank = (v: Voice, vol: number, at = 0) => {
  for (const [f, k] of [[587, 1], [1423, 0.6], [2318, 0.4]]) tone(v, { type: 'triangle', from: f, dur: 0.28 * k + 0.08, vol: vol * k, at });
};
const bang = (v: Voice, vol: number, at = 0) => {
  noise(v, { dur: 0.9, vol, filter: 'lowpass', from: 3800, to: 90, at });
  tone(v, { type: 'sine', from: 105, to: 30, dur: 0.6, vol, at });
};

/** Every one-shot sound, as a recipe. Our own designs. Volumes are relative to the effects bus. */
export const SFX = {
  gear: (v) => {
    noise(v, { dur: 0.03, vol: 0.9, filter: 'bandpass', from: 1900, q: 2 });
    tone(v, { type: 'square', from: 190, to: 120, dur: 0.06, vol: 0.3, at: 0.02 });
    noise(v, { dur: 0.05, vol: 1, filter: 'bandpass', from: 1100, q: 1.5, at: 0.05 });
  },
  /** Touching another car. */
  scrape: (v) => {
    thud(v, 0.45);
    noise(v, { dur: 0.25, vol: 0.28, filter: 'bandpass', from: 3400, to: 1700, q: 3, at: 0.02 });
  },
  bump: (v) => {
    thud(v, 0.6);
    thud(v, 0.3, 0.36);
  },
  spin: (v) => {
    thud(v, 0.7);
    crunch(v, 0.4);
  },
  /** The big one: the hit, then three landings in time with the hops of the car (CRASH.bounces). */
  roll: (v) => {
    bang(v, 0.75);
    crunch(v, 0.6);
    for (const [at, vol] of [[0.77, 0.7], [1.3, 0.45], [1.63, 0.25]]) {
      thud(v, vol, at);
      crunch(v, vol * 0.6, at);
    }
    clank(v, 0.12, 1.95);
    clank(v, 0.08, 2.2);
  },

  /** Enter on the title: a game begins. */
  begin: (v) => jingle(v, 'bell', 0.075, 0.16, [[79, 1], [84, 1], [88, 1], [[91, 96], 4]]),
  /** Tuning the radio to another station. */
  tune: (v) => {
    noise(v, { dur: 0.16, vol: 0.3, filter: 'bandpass', from: 900, to: 3600, q: 2.5 });
    tone(v, { type: 'sine', from: 2400, to: 700, dur: 0.12, vol: 0.05 });
  },
  /** Taking a song or a letter. */
  pick: (v) => {
    tone(v, { type: 'square', from: 784, dur: 0.07, vol: 0.16 });
    tone(v, { type: 'square', from: 1175, dur: 0.14, vol: 0.16, at: 0.07 });
  },
  /** Moving to another letter, or past a stage on the map. */
  tick: (v) => tone(v, { type: 'square', from: 1320, dur: 0.035, vol: 0.1 }),

  /** A light of the start signals, and the last one. */
  signal: (v) => tone(v, { type: 'square', from: 523, dur: 0.32, vol: 0.24 }),
  go: (v) => tone(v, { type: 'square', from: 1047, dur: 0.75, vol: 0.24 }),

  checkpoint: (v) => {
    jingle(v, 'brass', 0.1, 0.12, [[[67, 71], 1], [[69, 72], 1], [[71, 74], 2], [[74, 79], 1], [[76, 81], 1], [[79, 83, 86], 5]]);
    jingle(v, 'bell', 0.1, 0.12, [[null, 6], [91, 1], [95, 1], [98, 4]]);
    for (const at of [0, 0.1, 0.2]) DRUMS.timbale(later(v, at), 0.8);
    DRUMS.crash(later(v, 0.6), 0.9);
  },
  /** One per second when time is short. */
  lowTime: (v) => {
    tone(v, { type: 'square', from: 1319, dur: 0.07, vol: 0.27 });
    tone(v, { type: 'square', from: 1319, dur: 0.07, vol: 0.27, at: 0.12 });
  },
  timeUp: (v) => {
    tone(v, { type: 'square', from: 440, to: 415, dur: 0.9, vol: 0.2 });
    tone(v, { type: 'square', from: 466, to: 440, dur: 0.9, vol: 0.2 });
  },
  gameOver: (v) => {
    jingle(v, 'ePiano', 0.26, 0.12, [[[72, 76], 1], [[71, 74], 1], [[67, 71], 2], [[65, 69], 1], [[64, 67], 1], [[60, 64, 67, 71], 5]]);
    jingle(v, 'fretless', 0.26, 0.2, [[41, 2], [40, 2], [38, 2], [36, 5]]);
  },

  goal: (v) => {
    const chords: Tune = [[[67, 72, 76], 2], [[67, 72, 76], 1], [[67, 72, 76], 1], [[69, 74, 77], 2], [[71, 74, 79], 2], [[72, 76, 79, 84], 8]];
    jingle(v, 'brass', 0.11, 0.08, chords);
    jingle(v, 'slapBass', 0.11, 0.24, [[36, 2], [36, 2], [41, 2], [43, 2], [48, 8]]);
    DRUMS.crash(v, 1);
    for (const at of [0, 2, 3, 4, 6]) DRUMS.snare(later(v, at * 0.11), 0.8);
    DRUMS.crash(later(v, 0.88), 1);
  },
  /** Counting the time left. */
  bonus: (v) => tone(v, { type: 'square', from: 1568, dur: 0.035, vol: 0.24 }),
  bonusEnd: (v) => jingle(v, 'bell', 0.09, 0.2, [[84, 1], [88, 1], [91, 1], [96, 4]]),

  // The endings.
  rattle: (v) => {
    for (let i = 0; i < 15; i++) {
      clank(v, 0.05 + i * 0.006, i * 0.085 + (i % 3) * 0.012);
      noise(v, { dur: 0.05, vol: 0.12 + i * 0.01, filter: 'lowpass', from: 420, at: i * 0.085 });
    }
  },
  breakdown: (v) => {
    bang(v, 0.8);
    crunch(v, 0.6, 0.04);
    for (const [at, vol] of [[0.35, 0.2], [0.62, 0.16], [0.81, 0.12], [1.02, 0.1], [1.4, 0.16]]) clank(v, vol, at);
    noise(v, { dur: 1.8, vol: 0.16, filter: 'highpass', from: 3500, at: 0.5, attack: 0.1 });
  },
  clang: (v) => {
    clank(v, 0.22);
    clank(v, 0.12, 0.16);
    clank(v, 0.06, 0.27);
  },
  /** That did not go as planned. */
  oops: (v) => {
    for (const [i, note] of [58, 57, 56, 55].entries()) {
      const last = i === 3;
      const at = later(v, i * 0.34);
      fm(at, PATCHES.brass, mtof(note), last ? 1.1 : 0.27, 0.16);
      fm(at, PATCHES.brass, mtof(note - 12), last ? 1.1 : 0.27, 0.11);
    }
  },
  fanfare: (v) => {
    jingle(v, 'brass', 0.12, 0.09, [[[60, 65, 69], 2], [[60, 65, 69], 1], [[65, 69, 72], 3], [[62, 67, 71], 2], [[64, 67, 72, 76], 8]]);
    for (const at of [0, 2, 3, 6, 8]) DRUMS.tomLow(later(v, at * 0.12), 0.8);
    DRUMS.crash(later(v, 0.96), 0.9);
  },
  grandFanfare: (v) => {
    const tune: Tune = [
      [[62, 66, 69], 1], [[62, 66, 69], 1], [[62, 66, 69], 1], [[66, 69, 74], 3], [[64, 67, 71], 2], [[67, 71, 76], 2],
      [[66, 69, 74], 1], [[67, 71, 76], 1], [[69, 73, 79], 4], [[69, 74, 78, 81], 10],
    ];
    jingle(v, 'brass', 0.13, 0.085, tune);
    jingle(v, 'slapBass', 0.13, 0.3, [[38, 3], [35, 3], [40, 4], [45, 6], [38, 10]]);
    for (const at of [0, 1, 2, 3, 6, 8, 10, 11, 12, 13, 14, 15]) DRUMS.snare(later(v, at * 0.13), 0.55);
    for (const at of [3, 16]) DRUMS.crash(later(v, at * 0.13), 1);
  },
  poof: (v) => {
    noise(v, { dur: 0.7, vol: 0.45, filter: 'bandpass', from: 700, to: 2600, q: 0.8, attack: 0.03 });
    tone(v, { type: 'sine', from: 160, to: 60, dur: 0.3, vol: 0.4 });
  },
  /** Something very old wakes up. */
  spell: (v) => {
    for (const [i, note] of [64, 65, 68, 71, 72, 76, 77, 80].entries()) fm(later(v, i * 0.09), PATCHES.bell, mtof(note + 12), 0.5, 0.14);
  },
  zap: (v) => {
    tone(v, { type: 'sawtooth', from: 2400, to: 180, dur: 0.35, vol: 0.26 });
    noise(v, { dur: 0.6, vol: 0.7, filter: 'bandpass', from: 3000, to: 500, q: 0.9, at: 0.08 });
  },
  moo: (v) => {
    const { ctx } = v;
    // A rough low voice through a mouth that opens and closes.
    const osc = ctx.createOscillator();
    const mouth = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(128, v.t);
    osc.frequency.linearRampToValueAtTime(168, v.t + 0.35);
    osc.frequency.linearRampToValueAtTime(112, v.t + 1.25);
    mouth.type = 'bandpass';
    mouth.Q.value = 2.2;
    mouth.frequency.setValueAtTime(260, v.t);
    mouth.frequency.linearRampToValueAtTime(720, v.t + 0.5);
    mouth.frequency.linearRampToValueAtTime(330, v.t + 1.25);
    amp.gain.setValueAtTime(0, v.t);
    amp.gain.linearRampToValueAtTime(0.5, v.t + 0.15);
    amp.gain.setValueAtTime(0.5, v.t + 0.9);
    amp.gain.linearRampToValueAtTime(0, v.t + 1.3);
    osc.connect(mouth).connect(amp).connect(v.out);
    osc.start(v.t);
    osc.stop(v.t + 1.35);
  },
  firework: (v) => {
    noise(v, { dur: 0.5, vol: 0.35, filter: 'lowpass', from: 1500, to: 120 });
    tone(v, { type: 'sine', from: 95, to: 42, dur: 0.3, vol: 0.4 });
    for (let i = 0; i < 9; i++) noise(v, { dur: 0.025, vol: 0.25, filter: 'highpass', from: 4200, at: 0.22 + i * 0.055 + (i % 3) * 0.013 });
  },
  cork: (v) => {
    tone(v, { type: 'sine', from: 380, to: 900, dur: 0.06, vol: 0.45 });
    noise(v, { dur: 1.3, vol: 0.14, filter: 'highpass', from: 5000, at: 0.05, attack: 0.03 });
  },
} as const satisfies Record<string, (v: Voice) => void>;

export type SoundName = keyof typeof SFX;
