import type { Groove, Part, Section, SongDef } from '../song';

/** For the high score screen: the evening after the drive. Slow and a little sad, in C. */

const FLUTE: Part = { patch: 'flute', vol: 0.22, pan: 0.1, echo: 0.4 };
const STRINGS: Part = { patch: 'strings', vol: 0.24, pan: 0.05, echo: 0.3 };

const SOFT: Groove = {
  rim: '....x.......x...',
  kick: 'x.........x.....',
  shaker: 'o.o.o.o.o.o.o.o.',
};
const BRUSHED: Groove = { ...SOFT, ride: 'x...x.x.x...x.x.', kick: 'x......xx.......' };

const ROLL = '0.1.2.3.4.3.2.1.';
const BASS = '1-------5---8---';

const A_HEAD = 'r:4 e5:4 g5:6 e5 | d5:12 b4:4 | r:4 c5:4 e5:6 d5 | c5:8 a4:8 |';
const A1: Section = {
  chords: 'Cmaj9 | Em7 | Am9 | Fmaj9 | Dm9 | G9sus | Cmaj9 | G9sus',
  lead: `${A_HEAD} r:4 f5:4 e5:4 d5:4 | c5:6 d5 a4:8 | b4:4 g4:12 | r:16`,
  comp: ROLL,
  bass: BASS,
  pad: true,
};
const A2: Section = {
  ...A1,
  chords: 'Cmaj9 | Em7 | Am9 | Fmaj9 | Dm9 | G13 | Cmaj9 | Cmaj9',
  lead: `${A_HEAD} r:4 a5:4 g5:4 f5:4 | e5:6 d5 b4:8 | d5:4 c5:12 | r:16`,
  drums: SOFT,
};
const B: Section = {
  chords: 'Fmaj9 | Em7 | Dm9 | Cmaj9 | Fmaj9 | Em7 A7b9 | Dm9 | G9sus',
  lead: `
    a5:8 g5:4 e5:4 | g5:12 d5:4 | f5:8 e5:4 c5:4 | e5:12 r:4 |
    r:4 c5:4 e5:4 a5:4 | g5:6 e5 c#5:4 bb4:4 | a4:4 d5:4 f5:8 | e5:4 d5:4 c5:8`,
  voice: FLUTE,
  comp: ROLL,
  bass: '1-----5-8---5---',
  drums: BRUSHED,
  pad: true,
};
const REST: Section = { chords: 'Fmaj9 | G9sus | Em7 | Am9', comp: ROLL, bass: BASS, pad: true };

export const NAMES_IN_THE_SAND: SongDef = {
  title: 'NAMES IN THE SAND',
  bpm: 76,
  compFrom: 57,
  band: {
    lead: { patch: 'bell', vol: 0.42, pan: 0.05, echo: 0.4 },
    comp: { patch: 'ePiano', vol: 0.13, pan: -0.15, echo: 0.2 },
    bass: { patch: 'fretless', vol: 0.25 },
    pad: { patch: 'strings', vol: 0.045 },
  },
  drumVol: 0.85,
  sections: [REST, A1, A2, B, { ...A2, voice: STRINGS }, REST, { ...A1, voice: FLUTE, drums: SOFT }, { ...B, voice: undefined, harmony: true }, A2],
  loopTo: 1,
};
