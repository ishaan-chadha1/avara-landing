import type Lenis from "lenis";
import { SECTIONS } from "./rail";
import { type Module, useSceneStore } from "@/store/useSceneStore";

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => {
  lenis = l;
};

/** Called after every scroll update. For DOM that follows the rail without React renders. */
export const railListeners = new Set<() => void>();

const top = (id: string) => {
  const el = document.getElementById(id);
  return el ? el.getBoundingClientRect().top + window.scrollY : 0;
};

export function scrollTo(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 2, easing: (x) => 1 - Math.pow(1 - x, 4) });
  else window.scrollTo(0, y);
}

export const goTo = (section: (typeof SECTIONS)[number]) => scrollTo(top(section));

export function openModule(module: Module) {
  useSceneStore.getState().set({ module });
  scrollTo(top("floor-pin") + 2);
}

export const lockScroll = (locked: boolean) => {
  if (locked) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle("locked", locked);
};
