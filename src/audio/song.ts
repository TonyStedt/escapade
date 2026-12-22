import type { DrumName } from './drums';
import type { PatchName } from './patches';

/**
 * Songs are written as text and compiled to a list of notes. Time is counted in
 * steps: 16 to a bar.
 *
 * Melody   'e5:6 r:2 f#5 g5:4 | ...'  note, octave, and length in steps (2 if left out).
 *          r is a rest, ~ makes the note before it longer. Every bar must add up to 16.
 * Chords   'Am9 | Dm9 G13 | ...'  one or more to a bar, sharing it equally.
 * Rhythm   'X..x..o.' one character per step: X loud, x normal, o soft, . nothing. In a
 *          comping pattern, digits play single notes of the chord, lowest first.
 * Bass     like a rhythm, but with notes of the chord: 1 root, 3, 5, 6, 7, 8 octave, and
 *          a for the note just below the next root. - holds the note before.
 */
export const STEPS = 16;

export interface Part {
  patch: PatchName;
  vol: number;
  /** -1 to 1. */
  pan?: number;
  /** Share sent to the echo. */
  echo?: number;
}

export type Groove = Partial<Record<DrumName, string>>;

export interface Section {
  chords: string;
  lead?: string;
  comp?: string;
  bass?: string;
  drums?: Groove;
  /** Drums of the last bar. */
  fill?: Groove;
  /** Hold the chords on the pad. */
  pad?: boolean;
  /** A second voice under the melody, on notes of the chord. */
  harmony?: boolean;
  /** Start with a crash cymbal. */
  crash?: boolean;
  /** Play the melody on another instrument. */
  voice?: Part;
}

export interface SongDef {
  title: string;
  bpm: number;
  /** Lowest note of the comping chords, as a MIDI number. They are folded into the octave above it. */
  compFrom: number;
  band: Record<'lead' | 'comp' | 'bass' | 'pad', Part>;
  drumVol: number;
  sections: readonly Section[];
  /** Section to go back to at the end, skipping the introduction. */
  loopTo: number;
}

/** One note, or one drum hit. */
export type Note = { step: number; part: Part; midi: number; steps: number; vol: number } | { step: number; drum: DrumName; vol: number };

export interface Song {
  title: string;
  /** Seconds per step. */
  stepTime: number;
  /** In order of time. */
  notes: readonly Note[];
  /** Length, and where to go back to, in steps. */
  end: number;
  loopTo: number;
}

const PITCH: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const ACCENT: Record<string, number> = { X: 1, x: 0.72, o: 0.42 };

const QUALITY: Record<string, readonly number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  '69': [0, 4, 7, 9, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 10, 14],
  '9': [0, 4, 7, 10, 14],
  '13': [0, 4, 10, 14, 21],
  '7b9': [0, 4, 7, 10, 13],
  '9sus': [0, 5, 7, 10, 14],
  m7b5: [0, 3, 6, 10],
};

export interface Chord {
  /** Pitch class of the root, 0 = C. */
  root: number;
  intervals: readonly number[];
}

