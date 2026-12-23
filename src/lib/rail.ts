import * as THREE from "three";

/**
 * The page is one camera move. Scroll position becomes `t`, measured in stops:
 *
 *   0-1  hero, pinned            1-2  through the glass to the first vitrine
 *   2-3  corridor, pinned        3-4  out of the corridor into white
 *   4-5  product section         5-6  rise over the market sculpture
 *   6-7  telemetry, pinned       7-8  down to the prism, seen from a distance
 *
 * Even stops start when a section reaches the top of the screen; odd ones when it unpins.
 */
export const SECTIONS = ["hero", "corridor", "product", "telemetry", "closing"] as const;

export const CHAPTERS = ["OVERVIEW", "ECOSYSTEM", "FLOOR", "TELEMETRY", "PILOT"] as const;

export const VITRINES = [
  { z: -10, x: 1.9 },
  { z: -22, x: -1.9 },
  { z: -34, x: 1.9 },
] as const;

export const MARKET_Z = -74;
export const CLOSING_Z = -118;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (a: number, b: number, v: number) => {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Corridor progress (0-1) to vitrine index (0-2), resting at each one. Never quite still. */
export function dwell(c: number) {
  const step = smooth(0.2, 0.42, c) + smooth(0.6, 0.82, c);
  return step * 0.94 + c * 2 * 0.06;
}

export interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

type Key = [t: number, px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number];

const BEFORE: Key[] = [
  [0.0, -1.75, 0.3, 7.5, -1.75, 0.12, 0, 35],
  [0.62, -1.25, 0.28, 6.5, -1.1, 0.12, 0, 35],
  [1.0, 0, 0.16, 1.9, 0, 0.1, -6, 40],
  [1.24, 0, 0.16, -0.6, 0, 0.1, -9, 44],
  [2.0, 0, 0.34, -1.7, 0, 0.05, -10, 35],
];

const AFTER: Key[] = [
  [3.0, 0, 0.34, -25.7, 0, 0.05, -34, 35],
  [4.0, 0, 0.9, -43, 0, 0.9, -54, 38],
  [4.5, 8, 9, -50, 0, 1, MARKET_Z, 30],
  [5.4, 19, 17, MARKET_Z + 23, -1.9, -1.7, MARKET_Z, 33.5],
  [6.0, 17.5, 14.5, MARKET_Z + 22, -1.9, -1.8, MARKET_Z, 33.5],
  [7.0, 9, 13.5, MARKET_Z + 26, -1.9, -1.2, MARKET_Z, 33.5],
  [7.45, 0, 7, MARKET_Z - 6, 0, 1.6, CLOSING_Z, 30],
  [8.0, 0, 1.35, CLOSING_Z + 20.5, 0, -0.25, CLOSING_Z, 29],
];

function sample(keys: Key[], t: number, out: Pose) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const k = smooth(a[0], b[0], t);
  out.position.set(mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k));
  out.target.set(mix(a[4], b[4], k), mix(a[5], b[5], k), mix(a[6], b[6], k));
  out.fov = mix(a[7], b[7], k);
}

/** Where the camera should be at `t`, for a window of this shape. `split` is 0-1 while the voice note
 *  splits in the glass, which happens before `t` leaves 0. */
