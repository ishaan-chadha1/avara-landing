"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { loaded, loading } from "@/lib/loading";
import { lockScroll } from "@/lib/scroll";
import { useSceneStore } from "@/store/useSceneStore";

/** A stuck driver must not hold the page hostage. Seconds, counted only while the tab is visible. */
const PATIENCE = 20;

/** The voice note again, as the thing being loaded. */
const BARS = Array.from({ length: 44 }, (_, i) => {
  const u = i / 43;
  return Math.round(100 * Math.max(0.1, Math.abs(Math.sin(i * 1.7) * 0.55 + Math.sin(i * 0.61 + 1) * 0.45) * (0.35 + 0.65 * Math.sin(Math.PI * u))));
});

/** Counts real work from 0 to 100, then opens onto a hero that is ready to be scrolled. */
export function Preloader() {
  const overlay = useRef<HTMLDivElement>(null);
  const digits = useRef<(HTMLSpanElement | null)[]>([]);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { rail, set } = useSceneStore.getState();
    let shown = 0;
    let waited = 0;
    let timeline: gsap.core.Timeline | undefined;
    lockScroll(true, "preloader");
    void document.fonts.ready.then(() => (loading.fonts = 1));
    // Browsers fetch their voices on first request; ask now so Play has them.
    window.speechSynthesis?.getVoices();

    const open = () => {
      gsap.ticker.remove(step);
      const done = () => {
        lockScroll(false, "preloader");
        setGone(true);
      };
      document.documentElement.classList.add("arrived");
      set({ revealed: true });
      if (reduced) {
        rail.reveal = 1;
        return done();
      }
      rail.reveal = 0;
      timeline = gsap
        .timeline()
        .to(".preloader-mark", { opacity: 0, scale: 0.985, duration: 0.35, ease: "power2.in" }, 0.12)
        .to(overlay.current, { opacity: 0, duration: 0.8, ease: "power2.inOut", onComplete: done }, 0.35)
        .to(rail, { reveal: 1, duration: 1.9, ease: "power3.out" }, 0.4);
    };

    const step = (_: number, delta: number) => {
      const dt = Math.min(delta / 1000, 1);
      waited += dt;
      const ready = useSceneStore.getState().compiled && loading.fonts === 1;
      const goal = ready || waited > PATIENCE ? 100 : Math.min(99, loaded());
      // Glides to the true figure and never past it. Even a cached visit gets to see the count.
      const pace = Math.min(dt, 0.05);
      shown = Math.min(goal, shown + Math.max(70 * pace, (goal - shown) * (1 - Math.exp(-pace * 5))));
      const text = String(Math.floor(shown)).padStart(3, "0");
      digits.current.forEach((el, i) => el && el.textContent !== text[i] && (el.textContent = text[i]));
      overlay.current?.style.setProperty("--p", `${shown}%`);
      if (shown >= 100) open();
    };
    gsap.ticker.add(step);
    return () => {
      gsap.ticker.remove(step);
      timeline?.kill();
      lockScroll(false, "preloader");
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={overlay} className="preloader" role="status" aria-label="Loading">
      <p className="mono preloader-name" aria-hidden="true">
        AVARA INTELLIGENCE
      </p>
      <div className="preloader-mark" aria-hidden="true">
        <p className="count">
          {[0, 1, 2].map((i) => (
            <span key={i} ref={(el) => void (digits.current[i] = el)}>
              0
            </span>
          ))}
        </p>
        <div className="voice">
          {[0, 1].map((layer) => (
            <div key={layer} className={layer ? "played" : undefined}>
              {BARS.map((h, i) => (
                <i key={i} style={{ height: `${h}%`, animationDelay: `${i * 0.045 - 3}s` }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
