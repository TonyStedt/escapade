/** Logical screen, in pixels. Landscape, as on the original hardware. */
export const SCREEN_W = 320;
export const SCREEN_H = 224;
/** Text cell size. The screen is a 40x28 grid of tiles. */
export const TILE = 8;

export const FPS = 60;
export const FRAME_MS = 1000 / FPS;

/** Road units per metre. Stage data is written in metres. */
export const UNITS_PER_M = 30;

/**
 * Road geometry. One road unit (u) is one pixel wide at the bottom scanline of
 * a flat road, so lane widths and car positions read directly as pixels there.
 */
export const ROAD = {
  /** Scanline of the horizon on level road. */
  horizon: 112,
  /** Camera height above the road, in u. */
  cameraHeight: 112,
  /** Distance from the camera to the bottom scanline, in u. Also the focal length in pixels. */
  nearZ: 160,
  /** Length of one track segment. Curve, slope and width are constant within it. */
  segment: 120,
  /** How many segments ahead are drawn. */
  drawSegments: 170,
  /** How much the camera tilts with the slope: 0 = stays level, 1 = follows it fully. */
  cameraPitch: 0.5,

  /** Lane spacing. The original spaces its traffic lanes 112 apart. */
  lane: 112,
  /** Paved shoulder outside the edge line. */
  shoulder: 16,
  rumble: 20,
  edgeLine: 6,
  laneLine: 5,
  /** Length of one light or dark ground band. */
  band: 360,
  /** Length of one red or white rumble strip block. */
  rumbleBand: 180,
  /** Lane dashes: painted for `dash` out of every `dashPeriod`. */
  dash: 240,
  dashPeriod: 720,
} as const;

/** The end of a stage, where the road splits in two. Lengths in metres. */
export const FORK = {
  /** Lanes of each road after the split. Every stage begins with this width. */
  lanes: 3,
  /** The road widens until it is both roads side by side. */
  approach: [
    { length: 90 },
    { length: 340, lanes: 6 },
  ],
  /** Last part of the approach, with a solid line down the middle. */
  merged: 120,
  /** The right-hand road from the split to the next stage. The left one mirrors it. */
  branch: [
    { length: 30 },
    { length: 260, curve: 2.2 },
    { length: 50 },
  ],
  /** Signs over the road, this far before the split. */
  signs: [250, 60],
  /** The board that marks the point between the roads, this far after the split. */
  nose: 62,
  /** The checkpoint, this far into the next stage. */
  checkpoint: 30,
} as const;

/** The end of a run: the road past the finish line, and how the car is parked. Lengths in metres. */
export const FINISH = {
  /** Follows the last stage's own road. Long enough that its end is never seen. */
  road: [
    { length: 60 },
    { length: 890, lanes: 4 },
  ],
  /** The finish line, from the start of that road. */
  goal: 130,
  /** The car stops this far past the line. */
  stop: 100,
  /** Speed lost per frame while the car brakes by itself, in km/h. */
  braking: 2.1,
  /** The crowd stands from the line to this far past it, one group every so often. */
  crowd: { to: 290, every: 4.7, gap: 62 },
  /** Within this distance of the line the car can no longer stray far off the road. */
  funnel: 120,
  /** No new traffic in the last part before the line. */
  clear: 270,

  /** The bonus is counted once the car is slower than this, in km/h, by so many tenths of a second per frame. */
  countBelow: 200,
  countStep: 3,
  /** For the scene, the camera moves right by `pan` u to make room beside the car. */
  pan: 70,
  panFrames: 50,
} as const;

