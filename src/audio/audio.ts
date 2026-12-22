import { CrowdLoop, EngineLoop, PassingCar, RoadLoop, WavesLoop } from './loops';
import { MusicPlayer } from './music';
import { SFX, type SoundName } from './sfx';
import { song, type SongName } from './songs';

/** Everything that sounds continuously, as it is right now. All 0 to 1 unless noted. */
export interface Ambience {
  /** Can go a little past 1. */
  revs: number;
  throttle: number;
  engine: number;
  speed: number;
  squeal: number;
  /** Share of the wheels off the road. */
  loose: number;
  crowd: number;
  waves: number;
  /** Other cars within earshot, nearest first. `id` tells them apart from frame to frame. */
  cars: readonly { id: object; near: number; pan: number; pitch: number }[];
}

export const SILENCE: Ambience = { revs: 0, throttle: 0, engine: 0, speed: 0, squeal: 0, loose: 0, crowd: 0, waves: 0, cars: [] };

/** What the game needs from the audio system. */
export interface Sounds {
  play(name: SoundName): void;
  /** Change the music; null stops it. Does nothing if that song is playing already. */
  music(name: SongName | null): void;
  /** Call once per frame. */
  ambience(now: Ambience): void;
}

/** Volumes of the three groups, before the limiter. */
export const MIX = { master: 0.8, music: 0.62, effects: 0.6, loops: 0.5 } as const;
/** The same effect won't start again sooner than this, in seconds. */
const MIN_RETRIGGER = 0.045;
/** Other cars heard at the same time. */
const CAR_VOICES = 4;
const MUTE_KEY = 'escapade.muted';

/** The sound desk: music, effects and loops, through a limiter. Works on any context, so it can be rendered offline too. */
export class Desk {
  readonly music: GainNode;
  readonly effects: GainNode;
  private readonly master: GainNode;
  private readonly engine: EngineLoop;
  private readonly road: RoadLoop;
  private readonly crowd: CrowdLoop;
  private readonly waves: WavesLoop;
  private readonly cars: { voice: PassingCar; id: object | null }[];

  constructor(ctx: BaseAudioContext, volume: number) {
    this.master = ctx.createGain();
    this.master.gain.value = volume;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.18;
    limiter.connect(this.master).connect(ctx.destination);
    const bus = (level: number) => {
      const node = ctx.createGain();
      node.gain.value = level;
      node.connect(limiter);
      return node;
    };
    this.music = bus(MIX.music);
    this.effects = bus(MIX.effects);
    const loops = bus(MIX.loops);
    this.engine = new EngineLoop(ctx, loops);
    this.road = new RoadLoop(ctx, loops);
    this.crowd = new CrowdLoop(ctx, loops);
    this.waves = new WavesLoop(ctx, loops);
    this.cars = Array.from({ length: CAR_VOICES }, () => ({ voice: new PassingCar(ctx, loops), id: null }));
  }

  volume(level: number, now: number): void {
    this.master.gain.setTargetAtTime(level, now, 0.02);
  }

  ambience(a: Ambience): void {
    this.engine.set(a.revs, a.throttle, a.engine);
    this.road.set(a.speed, a.squeal, a.loose);
    this.crowd.set(a.crowd);
    this.waves.set(a.waves);

    // A car keeps its voice for as long as it is among the nearest.
    const heard = a.cars.slice(0, CAR_VOICES);
    for (const slot of this.cars) {
      if (slot.id && !heard.some((c) => c.id === slot.id)) {
        slot.voice.silence();
        slot.id = null;
      }
    }
    for (const car of heard) {
      const slot = this.cars.find((s) => s.id === car.id) ?? this.cars.find((s) => !s.id);
      if (!slot) continue;
      slot.id = car.id;
      slot.voice.set(car.near, car.pan, car.pitch);
    }
  }
}

/**
 * Sound output. Browsers only allow sound after a key press or click, so nothing is
 * created before that; the music that should be playing starts then.
 */
export class AudioEngine implements Sounds {
  muted = load();
  private ctx: AudioContext | null = null;
  private desk: Desk | null = null;
  private wanted: SongName | null = null;
  private playing: { name: SongName; player: MusicPlayer } | null = null;
  private paused = false;
  private readonly lastPlayed = new Map<SoundName, number>();

  constructor() {
    const unlock = () => this.unlock();
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);
    document.addEventListener('visibilitychange', () => this.settle());
  }

  play(name: SoundName): void {
    const { ctx, desk } = this;
    if (!ctx || !desk || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -1) < MIN_RETRIGGER) return;
    this.lastPlayed.set(name, now);
    SFX[name]({ ctx, out: desk.effects, t: now });
  }

  music(name: SongName | null): void {
    this.wanted = name;
    const { ctx, desk } = this;
    if (!ctx || !desk || this.playing?.name === name) return;
    this.playing?.player.stop(name ? 0.4 : 1);
    this.playing = name && { name, player: new MusicPlayer(ctx, desk.music, song(name), ctx.currentTime + 0.12) };
  }

  ambience(now: Ambience): void {
    if (this.ctx?.state !== 'running') return;
    this.desk?.ambience(now);
    this.playing?.player.pump();
  }

  /** Stops time for all sounds; they carry on where they were. */
  setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    this.settle();
  }

  toggleMute(): void {
    this.muted = !this.muted;
    save(this.muted);
    if (this.ctx) this.desk?.volume(this.volume, this.ctx.currentTime);
  }

  private get volume(): number {
    return this.muted ? 0 : MIX.master;
  }

  private unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.desk = new Desk(this.ctx, this.volume);
      this.music(this.wanted);
    }
    this.settle();
  }

  /** Run or halt the audio clock. */
  private settle(): void {
    if (!this.ctx) return;
    if (this.paused || document.hidden) void this.ctx.suspend();
    else if (this.ctx.state !== 'running') void this.ctx.resume();
  }
}

function load(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function save(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // No storage (private mode): it just won't be remembered.
  }
}
