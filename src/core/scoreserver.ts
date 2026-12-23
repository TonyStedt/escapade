import type { GoalName } from '../entities/endings';
import type { Entry } from './highscores';

/** Give up on a request after this long, ms. */
const TIMEOUT_MS = 8000;

/**
 * Client for the shared high-score table: a Cloudflare Worker with a D1 database
 * that serves several games (its code is in ../sortie/worker).
 */
export class ScoreServer {
  constructor(private readonly url: string) {}

  /** Null unless VITE_SCORES_URL is set. */
  static fromEnv(): ScoreServer | null {
    const url = import.meta.env.VITE_SCORES_URL;
    return url ? new ScoreServer(url) : null;
  }

  /** The shared table, best first. Throws if the server can't be reached. */
  async top(): Promise<Entry[]> {
    const res = await fetch(this.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`Score server: HTTP ${res.status}`);
    const rows: unknown = await res.json();
    if (!Array.isArray(rows)) throw new Error('Score server: not a table');
    return rows.map(fromRow).filter((entry) => entry !== null);
  }

  /**
   * Send one entry. Resolves once the server has taken it, or has refused it as
   * invalid so that it is no use sending it again. Throws if it should be retried.
   */
  async submit(entry: Entry): Promise<void> {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toRow(entry)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok && res.status !== 400) throw new Error(`Score server: HTTP ${res.status}`);
  }
}

/** The run goes in `details` as route/stage/goal/frames, e.g. LRRL/5/C/19234. */
function toRow({ name, score, route, stage, goal, time }: Entry) {
  const forks = route.map((right) => (right ? 'R' : 'L')).join('');
  return { initials: name, score, details: `${forks}/${stage}/${goal ?? '-'}/${time}` };
}

function fromRow(row: unknown): Entry | null {
  const { initials, score, details } = (row ?? {}) as Record<string, unknown>;
  const run = /^([LR]{0,4})\/([1-5])\/([A-E-])\/(\d{1,6})$/.exec(typeof details === 'string' ? details : '');
  if (typeof initials !== 'string' || typeof score !== 'number' || !run) return null;
  return {
    name: initials,
    score,
    route: [...run[1]].map((side) => side === 'R'),
    stage: Number(run[2]),
    goal: run[3] === '-' ? null : (run[3] as GoalName),
    time: Number(run[4]),
  };
}
