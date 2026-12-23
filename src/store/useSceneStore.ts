import { create } from "zustand";

export type Module = "dealmate" | "recall";
export type Segment = "volume" | "share" | "policy";

/**
 * Values that change every frame. This object is created once and mutated in place, so the
 * canvas and the HUD can read it at 60fps without React ever re-rendering.
 */
export interface Rail {
  /** Position along the whole page, in stops. See lib/rail.ts. */
  t: number;
  /** 0-1 as the voice note splits, before `t` starts to move. See lib/split.ts. */
  split: number;
  /** 0-1 over the full document. */
  progress: number;
  /** 0-1 through the pinned floor simulation. */
  sim: number;
  cameraZ: number;
  /** Smoothed scroll velocity, in pixels per frame; signed. */
  v: number;
  /** Pointer in -1..1, already damped by consumers. */
  px: number;
  py: number;
  /** Pointer velocity, smoothed; about 1 for a fast flick, 0 at rest. */
  pvx: number;
  pvy: number;
  /** Seconds since the reveal began; -1 before it. */
  reveal: number;
}

interface SceneState {
  rail: Rail;
  chapter: number;
  /** The vitrine the camera is resting at, or -1 between them. */
  vitrine: number;
  hoveredVitrine: number;
  /** The vitrine the camera has flown into, or -1. */
  exhibit: number;
  exhibitStep: number;
  module: Module;
  simStep: number;
  segment: Segment;
  quarter: number;
  hoveredBar: { maker: number; month: number } | null;
  audio: boolean;
  compiled: boolean;
  revealed: boolean;
  drawer: boolean;
  set: (patch: Partial<Omit<SceneState, "rail" | "set">>) => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  rail: { t: 0, split: 0, progress: 0, sim: 0, cameraZ: 12, v: 0, px: 0, py: 0, pvx: 0, pvy: 0, reveal: -1 },
  chapter: 0,
  vitrine: -1,
  hoveredVitrine: -1,
  exhibit: -1,
  exhibitStep: 0,
  module: "dealmate",
  simStep: 0,
  segment: "volume",
  quarter: 0,
  hoveredBar: null,
  audio: false,
  compiled: false,
  revealed: false,
  drawer: false,
  set: (patch) => set(patch),
}));

if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") Object.assign(window, { __store: useSceneStore });
