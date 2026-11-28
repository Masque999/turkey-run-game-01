// Gobble Dash — every tuning number, colour and stage in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Distance, in metres, the turkey must cover to escape. */
export const ESCAPE_METRES = 1000;

/** Pixels the world scrolls for one metre of distance. */
export const PX_PER_METRE = 6;

export const TURKEY = {
  x: 230,
  width: 64,
  height: 58,
  duckHeight: 38,
  // The jump spends about 0.8 s in the air and clears 118 px (an oven) with
  // room to spare; the take-off point in the autopilot is scaled to match.
  jumpVelocity: -1080,
  gravity: 2700,
  /** Extra downward pull while ducking in the air (a fast drop). */
  duckGravity: 1500,
  /** Seconds the turkey is invulnerable after a hit. */
  invulnerable: 1.6,
  /** How far, in pixels, the farmer closes in on each stumble. */
  stumbleChase: 90,
};

export const RUNNER = {
  /** Scroll speed at the start, pixels per second. */
  baseSpeed: 380,
  /** Extra scroll speed gained per metre of distance. */
  speedPerMetre: 0.35,
  maxSpeed: 720,
  lives: 3,
};

export const FARMER = {
  /** Gap, in pixels, between the farmer and the turkey when the run starts. */
  startGap: 210,
  /** The farmer is caught up (game over) when the gap falls to this. */
  catchGap: 26,
  /** The gap the turkey regains, per second, while running clean. */
  recoverPerSecond: 14,
  width: 58,
  height: 96,
};

/** The three stages, in order, with the distance where each begins. */
export const STAGES = [
  {
    id: 'farmyard',
    name: 'Farmyard',
    fromMetres: 0,
    skyTop: '#ffd9a0',
    skyBottom: '#ffedd0',
    sun: '#ffcf5c',
    hillFar: '#c9a86a',
    hillNear: '#a9854e',
    ground: '#b07a3e',
    groundDark: '#8f5f2c',
    grass: '#7da23c',
    accent: '#e8703a',
  },
  {
    id: 'barn',
    name: 'The Barn',
    fromMetres: 350,
    skyTop: '#e8a56b',
    skyBottom: '#f7d9a8',
    sun: '#ffb347',
    hillFar: '#9c6b4a',
    hillNear: '#7d4f33',
    ground: '#8a5a30',
    groundDark: '#6e4522',
    grass: '#6d8a33',
    accent: '#c94f2e',
  },
  {
    id: 'kitchen',
    name: 'The Kitchen',
    fromMetres: 650,
    skyTop: '#3a2b3f',
    skyBottom: '#7a4a3a',
    sun: '#ff9a3c',
    hillFar: '#5c3a4a',
    hillNear: '#472c3a',
    ground: '#5e3a28',
    groundDark: '#462a1d',
    grass: '#54602c',
    accent: '#ff7a2e',
  },
];

export const OBSTACLES = {
  hay: { width: 78, height: 62, points: 5 },
  fence: { width: 66, height: 54, points: 5 },
  pumpkin: { width: 62, height: 40, points: 5 },
  oven: { width: 96, height: 118, points: 10 },
  knife: { width: 30, height: 96, points: 10 },
  /** A low beam with hanging pots: it hangs at head height, duck under it. */
  beam: { width: 110, height: 40, points: 10 },
};

export const CORN = {
  size: 26,
  points: 10,
  /** Corn appears in arcs of this many cobs. */
  arcSize: 5,
};

export const SPAWN = {
  /** Seconds between obstacle spawns at the start. */
  interval: 1.15,
  /** The spawn interval shrinks by this factor per stage. */
  intervalPerStage: 0.82,
  /**
   * Never tighter than a jump can cover: at top speed a jump travels
   * about 0.8 s, so obstacles closer than that would be unjumpable.
   */
  minInterval: 0.95,
  /** Seconds between corn arcs at the start. */
  cornInterval: 2.6,
};

/** Points for each metre run. */
export const DISTANCE_POINTS = 1;

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c97b2d'],
  turkeyHead: '#e8e2d4',
  turkeyBeak: '#e8a33c',
  turkeyWattle: '#e5534b',
  farmerShirt: '#4a7ab5',
  farmerOveralls: '#3a5a8a',
  farmerHat: '#d9b36a',
  farmerSkin: '#e8b98a',
  hay: '#e8c25a',
  hayDark: '#c9a13c',
  fenceWood: '#8a5a2e',
  pumpkin: '#e8703a',
  pumpkinDark: '#c95a28',
  oven: '#3d3d46',
  ovenGlow: '#ff7a2e',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#5a2e1e',
  corn: '#f2c94c',
  cornHusk: '#7da23c',
  goldCorn: '#ffd94a',
  heart: '#e5534b',
  heartEmpty: '#5a4a42',
  shield: '#7fd4ff',
  text: '#fff7e8',
  textDark: '#3a2415',
  panel: 'rgba(46, 26, 12, 0.78)',
  panelEdge: '#e8a33c',
  dust: '#d9c9a8',
  feather: '#e8e2d4',
};

/** Web font stack for every label the game draws. */
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** A tiny deterministic RNG (mulberry32) so ?shot= scenes are repeatable. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
