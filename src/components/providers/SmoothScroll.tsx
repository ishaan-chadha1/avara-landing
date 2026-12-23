"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { type ReactNode, useEffect } from "react";
import { RECALL_FROM, simStepAt } from "@/lib/journey";
import { clamp01, dwell, SECTIONS } from "@/lib/rail";
import { heroT, splitAt } from "@/lib/split";
import { railListeners, scrollToT, setLenis, setStops } from "@/lib/scroll";
import { track } from "@/lib/track";
import { useSceneStore } from "@/store/useSceneStore";

gsap.registerPlugin(ScrollTrigger);

/** Lenis drives the scroll, GSAP's ticker drives Lenis, ScrollTrigger reads it, and one function
 *  turns the result into rail position. React only hears about changes of chapter or step. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Only the home page is a camera rail; any other page (the 404) scrolls normally.
    if (!document.getElementById("hero")) {
      const { rail, set } = useSceneStore.getState();
      rail.reveal = 1;
      set({ revealed: true });
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduced ? null : new Lenis({ autoRaf: false, syncTouch: true, lerp: 0.09 });
    setLenis(lenis);
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    let stops: number[] = [];
    let furthest = 0;
    let sim: [number, number] = [0, 1];
    const measure = () => {
      const vh = window.innerHeight;
      const y = window.scrollY;
      stops = SECTIONS.flatMap((id) => {
        const r = document.getElementById(id)!.getBoundingClientRect();
        return [r.top + y, r.top + y + Math.max(1, r.height - vh)];
      });
      setStops(stops);
      const s = document.getElementById("floor-pin")!.getBoundingClientRect();
      sim = [s.top + y, Math.max(1, s.height - vh)];
    };

    const update = () => {
      const s = useSceneStore.getState();
      const { rail } = s;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      let i = 0;
      while (i < 8 && y >= stops[i + 1]) i++;
      // The closing section is one screen tall, so the rail ends as it arrives.
      rail.t = i >= 8 ? 8 : i + clamp01((y - stops[i]) / Math.max(1, stops[i + 1] - stops[i]));
      rail.split = i > 0 ? 1 : splitAt(rail.t);
      if (i === 0) rail.t = heroT(rail.t);
      if (max - y < 2) rail.t = 8;
      rail.progress = clamp01(y / Math.max(1, max));
      rail.sim = clamp01((y - sim[0]) / sim[1]);

      const t = rail.t;
      const chapter = t < 1.5 ? 0 : t < 3.5 ? 1 : t < 5.5 ? 2 : t < 7.5 ? 3 : 4;
      let vitrine = -1;
      if (t > 1.78 && t < 3.25) {
        const d = t < 2 ? 0 : t > 3 ? 2 : dwell(t - 2);
        const near = Math.round(d);
        if (Math.abs(d - near) < 0.3) vitrine = near;
      }
      const simStep = simStepAt(rail.sim);
      const patch: Parameters<typeof s.set>[0] = {};
      if (chapter !== s.chapter) {
        patch.chapter = chapter;
        if (chapter > furthest) {
          furthest = chapter;
          track("chapter_reached", { chapter: chapter + 1 });
        }
      }
      if (vitrine !== s.vitrine) patch.vitrine = vitrine;
      if (simStep !== s.simStep) {
        patch.simStep = simStep;
        patch.module = simStep < RECALL_FROM ? "dealmate" : "recall";
      }
      if (s.hoveredBar && (t < 5.75 || t > 7.25)) patch.hoveredBar = null;
      if (Object.keys(patch).length) s.set(patch);
      railListeners.forEach((f) => f());
    };

    measure();
    const trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: update, onRefresh: () => (measure(), update()) });
    lenis?.on("scroll", ScrollTrigger.update);
    const raf = (time: number, delta: number) => {
      if (!lenis) return;
      lenis.raf(time * 1000);
      const { rail } = useSceneStore.getState();
      rail.v += (lenis.velocity - rail.v) * (1 - Math.exp(-delta * 0.007));
      if (Math.abs(rail.v) < 0.001) rail.v = 0;
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    // Keyboard and screen-reader users reach controls that live inside a scroll scene; bring the scene
    // to them, so whatever has focus is also what is on screen.
    const follow = (e: FocusEvent) => {
      const target = e.target as Element;
      // Keyboard focus only: a mouse click on a control already on screen must not move the page.
      if (!target.matches(":focus-visible")) return;
      const at = target.closest<HTMLElement>("[data-at]");
      if (!at || (e.target as Element).closest("dialog")) return;
      // Already on screen (say, focus handed back after closing an exhibit): leave the page where it is.
      if (Number(getComputedStyle(at).opacity) > 0.5 && at.getBoundingClientRect().bottom > 0 && at.getBoundingClientRect().top < innerHeight) return;
      const t = Number(at.dataset.at);
      if (Math.abs(useSceneStore.getState().rail.t - t) > 0.12) scrollToT(t, reduced ? 0 : 1.1);
    };
    document.addEventListener("focusin", follow);
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    observer.observe(document.getElementById("main")!);
    void document.fonts.ready.then(() => ScrollTrigger.refresh());

    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", follow);
      trigger.kill();
      gsap.ticker.remove(raf);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);
  return children;
}
