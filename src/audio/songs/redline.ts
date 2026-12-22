import type { Groove, Part, Section, SongDef } from '../song';

/** The energetic one: brass riffs and piano over a fast rumba rock beat in A minor. */

const LEAD: Part = { patch: 'lead', vol: 0.28, pan: 0.05, echo: 0.3 };
const PIANO: Part = { patch: 'piano', vol: 0.33, pan: 0.1, echo: 0.2 };

const DRIVE: Groove = {
  kick: 'X...x..xX...x...',
  snare: '....X.......X...',
  hat: 'x.xox.xox.xox.xo',
  cowbell: 'x..x..x...x.x...',
  congaLow: '......x.......xx',
};
const CHORUS: Groove = {
  kick: 'X..xX...X..xX..x',
  snare: '....X..o....X..o',
  openHat: '..x...x...x...x.',
  hat: 'x...x...x...x...',
  cowbell: 'x...x...x...x...',
  congaHigh: '.xx....x.xx....x',
};
const RUMBA: Groove = {
  kick: 'X..x..x.X..x..x.',
  clave: 'X..X...X..X.X...',
  congaHigh: 'x.x...xxx.x...xx',
  congaLow: '......x.......x.',
  congaSlap: '...x....x..x....',
  timbale: 'x.xx.xx.x.xx.xx.',
  hat: '..x...x...x...x.',
};
const FILL: Groove = {
  kick: 'X...X...X...X...',
  snare: 'x..xx..xx.xxXXXX',
  timbale: '..x...x.........',
  tomLow: '..........x...x.',
};

const RIFF_HEAD = `
  a4 c5 r e5:3 d5:3 c5:4 | d5 c5 a4 r f#5:3 e5:3 d5 | r a5 g5 e5:3 d5:3 c5 a4 | c5:3 d5:3 f#5:4 e5:6 |
  r a5:4 c6:4 a5 g5 e5 | d5:3 e5:3 g5:4 b5:6 |`;
const MONTUNO = '3.1.2.13.1.2.13.';
const BASS = '1.1.8.1.5.8.7.a.';

const R1: Section = {
  chords: 'Am7 | D9 | Am7 | D9 | Fmaj7 | G13 | Am7 | E7b9',
  lead: `${RIFF_HEAD} a5:3 g5:3 e5 d5 c5 d5 e5 | g#5:3 f5:3 d5 b4:4 e5:4`,
  harmony: true,
  comp: MONTUNO,
  bass: BASS,
  drums: DRIVE,
  crash: true,
};
const R2: Section = {
  ...R1,
  chords: 'Am7 | D9 | Am7 | D9 | Fmaj7 | G13 | Am7 E7b9 | Am9',
  lead: `${RIFF_HEAD} a5:3 g5:3 e5 g#5:3 b5:3 d6 | c6:3 b5:3 a5:10`,
  fill: FILL,
  crash: false,
};
const B_HEAD = `
  e5:6 g5 a5:8 | b5:3 a5:3 g5 d5:8 | r e5 g5 b5:4 d6:6 | c6:3 b5:3 g5:10 | f5:6 a5 c6:8 |`;
const B1: Section = {
  chords: 'Fmaj9 | G13 | Em7 | Am9 | Dm9 | G13 | Cmaj9 | E7b9',
  lead: `${B_HEAD} b5:3 a5:3 f5 e5:4 f5:4 | g5:3 e5:3 d5 b5:8 | g#5:3 f5:3 e5 d5:4 b4:4`,
  voice: LEAD,
  comp: 'X..X..X..X..X.X.',
  bass: '1.1.1.8.1.1.5.a.',
  drums: CHORUS,
  pad: true,
  crash: true,
};
const B2: Section = {
  ...B1,
  chords: 'Fmaj9 | G13 | Em7 | Am9 | Dm9 | E7b9 | Am9 | Am9',
  lead: `${B_HEAD} b5:3 g#5:3 f5 e5:4 d5:4 | c5:3 e5:3 a5:10 | r:4 g5 a5 c6 b5 g5:4`,
  harmony: true,
  fill: FILL,
  crash: false,
};
const CYCLE = 'Am7 | D9 | Gmaj9 | Cmaj9 | F#m7b5 | B7b9 | Em9 | E7b9';
const S1: Section = {
  chords: CYCLE,
  lead: `
    e5:1 g5:1 a5 r c6 b5 a5 g5 e5 | f#5 a5 r c6 b5 a5 f#5:4 | g5 b5 r d6 c6:1 b5:1 a5 f#5:4 | e5 g5 b5:3 a5:3 g5 e5:4 |
    c6 a5 e5 c5 r e5 a5:4 | a5 f#5 d#5 c5 r b4 d#5:4 | g5 f#5 e5 b4 d5:3 e5:3 g5 | g#5:3 b5:3 d6:4 b5 g#5 f5`,
  voice: LEAD,
  comp: 'x..x..x...x.x...',
  bass: '1-.15-8.1-.15-a.',
  drums: DRIVE,
  crash: true,
};
const S2: Section = {
  ...S1,
  lead: `
    a4 c5 e5 g5 e5 c5 r:4 | r d5 f#5 a5 c6:3 a5:3 f#5 | b5:6 a5 g5:4 d5:4 | r e5 g5 b5 d6:4 b5:4 |
    a5:3 c6:3 a5 f#5:3 e5:3 c5 | b4 d#5 f#5 a5 b5:4 a5:4 | g5:8 r e5 f#5 g5 | f5:3 e5:3 d5 b4:4 g#4:4`,
  voice: PIANO,
  drums: RUMBA,
  crash: false,
};
const BREAK: Section = {
  chords: 'Am7 | Am7 | D9 | D9 | Am7 | Am7 | E7b9 | E7b9',
  comp: MONTUNO,
  drums: RUMBA,
  bass: '1..1..8...5.7.a.',
  fill: FILL,
  crash: true,
};

export const REDLINE_RUMBA: SongDef = {
  title: 'REDLINE RUMBA',
  bpm: 154,
  compFrom: 60,
  band: {
    lead: { patch: 'brass', vol: 0.17, pan: 0, echo: 0.15 },
    comp: { patch: 'piano', vol: 0.12, pan: -0.25 },
    bass: { patch: 'slapBass', vol: 0.28 },
    pad: { patch: 'strings', vol: 0.032, pan: 0.2 },
  },
  drumVol: 0.6,
  sections: [
    { ...BREAK, bass: undefined, crash: false },
    R1, R2, B1, B2, S1, S2, R1, R2, BREAK,
    { ...B1, harmony: true }, B2, { ...S2, voice: LEAD }, { ...S1, voice: PIANO, drums: RUMBA }, R2, BREAK,
  ],
  loopTo: 1,
};
