import type { Groove, Part, Section, SongDef } from '../song';

/** The relaxed one: an easy bossa in F for flute and steel pan, with a Dorian middle part. */

const STEEL: Part = { patch: 'steel', vol: 0.36, pan: 0.2, echo: 0.3 };
const MARIMBA: Part = { patch: 'marimba', vol: 0.48, pan: -0.15, echo: 0.3 };

const LIGHT: Groove = {
  shaker: 'xoXoxoXoxoXoxoXo',
  rim: '..X..X....X..X..',
  kick: 'x.....x.x.....x.',
};
const FULL: Groove = {
  ...LIGHT,
  rim: 'X..X..X...X..X..',
  hat: '..x...x...x...x.',
  congaLow: '......x.......xx',
  congaHigh: '..x.......x.....',
  congaSlap: '....x.......x...',
};
const MIDDLE: Groove = {
  ride: 'x.x.x.x.x.x.x.x.',
  snare: '....x..o....x..o',
  kick: 'X..x..x.X.x...x.',
  congaHigh: '..x...x...x...xx',
  shaker: 'xoXoxoXoxoXoxoXo',
};
const FILL: Groove = {
  shaker: 'xoXoxoXoxoXoxoXo',
  kick: 'x.....x.x.......',
  timbale: '........x.xxX.X.',
  tomLow: '..............xX',
};

const BASS = '1--.5-8.1--.5-a-';
const COMP = 'x..x..x...x..x..';

const A_HEAD = `
  r:2 c5 a4 c5:3 d5:3 c5:4 | a4:6 r:2 f4 g4 a4:4 | bb4:3 a4:3 g4:4 d5:6 | c5:3 bb4:3 a4:2 g4:8 |`;

const A1: Section = {
  chords: 'Fmaj9 | Dm9 | Gm9 | C13 | Am7 | Dm9 | Gm9 | C9sus',
  lead: `${A_HEAD} r:2 g4 c5 e5:3 d5:3 c5:4 | f5:6 r:2 e5 d5 c5:4 | d5:3 c5:3 bb4:4 a4:2 g4:4 | f4:3 g4:3 c5:10`,
  comp: COMP,
  bass: BASS,
  drums: LIGHT,
};
const A2: Section = {
  chords: 'Fmaj9 | Dm9 | Gm9 | C13 | Am7 | D7b9 | Gm9 C13 | Fmaj9',
  lead: `${A_HEAD} r:2 c5 e5 g5:3 e5:3 c5:4 | eb5:3 d5:3 c5:2 a4:8 | bb4:3 d5:3 f5:2 e5:3 d5:3 bb4:2 | c5:3 a4:3 g4:10`,
  comp: COMP,
  bass: BASS,
  drums: LIGHT,
  fill: FILL,
};
const B: Section = {
  chords: 'Bbmaj9 | Am7 | Gm9 | Fmaj9 | Bbmaj9 | Am7 D7b9 | Gm9 | C9sus',
  lead: `
    d5:4 f5:4 a5:6 g5:2 | g5:3 e5:3 c5:10 | r:2 bb4 d5 f5:4 a5:6 | g5:3 e5:3 c5:10 |
    r:2 d5 f5 a5:3 bb5:3 a5:4 | g5:6 e5:2 f#5:3 eb5:3 c5:2 | d5:8 bb4:3 c5:3 d5:2 | c5:3 d5:3 f5:4 g5:6`,
  voice: STEEL,
  harmony: true,
  comp: 'X..x....x..x..x.',
  bass: '1--.5-8.1-.15-a-',
  drums: FULL,
  fill: FILL,
  pad: true,
  crash: true,
};
const C1: Section = {
  chords: 'Dm9 | G13 | Dm9 | G13 | Bbmaj9 | C13 | Am7 | D7b9',
  lead: `
    d5 f5 r a5 g5 f5 e5 c5 | d5:3 b4:3 g4:4 a4 b4:4 | r a4 d5 e5 f5:3 e5:3 d5 | e5:6 d5 b4:8 |
    f5:3 d5:3 bb4 a4 bb4 d5:4 | e5:3 g5:3 a5 g5:8 | e5 g5 r c6 b5 g5 e5:4 | f#5:3 eb5:3 d5 c5:8`,
  voice: MARIMBA,
  comp: '..x...x..x....x.',
  bass: '1-.1..8.1-5-7-a-',
  drums: MIDDLE,
  crash: true,
};
const C2: Section = {
  ...C1,
  lead: `
    a5:1 g5:1 f5 d5 r c5 d5 f5:4 | e5 d5 b4 g4 r b4 d5:4 | f5 e5 d5 c5 a4:3 c5:3 d5 | b4:4 r d5 e5 f5 g5:4 |
    a5:6 f5 d5:4 c5:4 | bb4 d5 e5 g5 bb5:3 a5:3 g5 | e5:8 r g5 a5 c6 | a5:3 f#5:3 eb5 c5:4 d5:4`,
  pad: true,
  fill: FILL,
  crash: false,
};

const lively = (s: Section): Section => ({ ...s, drums: FULL });

export const COCONUT_AVENUE: SongDef = {
  title: 'COCONUT AVENUE',
  bpm: 108,
  compFrom: 56,
  band: {
    lead: { patch: 'flute', vol: 0.23, pan: 0.05, echo: 0.3 },
    comp: { patch: 'ePiano', vol: 0.1, pan: -0.25, echo: 0.1 },
    bass: { patch: 'fretless', vol: 0.28 },
    pad: { patch: 'strings', vol: 0.035, pan: 0.15 },
  },
  drumVol: 0.85,
  sections: [
    { chords: 'Gm9 | C13 | Fmaj9 | Dm9 | Gm9 | C13 | Fmaj9 | Fmaj9', comp: COMP, bass: BASS, drums: LIGHT, fill: FILL },
    A1, A2, lively(A1), lively(A2), B, { ...B, voice: undefined, crash: false },
    C1, C2,
    { ...lively(A1), voice: STEEL, crash: true }, lively(A2), B, { ...A2, voice: MARIMBA, drums: FULL },
  ],
  loopTo: 1,
};
