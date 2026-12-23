import type { GoalName } from '../entities/endings';
import type { ScoreServer } from './scoreserver';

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
/** The table as last seen. */
const KEY = 'escapade.scores';
/** Runs driven here that the score server hasn't taken yet. */
const UNSENT_KEY = 'escapade.scores.unsent';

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

/**
 * The best runs, kept in the browser.
 *
 * With a score server the table is shared by everyone. That happens in the
 * background and the game never waits for it: `refresh()` fetches the table, and
 * new runs are queued in the browser until the server has taken them. Without a
 * connection the last table seen is used. The built-in entries fill it up.
 */
export class HighScores {
  entries: readonly Entry[];
  private readonly unsent: Entry[];
  /** Counts runs added, so that a table fetched before one doesn't overwrite it. */
  private added = 0;
  private sending: Promise<void> | null = null;

  constructor(private readonly server: ScoreServer | null = null) {
    const saved = load(KEY);
    this.entries = saved?.length ? saved.slice(0, TABLE_SIZE) : HOUSE.map(fromHouse);
    const unsent = load(UNSENT_KEY);
    // The first time, everything driven here before there was a server is still to be sent.
    this.unsent = unsent ?? (saved ?? []).filter((e) => !isHouse(e));
    if (!unsent) save(UNSENT_KEY, this.unsent);
    this.refresh();
  }

  /** The place a score would get, from 0, or -1 if it is too low. On a tie the older one stays ahead. */
  rank(score: number): number {
    if (score <= 0) return -1;
    const place = this.entries.filter((e) => e.score >= score).length;
    return place < TABLE_SIZE ? place : -1;
  }

  /**
   * @param share false keeps the run out of the shared table
   * @returns the place it got, from 0
   */
  add(name: string, result: Result, share = true): number {
    const place = this.rank(result.score);
    if (place < 0) return place;
    const entry = { ...result, name };
    this.entries = [...this.entries.slice(0, place), entry, ...this.entries.slice(place)].slice(0, TABLE_SIZE);
    this.added++;
    save(KEY, this.entries);
    if (share) {
      this.unsent.push(entry);
      save(UNSENT_KEY, this.unsent);
      void this.send();
    }
    return place;
  }

  /** Send what is waiting and fetch the shared table, in the background. */
  refresh(): void {
    if (this.server) void this.fetch(this.server);
  }

  private async fetch(server: ScoreServer): Promise<void> {
    await this.send();
    const { added } = this;
    try {
      const shared = await server.top();
      // A run was added meanwhile: the next refresh will have it.
      if (added !== this.added) return;
      // The sort is stable, so on a tie the shared one stays ahead.
      this.entries = [...shared, ...this.unsent, ...HOUSE.map(fromHouse)]
        .sort((a, b) => b.score - a.score)
        .slice(0, TABLE_SIZE);
      save(KEY, this.entries);
    } catch {
      // No connection, or the server is down: keep the table we have.
    }
  }

  private send(): Promise<void> {
    if (!this.server) return Promise.resolve();
    this.sending ??= this.sendAll(this.server).finally(() => (this.sending = null));
    return this.sending;
  }

  /** In order, until one fails. The rest wait for the next refresh. */
  private async sendAll(server: ScoreServer): Promise<void> {
    try {
      while (this.unsent.length > 0) {
        await server.submit(this.unsent[0]);
        this.unsent.shift();
        save(UNSENT_KEY, this.unsent);
      }
    } catch {
      // Still queued.
    }
  }
}

function fromHouse([name, score, forks, time]: (typeof HOUSE)[number]): Entry {
  const route = [...forks].map((side) => side === 'R');
  const goal = time ? ('ABCDE'[route.filter(Boolean).length] as GoalName) : null;
  return { name, score, route, stage: route.length + 1, goal, time: time ?? 0 };
}

function isHouse({ name, score }: Entry): boolean {
  return HOUSE.some((house) => house[0] === name && house[1] === score);
}

/** Anything that doesn't look like a table is ignored. */
function load(key: string): Entry[] | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return Array.isArray(saved) && saved.every(isEntry) ? saved : null;
  } catch {
    return null;
  }
}

function save(key: string, entries: readonly Entry[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(entries));
  } catch {
    // No storage (private mode): scores last until the page is closed.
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
