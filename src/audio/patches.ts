import type { OperatorPair, Patch } from './synth';

/** Shorthand: carrier [ratio, level, attack, decay, sustain], modulator [ratio, index, attack, decay, sustain]. */
type Row = readonly [number, number, number, number, number];
const pair = ([ratio, level, attack, decay, sustain]: Row, [mr, index, ma, md, ms]: Row): OperatorPair => ({
  ratio, level, attack, decay, sustain,
  mod: { ratio: mr, index, attack: ma, decay: md, sustain: ms },
});

/** The band. All sounds are our own settings. */
export const PATCHES = {
  /** Electric piano: a round body with a tine on top. */
  ePiano: {
    pairs: [
      pair([1, 0.8, 0.002, 1.4, 0.15], [1, 1.3, 0.001, 0.5, 0.25]),
      pair([1, 0.3, 0.001, 0.5, 0], [14, 0.35, 0.001, 0.12, 0]),
    ],
    release: 0.18,
  },
  /** Hard, bright piano for riffs. */
  piano: {
    pairs: [
      pair([1, 0.7, 0.001, 0.9, 0.1], [1, 2.4, 0.001, 0.3, 0.2]),
      pair([2, 0.3, 0.001, 0.4, 0], [3, 1.1, 0.001, 0.1, 0]),
    ],
    release: 0.1,
  },
  slapBass: {
    pairs: [
      pair([1, 0.9, 0.002, 0.7, 0.35], [1, 3, 0.001, 0.14, 0.2]),
      pair([1, 0.35, 0.001, 0.12, 0], [4, 2.6, 0.001, 0.05, 0]),
    ],
    release: 0.05,
  },
  /** The same string, pulled: for octaves. */
  popBass: {
    pairs: [
      pair([1, 0.8, 0.001, 0.3, 0.12], [2, 3.4, 0.001, 0.09, 0.15]),
      pair([3, 0.22, 0.001, 0.07, 0], [5, 2.2, 0.001, 0.04, 0]),
    ],
    release: 0.04,
  },
  fretless: {
    pairs: [
      pair([1, 1, 0.02, 1.2, 0.55], [1, 0.9, 0.03, 0.4, 0.45]),
      pair([2, 0.15, 0.03, 0.6, 0.3], [1, 0.5, 0.02, 0.3, 0.3]),
    ],
    release: 0.12,
    vibrato: { rate: 5, depth: 9 },
  },
  brass: {
    pairs: [
      pair([1, 0.55, 0.03, 0.3, 0.8], [1, 2.3, 0.05, 0.25, 0.65]),
      pair([1.004, 0.4, 0.035, 0.3, 0.8], [1.004, 1.9, 0.06, 0.25, 0.6]),
    ],
    release: 0.09,
    vibrato: { rate: 5.5, depth: 11 },
  },
  flute: {
    pairs: [
      pair([1, 0.85, 0.045, 0.3, 0.85], [1, 0.45, 0.02, 0.2, 0.55]),
      pair([2, 0.13, 0.05, 0.3, 0.6], [1, 0.9, 0.01, 0.06, 0.1]),
    ],
    release: 0.12,
    vibrato: { rate: 5, depth: 16 },
  },
  /** Steel pan. */
  steel: {
    pairs: [
      pair([1, 0.75, 0.002, 0.6, 0.12], [2, 1.5, 0.001, 0.18, 0.1]),
      pair([2.005, 0.32, 0.004, 0.4, 0.05], [3, 0.8, 0.001, 0.1, 0]),
    ],
    release: 0.2,
  },
  /** Singing synth lead. */
  lead: {
    pairs: [
      pair([1, 0.55, 0.012, 0.4, 0.75], [2, 1.6, 0.01, 0.35, 0.6]),
      pair([1.005, 0.4, 0.015, 0.4, 0.75], [1, 1.7, 0.01, 0.4, 0.6]),
    ],
    release: 0.1,
    vibrato: { rate: 5.8, depth: 20 },
  },
  marimba: {
    pairs: [
      pair([1, 0.9, 0.001, 0.4, 0], [4, 0.9, 0.001, 0.05, 0]),
      pair([4, 0.2, 0.001, 0.1, 0], [3, 0.4, 0.001, 0.04, 0]),
    ],
    release: 0.12,
  },
  guitar: {
    pairs: [
      pair([1, 0.8, 0.002, 0.5, 0.1], [3, 1.2, 0.001, 0.1, 0.12]),
      pair([1.003, 0.35, 0.002, 0.5, 0.1], [1, 1.4, 0.001, 0.25, 0.2]),
    ],
    release: 0.06,
  },
  bell: {
    pairs: [
      pair([1, 0.7, 0.002, 1.6, 0], [3.5, 1.4, 0.001, 0.9, 0.1]),
      pair([2, 0.2, 0.002, 0.9, 0], [7, 0.6, 0.001, 0.3, 0]),
    ],
    release: 0.6,
  },
  strings: {
    pairs: [
      pair([0.997, 0.5, 0.28, 0.6, 0.85], [1, 1, 0.3, 0.8, 0.7]),
      pair([1.003, 0.5, 0.33, 0.6, 0.85], [2, 0.5, 0.3, 0.8, 0.7]),
    ],
    release: 0.5,
    vibrato: { rate: 4.6, depth: 7 },
  },
} as const satisfies Record<string, Patch>;

export type PatchName = keyof typeof PATCHES;
