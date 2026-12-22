import { noise, tone, type Voice } from './synth';

export type DrumName =
  | 'kick' | 'snare' | 'rim' | 'clap' | 'hat' | 'openHat' | 'crash' | 'ride'
  | 'tomHigh' | 'tomLow' | 'congaHigh' | 'congaLow' | 'congaSlap' | 'timbale' | 'cowbell' | 'shaker' | 'clave';

const skin = (v: Voice, from: number, to: number, dur: number, vol: number) => tone(v, { type: 'sine', from, to, dur, vol });

/** Synthesized drums and percussion. `a` is the strength of the hit, 0 to 1. */
export const DRUMS: Record<DrumName, (v: Voice, a: number) => void> = {
  kick: (v, a) => {
    skin(v, 165, 46, 0.22, 0.95 * a);
    noise(v, { dur: 0.018, vol: 0.3 * a, filter: 'lowpass', from: 3500 });
  },
  snare: (v, a) => {
    noise(v, { dur: 0.17, vol: 0.5 * a, filter: 'highpass', from: 1500 });
    tone(v, { type: 'triangle', from: 235, to: 170, dur: 0.11, vol: 0.45 * a });
  },
  rim: (v, a) => {
    tone(v, { type: 'triangle', from: 1750, to: 1500, dur: 0.035, vol: 0.4 * a });
    noise(v, { dur: 0.02, vol: 0.25 * a, filter: 'bandpass', from: 2600, q: 3 });
  },
  clap: (v, a) => {
    for (const at of [0, 0.011, 0.023]) noise(v, { dur: at === 0.023 ? 0.15 : 0.02, vol: 0.45 * a, filter: 'bandpass', from: 1300, q: 1.4, at });
  },
  hat: (v, a) => noise(v, { dur: 0.045, vol: 0.24 * a, filter: 'highpass', from: 8000 }),
  openHat: (v, a) => noise(v, { dur: 0.26, vol: 0.22 * a, filter: 'highpass', from: 7200 }),
  crash: (v, a) => {
    noise(v, { dur: 1.5, vol: 0.3 * a, filter: 'highpass', from: 4200 });
    noise(v, { dur: 0.7, vol: 0.18 * a, filter: 'bandpass', from: 6200, q: 2 });
  },
  ride: (v, a) => {
    noise(v, { dur: 0.3, vol: 0.1 * a, filter: 'highpass', from: 9000 });
    tone(v, { type: 'square', from: 5230, dur: 0.12, vol: 0.022 * a });
  },
  tomHigh: (v, a) => skin(v, 260, 150, 0.24, 0.65 * a),
  tomLow: (v, a) => skin(v, 170, 90, 0.3, 0.75 * a),
  congaHigh: (v, a) => {
    skin(v, 345, 318, 0.17, 0.42 * a);
    noise(v, { dur: 0.012, vol: 0.14 * a, filter: 'bandpass', from: 1800, q: 2 });
  },
  congaLow: (v, a) => {
    skin(v, 232, 212, 0.24, 0.5 * a);
    noise(v, { dur: 0.012, vol: 0.12 * a, filter: 'bandpass', from: 1300, q: 2 });
  },
  congaSlap: (v, a) => {
    skin(v, 420, 380, 0.05, 0.3 * a);
    noise(v, { dur: 0.05, vol: 0.38 * a, filter: 'bandpass', from: 2300, q: 1.6 });
  },
  timbale: (v, a) => {
    tone(v, { type: 'triangle', from: 530, to: 470, dur: 0.17, vol: 0.36 * a });
    tone(v, { type: 'sine', from: 1130, to: 1060, dur: 0.12, vol: 0.13 * a });
    noise(v, { dur: 0.03, vol: 0.2 * a, filter: 'highpass', from: 3000 });
  },
  cowbell: (v, a) => {
    tone(v, { type: 'square', from: 562, dur: 0.13, vol: 0.09 * a });
    tone(v, { type: 'square', from: 845, dur: 0.16, vol: 0.09 * a });
  },
  shaker: (v, a) => noise(v, { dur: 0.055, vol: 0.13 * a, filter: 'bandpass', from: 6200, q: 1, attack: 0.014 }),
  clave: (v, a) => tone(v, { type: 'sine', from: 2480, dur: 0.05, vol: 0.32 * a }),
};
