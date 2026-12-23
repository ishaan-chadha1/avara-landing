"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { lockScroll } from "@/lib/scroll";
import { useSceneStore } from "@/store/useSceneStore";

/** Counts real work: page ready, fonts in, textures loaded, shaders compiled. Then pulls focus. */
export function Preloader() {
  const overlay = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!document.getElementById("hero")) return void setGone(true);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { rail, set } = useSceneStore.getState();
    let fonts = 0;
    let assets = 0;
    let shown = 0;
    let finished = false;
    let timeline: gsap.core.Timeline | undefined;
    const started = performance.now();
    void document.fonts.ready.then(() => (fonts = 1));
    const previous = THREE.DefaultLoadingManager.onProgress;
    THREE.DefaultLoadingManager.onProgress = (_, loaded, total) => (assets = loaded / total);

    const finish = () => {
      finished = true;
      gsap.ticker.remove(step);
      const done = () => {
        set({ revealed: true });
        lockScroll(false, "preloader");
        setGone(true);
      };
      if (reduced) {
        rail.reveal = 1;
        done();
        return;
      }
      rail.reveal = 0;
      const lens = { blur: 24, veil: 1 };
      timeline = gsap
        .timeline({ onComplete: done })
        .to(counter.current, { opacity: 0, duration: 0.2 })
        .to(lens, { veil: 0, duration: 0.45, ease: "power1.out" }, 0.1)
        .to(
          lens,
          {
            blur: 0,
            duration: 1.2,
            ease: "power3.out",
            onUpdate: () => {
              const el = overlay.current;
              if (!el) return;
              el.style.backgroundColor = `rgba(238,241,245,${lens.veil})`;
              el.style.setProperty("backdrop-filter", `blur(${lens.blur}px)`);
              el.style.setProperty("-webkit-backdrop-filter", `blur(${lens.blur}px)`);
            },
          },
          0.1,
        )
        .to(rail, { reveal: 1, duration: 1.2, ease: "power3.out" }, 0.1);
    };

    const step = () => {
      const compiled = useSceneStore.getState().compiled;
      // A stuck driver must not hold the page hostage.
      const late = performance.now() - started > 15000;
      const goal = compiled || late ? 100 : 12 + fonts * 18 + assets * 10 + Math.min(45, (performance.now() - started) / 90);
      shown = Math.min(goal, shown + Math.max(0.6, (goal - shown) * 0.09));
      if (counter.current) counter.current.textContent = String(Math.floor(shown)).padStart(3, "0");
      if (shown >= 100 && !finished) finish();
    };
    gsap.ticker.add(step);
    return () => {
      gsap.ticker.remove(step);
      timeline?.kill();
      THREE.DefaultLoadingManager.onProgress = previous;
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={overlay} className="preloader" role="status" aria-label="Loading">
      <span ref={counter} className="mono" aria-hidden="true">
        000
      </span>
    </div>
  );
}
