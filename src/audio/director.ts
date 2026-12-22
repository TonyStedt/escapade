import { CAR, FPS, UNITS_PER_M } from '../core/config';
import { LOW_TIME } from '../core/rules';
import { ENDINGS } from '../entities/endings';
import type { Player } from '../entities/player';
import type { Vehicle } from '../entities/traffic';
import type { Game, Run } from '../game';
import { type Ambience, SILENCE, type Sounds } from './audio';
import { DRIVING_SONGS, type SongName } from './songs';

/** After GAME OVER, the calm song starts once the jingle is over. In frames. */
const CALM_AFTER = 170;

/** How other cars sound. Distances in u. */
const PASSING = {
  /** Half as loud at this distance. */
  half: 260,
  /** Not heard beyond this. */
  far: 3000,
  /** Pitch by type, in Hz. */
  pitch: { bubble: 150, wedge: 185, notch: 135, cruiser: 115, truck: 72 },
  /** Speed of sound in km/h. Much too low on purpose, for a clear drop as they go by. */
  sound: 420,
} as const;

/** The crowd is heard from this far before the goal, in metres. */
const CROWD_FROM = 260;

/**
 * Decides what should sound. It watches the game from outside and compares each
 * frame with the one before, so the game itself knows nothing about sound.
 */
export class SoundDirector {
  private run: Run | null = null;
  private track = 0;
  private before = snapshot(null);
  private sinceOver = 0;

  constructor(private readonly sounds: Sounds) {}

  get song(): SongName {
    return DRIVING_SONGS[this.track];
  }

  /** Drive to another song. */
  choose(track: number): void {
    this.track = track % DRIVING_SONGS.length;
    this.sounds.music(this.song);
  }

  /** Call after each update of the game, but not while it is paused. */
  update({ run }: Game): void {
    if (run !== this.run) {
      // Each run has the next song, until there is a music select screen.
      if (this.run) this.track = (this.track + 1) % DRIVING_SONGS.length;
      this.run = run;
      this.before = snapshot(run);
      this.sinceOver = 0;
      this.sounds.music(this.song);
    }
    this.listen(run);
    this.sounds.ambience(ambience(run));
  }

  /** Start sounds for whatever has just happened. */
  private listen(run: Run): void {
    const { sounds, before } = this;
    const now = snapshot(run);
    this.before = now;

    if (now.crash && !before.crash) sounds.play(now.crash);
    else if (now.skid > before.skid) sounds.play('scrape');
    // Every crash ends in LOW without anyone touching the lever.
    if (now.gear !== before.gear && !before.crash) sounds.play('gear');
    if (now.leg !== before.leg) sounds.play('checkpoint');

    if (run.finale) {
      this.finish(run.finale, before);
      return;
    }
    if (now.seconds < before.seconds && now.seconds > 0 && now.seconds <= LOW_TIME) sounds.play('lowTime');
    if (now.phase !== before.phase && now.phase === 'coasting') sounds.play('timeUp');
    if (now.phase === 'over') {
      if (this.sinceOver === 0) {
        sounds.music(null);
        sounds.play('gameOver');
      }
      if (++this.sinceOver === CALM_AFTER) sounds.music('names');
    }
  }

  private finish(finale: NonNullable<Run['finale']>, before: Snapshot): void {
    const { sounds } = this;
    if (before.phase !== 'goal') {
      sounds.music(null);
      sounds.play('goal');
    }
    if (finale.tenths < before.tenths) sounds.play(finale.counted ? 'bonusEnd' : 'bonus');
    for (const [frame, name] of ENDINGS[finale.goal].cues) if (finale.act === frame) sounds.play(name);
    if (finale.over) sounds.music('names');
  }
}

/** What is compared between frames. */
function snapshot(run: Run | null) {
  const player = run?.player;
  return {
    phase: run?.phase ?? 'driving',
    leg: run?.leg,
    seconds: Math.ceil((run?.clock ?? 0) / FPS),
    tenths: run?.finale?.tenths ?? 0,
    crash: player?.crash?.kind,
    skid: player?.skidding ?? 0,
    gear: player?.gear,
  };
}
type Snapshot = ReturnType<typeof snapshot>;

function ambience(run: Run): Ambience {
  const { player, finale } = run;
  // The engine is off when time is up, when the car has rolled over, and once it is parked for the ending.
  const running = !finale?.playing && run.phase !== 'coasting' && run.phase !== 'over' && player.crash?.kind !== 'roll';
  return {
    ...SILENCE,
    revs: player.revs,
    throttle: player.throttle,
    engine: running ? 1 : 0,
    speed: player.speed / CAR.topSpeed.high,
    squeal: player.squeal,
    loose: player.crash ? 0 : (Number(player.leftOff) + Number(player.rightOff)) / 2,
    crowd: crowd(run),
    cars: run.traffic.vehicles
      .map((v) => passing(v, player))
      .filter((c) => c.near > 0)
      .sort((a, b) => b.near - a.near),
  };
}

function crowd({ player, leg, finale }: Run): number {
  if (finale) {
    const mood = ENDINGS[finale.goal].crowd?.(finale.act) ?? 1;
    return finale.over ? mood * 0.4 : mood;
  }
  const away = (leg.goal - player.carZ) / UNITS_PER_M;
  return Math.max(0, 1 - away / CROWD_FROM) ** 2;
}

function passing(v: Vehicle, player: Player): Ambience['cars'][number] {
  const ahead = v.z - player.carZ;
  const beside = v.x - player.x;
  const distance = Math.hypot(ahead, beside);
  const near = distance > PASSING.far ? 0 : (1 - distance / PASSING.far) / (1 + (distance / PASSING.half) ** 2);
  // How fast it comes closer, along the line between the two.
  const closing = ((player.speed - v.speed) * ahead) / Math.max(1, distance);
  return {
    id: v,
    near,
    pan: Math.max(-1, Math.min(1, beside / Math.max(160, distance))) * 0.9,
    pitch: (PASSING.pitch[v.type] * (0.6 + v.speed / 450)) / (1 - Math.max(-0.6, Math.min(0.45, closing / PASSING.sound))),
  };
}
