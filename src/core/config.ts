/** Logical screen, in pixels. Landscape, as on the original hardware. */
export const SCREEN_W = 320;
export const SCREEN_H = 224;
/** Text cell size. The screen is a 40x28 grid of tiles. */
export const TILE = 8;

export const FPS = 60;
export const FRAME_MS = 1000 / FPS;

/**
 * Road geometry. One road unit (u) is one pixel wide at the bottom scanline,
 * so lane widths and car positions read directly as screen pixels there.
 */
export const ROAD = {
  /** Scanline of the horizon on level road. */
  horizon: 112,
  /** Distance from the camera to the bottom scanline, in u. Sets the field of view. */
  nearZ: 160,
  /** Lane spacing. The original spaces its traffic lanes 112 apart. */
  lane: 112,
  lanes: 3,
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

/** Player car. Speeds are in km/h, rates are per 60 Hz frame. */
export const CAR = {
  /** Top speed by gear. The original's cap is 293-294 in HIGH; LOW follows from its gear ratio. */
  topSpeed: { low: 195, high: 293 },
  /**
   * Full-throttle acceleration at standstill, by gear. It falls off towards the
   * gear's top speed. Placeholder until the torque curve in Phase 2.
   */
  accel: { low: 0.9, high: 0.6 },
  /** Speed lost when off the throttle, or above the current gear's top speed. */
  coast: 0.25,
  engineBrake: 0.8,
  brake: 2.2,
  /** u travelled per frame per km/h. True to scale: 30 u = 1 m. */
  distancePerKmh: 30 / 3.6 / FPS,
  /** Sideways u per frame at full lock (the original moves about 18 per 30 Hz tick). */
  steerRate: 9,
  /** Below this speed steering weakens in proportion, as in the original. */
  fullSteerSpeed: 127,
  /** How far past the edge of the road the car may stray (original value). */
  maxStray: 500,
} as const;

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
