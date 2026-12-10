"use client";

import { useEffect, useRef } from "react";
import { smooth } from "@/lib/rail";
import { railListeners } from "@/lib/scroll";
import { useSceneStore } from "@/store/useSceneStore";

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
        </div>
        <div ref={cue} className="cue mono" data-on={revealed}>
          SCROLL TO ENTER
          <i />
        </div>
      </div>
    </section>
  );
}
