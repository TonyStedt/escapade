/**
 * Every colour in the game. The framebuffer stores indices into this table, so
 * changing an entry at runtime recolours everything drawn with it (palette
 * animation, and later the fades between stages).
 */
export const COLORS = {
  /** Index 0 is transparent in sprites. On screen it is the backdrop. */
  none: '#000000',
  black: '#000000',
  white: '#ffffff',
  yellow: '#ffe030',
  red: '#f02818',
  green: '#30d848',
  textShadow: '#102048',
  dim: '#586078',

  // Sky, from the top of the screen down to the horizon.
  sky0: '#0060d8',
  sky1: '#1078e8',
  sky2: '#2890f0',
  sky3: '#48a8f8',
  sky4: '#70c0f8',
  sky5: '#a0d8f8',
  sky6: '#d0f0f8',

  // Background layers.
  cloud: '#ffffff',
  cloudShade: '#c0e0f8',
  hillFar: '#78a8d0',
  hillNear: '#5890a0',
  /** Snow on the mountains. */
  hillCap: '#f0f8ff',

  // Ground and road. `Far` is used near the horizon, where bands would shimmer.
  groundA: '#f0d890',
  groundB: '#e0c478',
  groundFar: '#e8ce84',
  wetSand: '#c0a060',
  foam: '#f0fcff',
  seaA: '#18a0c8',
  seaB: '#1090b8',
  seaFar: '#1498c0',
  roadA: '#989898',
  roadB: '#8c8c8c',
  roadFar: '#929292',
  rumbleA: '#e83020',
  rumbleB: '#f8f8f8',
  rumbleFar: '#e8a098',
  roadLine: '#f8f8f8',
  carShadow: '#484850',
  smoke: '#f0f0f0',
  smokeShade: '#c0c0c8',
  dust: '#d8b468',
  dustShade: '#b89048',

  // Roadside scenery.
  trunk: '#b08050',
  trunkDark: '#7c5430',
  leafLight: '#78d040',
  leaf: '#38a030',
  leafDark: '#187028',
  wood: '#d8a060',
  woodDark: '#905828',
  thatch: '#e8c870',
  thatchDark: '#b89040',
  rock: '#a89880',
  rockDark: '#786850',
  paintRed: '#e83828',
  paintBlue: '#2060d0',
  paintTeal: '#20c0b0',
  paintYellow: '#ffd020',
  ink: '#181830',
  stoneLight: '#e0d8c4',
  stone: '#b8ac98',
  stoneDark: '#847868',
  cliffLight: '#e89860',
  cliff: '#c86c3c',
  cliffDark: '#8c4024',
  cliffShade: '#602818',
  pineLight: '#48a068',
  pine: '#287048',
  pineDark: '#104030',
  snow: '#f8fcff',
  snowShade: '#b8cce4',
  sand: '#f8e4a8',
  lampShade: '#a81c14',
  grape: '#7840a8',

  // People out of the car.
  jeans: '#3858a8',
  dress: '#e85898',

  // Traffic. Each paint is a dark, a base and a light shade.
  blueDark: '#183878',
  blueBase: '#2858c0',
  blueLight: '#5890f0',
  goldDark: '#a07010',
  goldBase: '#e8b820',
  goldLight: '#ffe468',
  pearlDark: '#8890a0',
  pearlBase: '#d0d4e0',
  pearlLight: '#f8f8ff',
  greenDark: '#105838',
  greenBase: '#209058',
  greenLight: '#58c888',
  orangeDark: '#983808',
  orangeBase: '#e06818',
  orangeLight: '#ffa050',
  /** Tail lamps of the traffic. The player's `lamp` changes when braking. */
  tail: '#b81820',
  boxShade: '#a8acb8',
  box: '#e0e4ec',

  // Player car and occupants: 15 colours.
  carOutline: '#200810',
  carDark: '#880c10',
  carBase: '#d01818',
  carLight: '#f85040',
  carTrim: '#383840',
  carChrome: '#c0c0c8',
  /** Tyre tread: these two swap as the wheels turn. */
  treadA: '#101014',
  treadB: '#3c3c44',
  /** Changes when braking. */
  lamp: '#a01010',
  amber: '#f89020',
  glass: '#88c8e0',
  skin: '#f0b080',
  hairDark: '#482010',
  hairFair: '#f8d058',
  shirt: '#f0f0f8',
} as const;

export type ColorName = keyof typeof COLORS;

const NAMES = Object.keys(COLORS) as ColorName[];

/** Palette index of each colour, by name. */
export const C = Object.fromEntries(NAMES.map((name, i) => [name, i])) as Record<ColorName, number>;

/** '#rrggbb' as a little-endian RGBA word, the layout ImageData uses. */
export function rgba(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}

export function createPalette(): Uint32Array {
  const palette = new Uint32Array(256);
  NAMES.forEach((name, i) => (palette[i] = rgba(COLORS[name])));
  return palette;
}

/** Palette values swapped in at runtime. */
export const TREAD = [rgba(COLORS.treadA), rgba(COLORS.treadB)] as const;
export const LAMP = { off: rgba(COLORS.lamp), on: rgba('#ff4838') } as const;
