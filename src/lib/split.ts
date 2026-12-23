import { clamp01, smooth } from "./rail";

/**
 * The hero's scroll does two things: first a voice note goes into the glass and comes out as three
 * beams (`split`, 0-1), then the camera moves through the glass (`t`, 0-1). This is where one ends.
 */
const SPLIT_END = 0.74;
export const splitAt = (h: number) => clamp01(h / SPLIT_END);
export const heroT = (h: number) => clamp01((h - SPLIT_END) / (1 - SPLIT_END));
/** The way back: how far down the hero a given split or `t` sits. */
export const heroScroll = (split: number, t = 0) => (t > 0 ? SPLIT_END + t * (1 - SPLIT_END) : split * SPLIT_END);

/** When each part of the split happens, as a share of it. */
export const BEATS = {
  copyOut: [0.02, 0.12],
  camera: [0.02, 0.2],
  wave: [0.1, 0.36],
  words: [0.14, 0.4],
  grow: [0.4, 0.62],
  labels: [0.52, 0.6, 0.68],
} as const;

/** Everything about the split leaves together, as the camera starts towards the glass. */
export const splitLeave = (t: number) => smooth(0.04, 0.34, t);

export const BEAMS = [
  {
    id: "lag",
    name: "Lag",
    means: "What was missed",
    line: "You promised him a call. It’s due today.",
    color: "#D96B27",
  },
  {
    id: "gap",
    name: "Gap",
    means: "What he didn’t hear",
    line: "The EMI option never came up.",
    color: "#12876F",
  },
  {
    id: "growth",
    name: "Growth",
    means: "What to try next",
    line: "Price is the block. Lead with running cost.",
    color: "#5A3FE0",
  },
] as const;

/** The labels the canvas pins to the ends of the beams. The DOM fills it, the canvas reads it. */
export const beamLabels: (HTMLElement | null)[] = [null, null, null];
/** The label under the pointer brightens its beam. */
export const beamFocus = { index: -1 };