export function parseChord(name: string): Chord {
  const match = /^([A-G])([b#]?)(.*)$/.exec(name);
  const intervals = match && QUALITY[match[3]];
  if (!match || !intervals) throw new Error(`Unknown chord ${name}`);
  const root = PITCH[match[1].toLowerCase()] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
  return { root: (root + 12) % 12, intervals };
}

/** Chords by step for a whole section. */
export function parseChords(text: string): Chord[] {
  return text.split('|').flatMap((bar) => {
    const names = bar.trim().split(/\s+/);
    return Array.from({ length: STEPS }, (_, i) => parseChord(names[Math.floor((i * names.length) / STEPS)]));
  });
}

export function parseMelody(text: string): { step: number; midi: number; steps: number }[] {
  const notes: { step: number; midi: number; steps: number }[] = [];
  text.split('|').forEach((bar, index) => {
    let step = index * STEPS;
    for (const token of bar.trim().split(/\s+/)) {
      const match = /^(?:([a-g])([b#]?)(\d)|(r)|(~))(?::(\d+))?$/.exec(token);
      if (!match) throw new Error(`Bad note ${token}`);
      const steps = Number(match[6] ?? 2);
      if (match[1]) {
        const midi = 12 * (Number(match[3]) + 1) + PITCH[match[1]] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
        notes.push({ step, midi, steps });
      } else if (match[5]) notes[notes.length - 1].steps += steps;
      step += steps;
    }
    if (step !== (index + 1) * STEPS) throw new Error(`Bar ${index + 1} is ${step - index * STEPS} steps: ${bar}`);
  });
  return notes;
}

/** Chord tones without the root when there are enough others: the bass has it. */
function voicing({ root, intervals }: Chord, from: number): number[] {
  const tones = intervals.length > 4 ? intervals.slice(1) : intervals;
  return tones.map((i) => from + ((((root + i - from) % 12) + 12) % 12)).sort((a, b) => a - b);
}

/** Lowest note of a bass guitar. */
const LOW_E = 28;
const bassRoot = ({ root }: Chord) => LOW_E + ((root - (LOW_E % 12) + 12) % 12);

function bassNote(key: string, chord: Chord, next: Chord): number {
  const has = (...options: number[]) => options.find((o) => chord.intervals.some((i) => i % 12 === o)) ?? options[options.length - 1];
  const root = bassRoot(chord);
  switch (key) {
    case '1': return root;
    case '3': return root + has(4, 3, 5);
    case '5': return root + has(7, 6, 7);
    case '6': return root + 9;
    case '7': return root + has(11, 10);
    case '8': return root + 12;
    case 'a': return bassRoot(next) - 1;
    default: throw new Error(`Unknown bass note ${key}`);
  }
}

export function compile(def: SongDef): Song {
  const notes: Note[] = [];
  let start = 0;
  let loopTo = 0;
  def.sections.forEach((section, index) => {
    if (index === def.loopTo) loopTo = start;
    const chords = parseChords(section.chords);
    const length = chords.length;
    const { band } = def;

    if (section.lead) {
      const part = section.voice ?? band.lead;
      const melody = parseMelody(section.lead);
      if (melody.some((n) => n.step + n.steps > length)) throw new Error(`${def.title}: melody longer than section ${index}`);
      for (const n of melody) {
        notes.push({ step: start + n.step, part, midi: n.midi, steps: n.steps * 0.92, vol: 1 });
        if (!section.harmony) continue;
        const { root, intervals } = chords[n.step];
        let low = n.midi - 3;
        while (!intervals.some((i) => (root + i - low) % 12 === 0)) low--;
        notes.push({ step: start + n.step, part, midi: low, steps: n.steps * 0.92, vol: 0.6 });
      }
    }

    if (section.comp) {
      const { comp } = section;
      for (let i = 0; i < length; i++) {
        const key = comp[i % comp.length];
        const voices = voicing(chords[i], def.compFrom);
        if (/\d/.test(key)) {
          const n = Number(key);
          const midi = voices[n % voices.length] + 12 * Math.floor(n / voices.length);
          notes.push({ step: start + i, part: band.comp, midi, steps: 4, vol: 1 });
        } else if (ACCENT[key]) {
          // Short unless there is room to ring.
          let steps = 1;
          while (steps < 6 && i + steps < length && comp[(i + steps) % comp.length] === '.') steps++;
          for (const midi of voices) notes.push({ step: start + i, part: band.comp, midi, steps: Math.max(1, steps - 1), vol: ACCENT[key] });
        }
      }
    }

    if (section.pad) {
      for (let i = 0, from = 0; i < length; i++) {
        if (i + 1 < length && chords[i + 1].root === chords[i].root) continue;
        for (const midi of voicing(chords[i], 58)) notes.push({ step: start + from, part: band.pad, midi, steps: i + 1 - from, vol: 1 });
        from = i + 1;
      }
    }

    if (section.bass) {
      const { bass } = section;
      for (let i = 0; i < length; i++) {
        const key = bass[i % bass.length];
        if (key === '.' || key === '-') continue;
        let steps = 1;
        while (i + steps < length && bass[(i + steps) % bass.length] === '-') steps++;
        // The root to lead into is the one on the next beat.
        const next = chords[Math.min(length - 1, (Math.floor(i / 4) + 1) * 4)];
        const popped = key === '8' && band.bass.patch === 'slapBass';
        const part: Part = popped ? { ...band.bass, patch: 'popBass' } : band.bass;
        notes.push({ step: start + i, part, midi: bassNote(key, chords[i], next), steps: steps * 0.9, vol: 1 });
      }
    }

    for (let i = 0; i < length; i++) {
      const groove = section.fill && i >= length - STEPS ? section.fill : section.drums;
      for (const [drum, pattern] of Object.entries(groove ?? {}) as [DrumName, string][]) {
        const vol = ACCENT[pattern[i % pattern.length]];
        if (vol) notes.push({ step: start + i, drum, vol: vol * def.drumVol });
      }
    }
    if (section.crash) notes.push({ step: start, drum: 'crash', vol: def.drumVol });
    start += length;
  });
  notes.sort((a, b) => a.step - b.step);
  return { title: def.title, stepTime: 60 / def.bpm / 4, notes, end: start, loopTo };
}

