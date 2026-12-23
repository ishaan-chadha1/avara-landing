import type Lenis from "lenis";
import { RECALL_FROM, simAt } from "./journey";
import { SECTIONS } from "./rail";
import { heroScroll } from "./split";
import { type Module, useSceneStore } from "@/store/useSceneStore";

let lenis: Lenis | null = null;
/** Several things can hold the page still at once (the loader, the drawer, an open exhibit). It moves
 *  again only when every one of them has let go. */
const holds = new Set<string>();
export const setLenis = (l: Lenis | null) => {
  lenis = l;
  if (holds.size) l?.stop();
};

/** Called after every scroll update. For DOM that follows the rail without React renders. */
export const railListeners = new Set<() => void>();

const top = (id: string) => {
  const el = document.getElementById(id);
  return el ? el.getBoundingClientRect().top + window.scrollY : 0;
};

/** Page offsets of each rail stop, kept current by SmoothScroll. */
let stops: number[] = [];
export const setStops = (s: number[]) => {
  stops = s;
};

/** Anything that takes over the screen closes before the page moves. */
let beforeScroll = () => {};
export const onBeforeScroll = (f: () => void) => {
  beforeScroll = f;
};

export function scrollTo(y: number, duration = 2) {
  beforeScroll();
  if (lenis) lenis.scrollTo(y, { duration, easing: (x) => 1 - Math.pow(1 - x, 4), force: true });
  else window.scrollTo(0, y);
}

/** Scroll so the rail sits at `t`. */
export function scrollToT(t: number, duration = 1.4) {
  if (stops.length < 10) return;
  const i = Math.min(8, Math.floor(t));
  const along = i === 0 ? heroScroll(0, t) : t - i;
  scrollTo(stops[i] + (stops[Math.min(9, i + 1)] - stops[i]) * along, duration);
}

/** Off the home page (the 404), product links go home instead of scrolling a page that isn't there. */
const home = () => !document.getElementById("hero") && (location.assign("/"), true);

export const goTo = (section: (typeof SECTIONS)[number]) => home() || scrollTo(top(section));

export function openModule(module: Module) {
  if (home()) return;
  goToSim(module === "recall" ? RECALL_FROM : 0);
}

/** One step of the customer's journey through the product section. */
export function goToSim(step: number) {
  const pin = document.getElementById("floor-pin");
  if (pin) scrollTo(top("floor-pin") + 2 + (pin.offsetHeight - window.innerHeight) * simAt(step));
}

/** The moment the three beams have landed. */
export const goToSplit = () => home() || scrollTo(stops[1] * heroScroll(0.86), 3.4);

export const lockScroll = (locked: boolean, by = "page") => {
  if (locked) holds.add(by);
  else holds.delete(by);
  if (holds.size) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle("locked", holds.size > 0);
};