/** Player car. Speeds are in km/h, rates are per 60 Hz frame. */
export const CAR = {
  /** Top speed by gear. The original's cap is 293-294 in HIGH; LOW follows from its gear ratio. */
  topSpeed: { low: 195, high: 293 },
  /** Best acceleration by gear, reached at the top of PULL. */
  accel: { low: 0.85, high: 0.56 },
  /** Below this speed the car pulls twice as hard, as in the original. */
  launchSpeed: 20,
  /** Speed lost off the throttle, or when the revs are above what the pedal asks for. */
  coast: 1,
  /** Extra braking by pedal position: light, medium, firm, full (1:3:5:9 in the original). */
  brake: [0.3, 0.9, 1.5, 2.7],

  /** Frames without drive while changing gear (4 ticks in the original). */
  shiftFrames: 8,
  /** Frames for the gear ratio to settle after an upshift / downshift (15 and 4 ticks). */
  ratioFrames: { up: 30, down: 8 },
  /** Changing gear above these revs and throttle spins the wheels. */
  spinRevs: 0.88,
  spinThrottle: 0.88,
  spinFrames: 30,
  /** Share of the drive left while the wheels spin. */
  spinGrip: 0.4,
  /** Automatic gears change up at this speed (as in the original's demo) and down at the other. */
  autoUp: 160,
  autoDown: 145,

  /**
   * Off the road the throttle only reaches this share of full travel, so LOW is
   * the better gear in the sand (original values). With one wheel off, the
   * share is `oneWheel` times higher, up to full.
   */
  offRoadThrottle: { low: 0.6, high: 0.3 },
  oneWheel: 2.5,
  /** Centre of the car to its wheels, in u. */
  wheelX: 34,
  /** Half the width that hits things, in u. A little less than the bodywork. */
  hitHalf: 36,

  /** u travelled per frame per km/h. True to scale. */
  distancePerKmh: UNITS_PER_M / 3.6 / FPS,
  /** Sideways u per frame at full lock (the original moves about 18 per 30 Hz tick). */
  steerRate: 9,
  /** Below this speed steering weakens in proportion, as in the original. */
  fullSteerSpeed: 127,
  /**
   * Outward push in curves: u per frame per unit of curve at 293 km/h, in
   * proportion to speed. Curves above steerRate / curvePush (about 3.5) can't
   * be held flat out.
   */
  curvePush: 2.6,
  /** Tyres squeal and smoke when steering this hard in a curve above this speed. */
  slipSteer: 0.88,
  slipSpeed: 120,
  /** How far past the edge of the road the car may stray (original value). */
  maxStray: 500,
} as const;

/** The start of a run. Times in frames, distances in u from the car. */
export const START = {
  /** The car drives in from the side. */
  driveIn: 100,
  /** The red lights come on one by one, then all turn green. */
  lights: [150, 205, 260],
  go: 315,
  /** GO! stays on screen this long. */
  goShown: 60,
  gantry: 330,
  flagman: { x: 196, ahead: 190 },
  /** How fast the revs follow the pedal while the car stands still, per frame. */
  revUp: 0.045,
  revDown: 0.03,
  /** More revs than this when the lights turn green spins the wheels: where the rev bar turns red. */
  spinRevs: 0.7,
  spinFrames: 80,
} as const;

/** The screens around the drive. Times in frames. */
export const SCREENS = {
  /** Fade to black and back between screens. */
  fade: 14,
  demo: 40 * FPS,
  title: 12 * FPS,
  scores: 14 * FPS,
  /** Time to pick a song and to enter initials. */
  music: 15 * FPS,
  initials: 30 * FPS,
  /** After GAME OVER or the ending, the course map comes up by itself. */
  gameOver: 5 * FPS,
  /** On the course map: how long each stage takes to trace, and the wait after it. */
  trace: 40,
  map: 6 * FPS,
} as const;

