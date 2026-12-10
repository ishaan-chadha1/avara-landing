"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { ScrambleText } from "./ScrambleText";
import { chime, setAudio, tick } from "@/lib/audio";
import { CHAPTERS } from "@/lib/rail";
import { goTo, openModule } from "@/lib/scroll";
import { useSceneStore } from "@/store/useSceneStore";

export function HUD() {
  const chapter = useSceneStore((s) => s.chapter);
  const module = useSceneStore((s) => s.module);
  const audio = useSceneStore((s) => s.audio);
  const set = useSceneStore((s) => s.set);
  const bar = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const z = useRef<HTMLSpanElement>(null);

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

  // Silent unless the visitor has turned audio on.
  useEffect(() => chime(chapter), [chapter]);

  const toggleAudio = () => {
    setAudio(!audio);
    set({ audio: !audio });
  };

  return (
    <div className="hud mono">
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