export function poseAt(t: number, aspect: number, out: Pose, split = 0) {
  /** 0 on wide screens, 1 on phones. */
  const portrait = clamp01((1.15 - aspect) / 0.35);
  if (t <= 2) sample(BEFORE, t, out);
  else if (t < 3) {
    const d = dwell(t - 2);
    const i = Math.round(Math.min(2, d));
    const rest = 1 - Math.min(1, Math.abs(d - i) * 2);
    const z = mix(-1.7, -25.7, d / 2);
    // Lean away from each case while resting, then straighten to pass it.
    const side = Math.sign(VITRINES[i].x) * rest * rest;
    out.position.set(-0.3 * side, 0.34, z);
    out.target.set(0.1 * side, 0.05, z - 8.3);
    out.fov = 35;
  } else sample(AFTER, t, out);

  // Squarer windows (tablets) get a wider lens for the two compositions that sit between text.
  const square = Math.min(0.32, Math.max(0, 1.6 / aspect - 1)) * (1 - portrait) * smooth(5.2, 5.6, t);
  out.fov *= 1 + square * 1.15;
  out.target.y -= 3.4 * square * smooth(7.3, 8, t);

  if (portrait > 0) {
    // On a phone the object sits above the words, so centre it and look a little lower.
    const heroHold = 1 - smooth(0.6, 1, t);
    out.position.x = mix(out.position.x, out.position.x + 1.75 * heroHold, portrait);
    out.target.x = mix(out.target.x, out.target.x + 1.75 * heroHold, portrait);
    out.position.z += 7.6 * heroHold * portrait;
    out.target.y -= 2.3 * heroHold * portrait;
    if (t > 1.5 && t < 3.4) {
      const d = t <= 2 ? 0 : t < 3 ? dwell(t - 2) : 2;
      const i = Math.round(Math.min(2, d));
      const rest = smooth(1.5, 2, t) * (1 - smooth(3, 3.4, t)) * (1 - Math.min(1, Math.abs(d - i) * 2));
      out.position.x += VITRINES[i].x * 0.95 * rest * portrait;
      out.target.x += VITRINES[i].x * 0.95 * rest * portrait;
      out.target.y -= 0.95 * rest * portrait;
      out.fov = mix(out.fov, 46, portrait);
    }
    if (t > 5) {
      const end = smooth(7.2, 7.9, t);
      out.fov = mix(out.fov, out.fov * mix(2.06, 1.75, end), portrait);
      out.target.x += 3.2 * (1 - end) * smooth(5, 5.4, t) * portrait;
      out.target.y -= 2.3 * end * portrait;
    }
  }

  // While the note splits, stand back and to one side: the note enters left, the answers leave right.
  const k = smooth(0.02, 0.2, split) * (1 - smooth(0.02, 0.6, t));
  if (k > 0 && t < 1) {
    out.position.x = mix(out.position.x, mix(0.42, 0, portrait), k);
    out.position.y = mix(out.position.y, 0.42, k);
    out.position.z = mix(out.position.z, mix(10.7, 18.2, portrait), k);
    out.target.x = mix(out.target.x, mix(0.42, 0, portrait), k);
    out.target.y = mix(out.target.y, mix(0.02, -2.75, portrait), k);
    out.target.z = mix(out.target.z, 0, k);
  }
}

/** For people who prefer reduced motion: hold a still frame per stop, never a moving camera. */
export function snapT(t: number) {
  if (t < 1) return 0;
  if (t < 2.31) return 2;
  if (t < 2.71) return 2.51;
  if (t < 3.5) return 3;
  if (t < 5.5) return 4;
  if (t < 7.5) return 6.4;
  return 8;
}

/** 0 when the visitor prefers reduced motion: objects hold still, not only the camera. */
export const MOTION = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;

/** Standing in front of an open case: close, a little off-axis, drifting slowly around it, with the
 *  case set to one side so the story has room on the other. */
export function exhibitPose(i: number, time: number, aspect: number, out: Pose) {
  const v = VITRINES[i];
  const side = Math.sign(v.x);
  const portrait = clamp01((1.15 - aspect) / 0.35);
  const a = Math.sin(time * 0.11) * 0.2 * MOTION - side * 0.32 * (1 - portrait);
  const r = mix(6.1, 5.6, portrait);
  out.position.set(v.x + Math.sin(a) * r, mix(0.42, 0.9, portrait), v.z + Math.cos(a) * r);
  out.target.set(v.x - side * 1.3 * (1 - portrait), mix(-0.08, -1.05, portrait), v.z);
  out.fov = mix(31, 44, portrait);
}
