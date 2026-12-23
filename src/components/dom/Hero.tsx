"use client";

import { useEffect, useRef } from "react";
import { smooth } from "@/lib/rail";
import { tick } from "@/lib/audio";
import { track } from "@/lib/track";
import { goTo, openModule, railListeners } from "@/lib/scroll";
import { useSceneStore } from "@/store/useSceneStore";

const INTENTS = [
  { label: "Capture showroom voice notes", go: () => openModule("dealmate") },
  { label: "Prevent fast-mover stockouts", go: () => openModule("recall") },
  { label: "Track VAHAN EV registrations", go: () => goTo("telemetry") },
];

export function Hero() {
  const copy = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const revealed = useSceneStore((s) => s.revealed);
  useEffect(() => {
    const follow = () => {
      const { t } = useSceneStore.getState().rail;
      const out = smooth(0.4, 0.78, t);
      if (copy.current) {
        copy.current.style.opacity = String(1 - out);
        // Faded links must not stay clickable over the scene.
        copy.current.style.visibility = out === 1 ? "hidden" : "";
        copy.current.style.translate = `0 ${-out * 36}px`;
      }
      if (cue.current) cue.current.style.opacity = String(1 - smooth(0.02, 0.2, t));
    };
    railListeners.add(follow);
    return () => void railListeners.delete(follow);
  }, []);
  return (
    <section id="hero" aria-label="Overview">
      <div className="pin">
        <div ref={copy} className="hero-copy">
          <p className="mono">SYSTEMS FOR AUTOMOTIVE RETAIL</p>
          <h1>Operating intelligence for India&rsquo;s dealership floor.</h1>
          <p className="lede">
            Turning showroom voice notes, SKU movements, and live registration data into daily execution.
          </p>
          <nav className="intents mono" aria-label="Jump directly to">
            <p aria-hidden="true">JUMP DIRECTLY TO</p>
            {INTENTS.map(({ label, go }, i) => (
              <button key={label} className="intent-link" onPointerEnter={() => tick(1.04)} onClick={() => (track("intent_link", { to: ["dealmate", "recall", "market"][i] }), go())}>
                <span aria-hidden="true">→</span> {label}
              </button>
            ))}
          </nav>
        </div>
        <div ref={cue} className="cue mono" data-on={revealed}>
          SCROLL TO ENTER
          <i />
        </div>
      </div>
    </section>
  );
}
