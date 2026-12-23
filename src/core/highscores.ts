import type { GoalName } from '../entities/endings';

/** What is left of a run when it is over. */
export interface Result {
  readonly score: number;
  /** Forks taken: false = left, true = right. */
  readonly route: readonly boolean[];
  /** The stage where it ended, 1 to 5. */
  readonly stage: number;
  /** The goal that was reached, if any. */
  readonly goal: GoalName | null;
  /** Time on the road, in frames. */
  readonly time: number;
}

export interface Entry extends Result {
  readonly name: string;
}

export const TABLE_SIZE = 20;
export const NAME_LENGTH = 3;
const KEY = 'escapade.scores';

/** The table before anyone has played: [initials, score, route, frames for a finished run]. */
const HOUSE: readonly (readonly [name: string, score: number, route: string, time?: number])[] = [
  ['SOL', 40_000_000, 'LLRR', 16_987],
  ['MAR', 35_000_000, 'RLRL', 17_553],
  ['PIP', 30_000_000, 'LLLR', 17_821],
  ['ZOE', 25_000_000, 'LRLL', 17_868],
  ['KIT', 20_000_000, 'LLLL', 18_422],
  ['LUZ', 8_000_000, 'RRRR'],
  ['BEN', 7_000_000, 'LRRL'],
  ['IDA', 6_200_000, 'RLL'],
  ['TEO', 5_400_000, 'LLR'],
  ['RIO', 4_800_000, 'RRL'],
  ['UMA', 4_200_000, 'LRR'],
  ['GUS', 3_600_000, 'LL'],
  ['NEL', 3_100_000, 'RL'],
  ['FAY', 2_600_000, 'RR'],
  ['OTO', 2_200_000, 'LR'],
  ['JAN', 1_800_000, 'L'],
  ['EVA', 1_400_000, 'R'],
  ['VIC', 1_000_000, 'L'],
  ['DOT', 600_000, ''],
  ['ACE', 300_000, ''],
];

/** The best runs, kept in the browser. */
export class HighScores {
  readonly entries: Entry[] = load() ?? HOUSE.map(fromHouse);

  /** The place a score would get, from 0, or -1 if it is too low. On a tie the older one stays ahead. */
  rank(score: number): number {
    if (score <= 0) return -1;
    const place = this.entries.filter((e) => e.score >= score).length;
    return place < TABLE_SIZE ? place : -1;
  }

  /** @returns the place it got, from 0 */
  add(name: string, result: Result): number {
    const place = this.rank(result.score);
    if (place < 0) return place;
    this.entries.splice(place, 0, { ...result, name });
    this.entries.length = Math.min(this.entries.length, TABLE_SIZE);
    try {
      localStorage.setItem(KEY, JSON.stringify(this.entries));
    } catch {
      // No storage (private mode): the table lasts until the page is closed.
    }
    return place;
  }
}

function fromHouse([name, score, forks, time]: (typeof HOUSE)[number]): Entry {
  const route = [...forks].map((side) => side === 'R');
  const goal = time ? ('ABCDE'[route.filter(Boolean).length] as GoalName) : null;
  return { name, score, route, stage: route.length + 1, goal, time: time ?? 0 };
}

/** Anything that doesn't look like a table is ignored. */
function load(): Entry[] | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return Array.isArray(saved) && saved.length > 0 && saved.every(isEntry) ? saved.slice(0, TABLE_SIZE) : null;
  } catch {
    return null;
  }
}

function isEntry(value: unknown): value is Entry {
  const e = value as Partial<Entry> | null;
  return (
    typeof e?.name === 'string' &&
    typeof e.score === 'number' &&
    typeof e.stage === 'number' &&
    typeof e.time === 'number' &&
    Array.isArray(e.route) &&
    (e.goal === null || (typeof e.goal === 'string' && 'ABCDE'.includes(e.goal)))
  );
}
