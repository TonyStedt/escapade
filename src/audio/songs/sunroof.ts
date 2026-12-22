import type { Groove, Part, Section, SongDef } from '../song';

/** The bright, melodic one: a samba in D with a wide open chorus and a detour through F. */

const FLUTE: Part = { patch: 'flute', vol: 0.24, pan: 0.1, echo: 0.35 };
const LEAD: Part = { patch: 'lead', vol: 0.27, pan: 0.05, echo: 0.3 };
const PIANO: Part = { patch: 'piano', vol: 0.34, pan: -0.1, echo: 0.2 };

const VERSE: Groove = {
  kick: 'X..xX..xX..xX..x',
  snare: '....X.......X..o',
  hat: 'xoXoxoXoxoXoxoXo',
  congaHigh: '..x....x..x....x',
  congaLow: '......x.......x.',
};
const CHORUS: Groove = {
  kick: 'X..xX..xX..xX..x',
  snare: '....X..o.o..X..o',
  hat: 'xoxoxoxoxoxoxoxo',
  openHat: '..x...x...x...x.',
  cowbell: 'x...x...x...x...',
  timbale: '.......x.......x',
};
const HALF: Groove = {
  kick: 'X.....x...x.....',
  rim: '........X.....x.',
  ride: 'x...x...x...x...',
  shaker: 'xoXoxoXoxoXoxoXo',
};
const STREET: Groove = {
  kick: 'X...X...X...X...',
  congaHigh: '..x...xx..x...xx',
  congaLow: '...x......x..x..',
  congaSlap: 'x...x...x...x...',
  cowbell: 'x.x..x.x.x.x..x.',
  timbale: '....x..x....x.x.',
  shaker: 'xoXoxoXoxoXoxoXo',
};
const FILL: Groove = {
  kick: 'X..xX..xX...X...',
  snare: '....X...x.xxX.xx',
  timbale: '......xx.x......',
  tomLow: '..............xX',
};

const COMP = 'x..x..x..x..x.x.';
const BASS = '1-.81-.5';

const A_HEAD = `
  f#5:3 e5:3 d5 a4:4 d5:4 | c#5:3 d5:3 f#5:6 r:4 | g5:3 f#5:3 e5 b4:4 e5:4 | f#5:3 e5:3 c#5:6 r:4 |
  a5:3 f#5:3 d5 e5:4 f#5:4 | e5:3 c#5:3 e5 d#5:4 f#5:4 |`;

const A1: Section = {
  chords: 'Dmaj9 | Bm9 | Em9 | A13 | Dmaj9 | F#m7 B7b9 | Em9 | A9sus',
  lead: `${A_HEAD} g5:6 f#5 e5:4 d5:4 | e5:3 d5:3 b4 a4:8`,
  comp: COMP,
  bass: BASS,
  drums: VERSE,
  crash: true,
};
const A2: Section = {
  ...A1,
  chords: 'Dmaj9 | Bm9 | Em9 | A13 | Dmaj9 | F#m7 B7b9 | Em9 A13 | Dmaj9',
  lead: `${A_HEAD} g5:3 f#5:3 e5 c#5:3 b4:3 a4 | d5:6 r a4 b4 d5:4`,
  fill: FILL,
  crash: false,
};
const B_HEAD = `
  b5:8 a5:3 g5:3 f#5 | g5:3 f#5:3 e5:10 | r e5 f#5 a5:4 c#6:6 | b5:3 a5:3 f#5:10 |
  g5:4 b5:4 a5:3 g5:3 f#5 | e5:3 f#5:3 a5:10 |`;
const B1: Section = {
  chords: 'Gmaj9 | A13 | F#m7 | Bm9 | Em9 | F#m7 | Gmaj9 | A9sus',
  lead: `${B_HEAD} b5:3 a5:3 g5 f#5:4 d5:4 | e5:3 f#5:3 g5 a5:8`,
  voice: LEAD,
  harmony: true,
  comp: 'X..x..x.X..x..x.',
  bass: '1.81..815.81..a.',
  drums: CHORUS,
  pad: true,
  crash: true,
};
const B2: Section = {
  ...B1,
  chords: 'Gmaj9 | A13 | F#m7 | Bm9 | Em9 | F#m7 | Gmaj9 A13 | Dmaj9',
  lead: `${B_HEAD} b5:3 d6:3 b5 a5:3 g5:3 e5 | f#5:6 e5 d5:8`,
  fill: FILL,
  crash: false,
};
const C: Section = {
  chords: 'Bbmaj9 | C13 | Am7 | Dm9 | Bbmaj9 | C13 | Gmaj9 | A9sus',
  lead: `
    d5:6 f5 a5:8 | g5:6 e5 d5:3 e5:3 g5 | e5:6 c5 g5:8 | f5:3 e5:3 d5 a4:8 |
    bb4:4 d5:4 f5:3 a5:5 | g5:3 a5:3 bb5 a5:4 g5:4 | f#5:6 d5 b5:8 | a5:3 g5:3 e5 d5:4 e5:4`,
  voice: FLUTE,
  comp: '0.1.2.3.4.3.2.1.',
  bass: '1-----5-8---5-a-',
  drums: HALF,
  fill: FILL,
  pad: true,
  crash: true,
};
const SOLO: Section = {
  chords: 'Em9 | A13 | Em9 | A13 | Em9 | A13 | Em9 | A13',
  lead: `
    e5 g5 r b5 a5 g5 e5 d5 | c#5 e5 r f#5 g5 e5 c#5:4 | b4 e5 r g5 f#5:3 e5:3 d5 | c#5:3 b4:3 a4:4 r:6 |
    d6 b5 g5 e5 r g5 b5:4 | a5 f#5 e5 c#5 r e5 f#5:4 | g5:1 a5:1 b5 r a5 g5 f#5 e5:4 | r:4 c#5 e5 g5 a5 b5:4`,
  voice: PIANO,
  comp: '..x..x....x..x..',
  bass: '1..81.5.1..87.a.',
  drums: STREET,
  crash: true,
};
/** Only the street band. */
const PARADE: Section = { chords: 'Em9 | A13 | Em9 | A13', bass: '1..81.5.1..87.a.', drums: STREET, fill: FILL };

export const SUNROOF_SAMBA: SongDef = {
  title: 'SUNROOF SAMBA',
  bpm: 132,
  compFrom: 57,
  band: {
    lead: { patch: 'steel', vol: 0.4, pan: 0.12, echo: 0.28 },
    comp: { patch: 'guitar', vol: 0.12, pan: -0.3 },
    bass: { patch: 'slapBass', vol: 0.28 },
    pad: { patch: 'strings', vol: 0.032, pan: 0.2 },
  },
  drumVol: 0.6,
  sections: [
    { chords: 'Gmaj9 | A13 | F#m7 | Bm9 | Em9 | A13 | Dmaj9 | Dmaj9', comp: COMP, bass: BASS, drums: VERSE, fill: FILL, crash: true },
    A1, A2, B1, B2,
    { ...A1, voice: FLUTE }, { ...A2, voice: FLUTE },
    SOLO, PARADE, C,
    B1, B2,
    { ...A1, harmony: true }, { ...A2, harmony: true },
    { ...SOLO, voice: LEAD }, PARADE,
  ],
  loopTo: 1,
};