/** Hitting something solid. Speeds in km/h, times in frames, slides in u per frame. */
export const CRASH = {
  /** From this speed the car spins; below it, it only bumps. Original value. */
  spinSpeed: 100,
  /** Above this it spins twice. Original value. */
  doubleSpinSpeed: 150,
  /** From this speed the car rolls. Original value. */
  rollSpeed: 200,

  bumpFrames: 26,
  /** A bump pushes the car clear of the object, but at most this far, in u. */
  bumpPush: 100,
  /** Length of a single and a double spin. */
  spinFrames: [50, 85],
  spinSlide: 6,
  /** Sliding stops this close to the centre of the road. */
  slideStop: 60,

  /** Hops of the rolling car. */
  bounces: [
    { frames: 46, height: 78 },
    { frames: 32, height: 34 },
    { frames: 20, height: 12 },
  ],
  rolls: 3,
  rollSlide: 4,
  /** When the occupants leave the car, how long they fly, and how far away they land. */
  ejectFrame: 5,
  flightFrames: 72,
  landing: 76,
  /** Time for the argument, then for the camera to return to the road. */
  argueFrames: 110,
  panFrames: 45,
} as const;

/** Other cars. Speeds in km/h, distances in u (30 u = 1 m), times in frames. */
export const TRAFFIC = {
  /** Preferred speeds, and the least a boxed-in vehicle slows to. Original values. */
  cruise: { min: 170, max: 230 },
  slowest: 112,
  /** New vehicles are at least this much slower than the player, or they would never meet. */
  minClosing: 20,

  /** Where vehicles appear: far enough to be a dot on the horizon. */
  spawnAt: 10_000,
  /** Gone from the game this far ahead or behind. */
  farthest: 11_500,
  behind: 4_500,
  firstSpawn: 60,
  spawnPause: { min: 30, max: 150 },
  /** Free lane needed around a new vehicle. */
  spawnGap: 1_200,

  /** Closer sideways than this counts as being in the same line. */
  inLine: 80,
  /**
   * Vehicles move aside for a player this close behind (30 m). At full speed
   * that is only just in time, and swerving late can put both in the same lane.
   */
  asideGap: 900,
  /** They follow, or pass, something slower this close ahead. */
  followGap: 900,
  stopGap: 300,
  /** Free road needed either way to change lane. */
  laneGap: 420,
  /** Sideways speed when changing lane, and the wait before the next change. */
  laneRate: 2.4,
  patience: 100,
  accel: 0.5,
  brake: 1.6,
  /** Acceleration when clearing the road after the finish. */
  leaving: 3,
  /** A vehicle held up behind the player this long is taken away. */
  maxWait: 240,

  /** Farther than this from any road, or from the player's, a vehicle is on the road not taken. */
  lost: 700,

  /** How far ahead of its middle the player's car makes contact. */
  reachAhead: 35,
  /** Running into something this much slower spins the car; otherwise it skids. */
  spinClosing: 105,
  /** Speed after a rear-end hit and a side swipe, as a share of the vehicle's / own speed. */
  hitSpeed: 0.85,
  swipeSpeed: 0.9,
  /** Share of the speed difference passed on to the vehicle that was hit. */
  pushOn: 0.3,
  shove: 4,
  shoveDecay: 0.94,
  immuneFrames: 45,
  /** The player's skid: sideways speed, how it fades, its length, and the steering left. */
  skidSpeed: 6.5,
  skidDecay: 0.96,
  skidFrames: 45,
  skidGrip: 0.35,
} as const;

/**
 * Engine pull by revs, both as shares of their maximum. Shaped like the
 * original's: gentle at first, strongest near 3/4 revs, fading at the redline.
 */
export const PULL: readonly (readonly [revs: number, pull: number])[] = [
  [0, 0.42],
  [0.35, 0.55],
  [0.5, 0.6],
  [0.6, 0.8],
  [0.72, 1],
  [0.8, 0.9],
  [0.86, 0.66],
  [0.9, 0.35],
  [0.95, 0.12],
  [1, 0.03],
];

/**
 * The original has an analog wheel and pedals. Keys ramp towards full travel at
 * these rates per frame, so a tap is a small correction.
 */
export const KEY_RAMP = {
  steerIn: 0.07,
  /** Return to centre when no steering key is held. */
  steerOut: 0.14,
  pedalIn: 0.12,
  pedalOut: 0.2,
} as const;

export const PAD = { deadzone: 0.12 } as const;
