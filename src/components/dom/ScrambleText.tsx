"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "0123456789/—·+ABCDEFGHKLMNRSTVXZ";

/** Resolves left to right whenever `play` turns true. Writes to the DOM, not to React. */
export function ScrambleText({ text, play, className }: { text: string; play: boolean; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.textContent = text;
    if (!play || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const run = (now: number) => {
      const settled = ((now - start) / 520) * text.length;
      el.textContent = [...text]
        .map((c, i) => (i < settled || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
        .join("");
      if (settled < text.length) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [text, play]);
  return (
    <span className={className}>
      <span className="sr">{text}</span>
      <span ref={ref} aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
