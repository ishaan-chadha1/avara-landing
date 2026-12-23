"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { useSceneStore } from "@/store/useSceneStore";

const CONTROLS = ".pill, .intent-link, .exhibit-step, .exhibit-close, .wa, .toggle button, .steps button, .toolbar button, .switcher button, .explore, .play, .hud-bl, .wordmark, footer button";

/** A hairline ring that trails the pointer and opens over anything that responds. The real cursor
 *  stays. The ring frosts only over the 3D scene: over a button it would blur the label. */
export function CursorReticle() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let seen = false;
    let over: "control" | "card" | "" = "";
    let mode = "";

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        x = tx;
        y = ty;
        seen = true;
      }
      const target = e.target as Element;
      over = target.closest(CONTROLS) ? "control" : target.closest(".vitrine-card") ? "card" : "";
    };
    const leave = () => {
      seen = false;
    };
    const follow = (_: number, dt: number) => {
      const k = 1 - Math.exp(-dt * 0.022);
      x += (tx - x) * k;
      y += (ty - y) * k;
      el.style.transform = `translate3d(${x}px,${y}px,0)`;
      const s = useSceneStore.getState();
      const scene = s.hoveredBar !== null || (s.hoveredVitrine !== -1 && !over);
      const next = !seen || s.drawer || !s.revealed ? "off" : over ? "open" : scene ? "glass" : "rest";
      if (next !== mode) el.dataset.mode = mode = next;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    gsap.ticker.add(follow);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      gsap.ticker.remove(follow);
    };
  }, []);
  return (
    <div ref={ref} className="reticle" data-mode="off" aria-hidden="true">
      <i />
      <b />
    </div>
  );
}
