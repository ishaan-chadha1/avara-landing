"use client";

import gsap from "gsap";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ScrambleText } from "./ScrambleText";
import { chime, setAudio, tick } from "@/lib/audio";
import { CHAPTERS } from "@/lib/rail";
import { goTo, openModule, railListeners } from "@/lib/scroll";
import { useSceneStore } from "@/store/useSceneStore";

export function HUD() {
  const pathname = usePathname();
  const chapter = useSceneStore((s) => s.chapter);
  const module = useSceneStore((s) => s.module);
  const audio = useSceneStore((s) => s.audio);
  const set = useSceneStore((s) => s.set);
  const bar = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const z = useRef<HTMLSpanElement>(null);
  const hud = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const draw = () => {
      const { rail } = useSceneStore.getState();
      if (!bar.current || !pct.current || !z.current) return;
      bar.current.style.transform = `scaleY(${rail.progress})`;
      const p = `${String(Math.round(rail.progress * 100)).padStart(3, "0")}%`;
      const d = `Z: ${rail.cameraZ.toFixed(2)}`;
      if (pct.current.textContent !== p) pct.current.textContent = p;
      if (z.current.textContent !== d) z.current.textContent = d;
    };
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, []);

  // Text scrolls under the instruments only after the product scenes. Lay paper behind them there.
  useEffect(() => {
    // The foot lets go as the next scene rises into view, the head only once the last line has passed under it.
    const veil = () => {
      if (!hud.current) return;
      const { sim, t } = useSceneStore.getState().rail;
      const after = sim >= 1;
      const next = after && t >= 5.02 ? (document.getElementById("telemetry")?.getBoundingClientRect().top ?? 0) : Infinity;
      hud.current.dataset.head = String(after && next > 100);
      hud.current.dataset.foot = String(after && t < 5.02);
    };
    railListeners.add(veil);
    return () => void railListeners.delete(veil);
  }, []);

  // Silent unless the visitor has turned audio on.
  useEffect(() => chime(chapter), [chapter]);

  const toggleAudio = () => {
    setAudio(!audio);
    set({ audio: !audio });
  };

  // A page of text needs no instruments over it.
  if (pathname === "/privacy") return null;
  return (
    <div ref={hud} className="hud mono">
      <div className="hud-tl">
        <button className="wordmark" onClick={() => goTo("hero")}>
          AVARA INTELLIGENCE
        </button>
        <ScrambleText className="chapter" text={`0${chapter + 1} / ${CHAPTERS[chapter]}`} play />
      </div>
      <nav className="hud-tr" aria-label="Products">
        <div className="switcher">
          <button data-on={chapter === 2 && module === "dealmate"} onClick={() => (tick(), openModule("dealmate"))}>
            DEALMATE
          </button>
          <i />
          <button data-on={chapter === 2 && module === "recall"} onClick={() => (tick(1.08), openModule("recall"))}>
            RECALL
          </button>
          <i />
          <button data-on={chapter === 3} onClick={() => (tick(1.16), goTo("telemetry"))}>
            MARKET ENGINE
          </button>
        </div>
        <button className="pill" onClick={() => (tick(0.9), set({ drawer: true }))}>
          BOOK PILOT
        </button>
      </nav>
      <button className="hud-bl" aria-pressed={audio} onClick={toggleAudio}>
        <span className="wave" data-on={audio} aria-hidden="true">
          <b />
          <b />
          <b />
        </span>
        AUDIO: {audio ? "ON" : "OFF"}
      </button>
      <div className="hud-br" aria-hidden="true">
        <div>
          <span ref={pct}>000%</span>
          <span ref={z}>Z: 12.00</span>
        </div>
        <span className="rail">
          <span ref={bar} />
        </span>
      </div>
    </div>
  );
}
