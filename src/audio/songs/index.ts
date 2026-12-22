import { compile, type Song } from '../song';
import { COCONUT_AVENUE } from './coconut';
import { NAMES_IN_THE_SAND } from './names';
import { REDLINE_RUMBA } from './redline';
import { SUNROOF_SAMBA } from './sunroof';

/** The three tracks to drive to, and the one for the high scores. */
const DEFS = {
  coconut: COCONUT_AVENUE,
  sunroof: SUNROOF_SAMBA,
  redline: REDLINE_RUMBA,
  names: NAMES_IN_THE_SAND,
} as const;

export type SongName = keyof typeof DEFS;
export const DRIVING_SONGS: readonly SongName[] = ['coconut', 'sunroof', 'redline'];

const compiled = new Map<SongName, Song>();

/** Compiled on first use. */
export function song(name: SongName): Song {
  let result = compiled.get(name);
  if (!result) compiled.set(name, (result = compile(DEFS[name])));
  return result;
}
