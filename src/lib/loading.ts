/** What the loader counts. Each part is 0-1 and is set by whoever does the work. */
export const loading = {
  fonts: 0,
  /** The 3D code, the largest download. */
  code: 0,
  /** Shaders the graphics driver has finished building. */
  shaders: 0,
  /** Camera stops drawn once out of sight, so nothing is drawn for the first time mid-scroll. */
  stops: 0,
  /** True during that walk: the camera jumps instead of gliding. */
  walking: false,
};

const SHARE = { fonts: 12, code: 30, shaders: 30, stops: 20 } as const;
const PARTS = Object.keys(SHARE) as (keyof typeof SHARE)[];

/** 8 for the page itself, then each part's share. */
export const loaded = () => PARTS.reduce((sum, k) => sum + SHARE[k] * loading[k], 8);

/** Every place the camera rests, with the voice note split where it matters. */
export const STOPS: [t: number, split: number][] = [
  [0, 0.4],
  [0, 1],
  [1, 1],
  [2, 1],
  [2.5, 1],
  [3, 1],
  [4, 1],
  [6, 1],
  [7, 1],
  [8, 1],
];
