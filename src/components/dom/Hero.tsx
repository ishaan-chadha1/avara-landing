"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { tick } from "@/lib/audio";
import { NOTE } from "@/lib/note";
import { clamp01, smooth } from "@/lib/rail";
import { goTo, goToSplit, openModule, railListeners } from "@/lib/scroll";
import { BEAMS, BEATS, beamFocus, beamLabels, splitLeave } from "@/lib/split";
import { track } from "@/lib/track";
import { useSceneStore } from "@/store/useSceneStore";

const INTENTS = [
  { id: "split", label: "See what one voice note can tell you", go: goToSplit },
  { id: "recall", label: "See your whole sales team in one place", go: () => openModule("recall") },
  { id: "market", label: "See the EV two-wheeler market", go: () => goTo("telemetry") },
];

/** Fades an element and takes it out of reach once it is gone. */
function show(el: HTMLElement | null, k: number, rise = 0) {
  if (!el) return;
  el.style.opacity = String(k);
  el.style.visibility = k < 0.01 ? "hidden" : "";
  if (rise) el.style.translate = `0 ${(1 - k) * rise}px`;
}

export function Hero() {
  const copy = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const spoken = useRef<(HTMLSpanElement | null)[]>([]);
  const revealed = useSceneStore((s) => s.revealed);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The same condition the stylesheet uses for the upright layout.
    const upright = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1)");
    const follow = () => {
      const { t, split } = useSceneStore.getState().rail;
      const s = reduced ? (split > 0.08 ? 1 : 0) : split;
      const out = smooth(BEATS.copyOut[0], BEATS.copyOut[1], s);
      show(copy.current, 1 - out);
      if (copy.current) copy.current.style.translate = `0 ${-out * 36}px`;
      if (cue.current) cue.current.style.opacity = String(1 - smooth(0.01, 0.07, s));

      const stay = 1 - splitLeave(t);
      show(title.current, smooth(0.1, 0.18, s) * stay, 14);
      // On an upright screen the answers take the words' place; on a wide screen both have room.
      show(words.current, smooth(0.12, 0.18, s) * stay * (upright.matches ? 1 - smooth(0.46, 0.52, s) : 1), 14);
      const said = clamp01((s - BEATS.words[0]) / (BEATS.words[1] - BEATS.words[0])) * NOTE.spoken.length;
      spoken.current.forEach((el, i) => el && (el.dataset.said = String(i < said)));
      beamLabels.forEach((el, i) => show(el, smooth(BEATS.labels[i], BEATS.labels[i] + 0.08, s) * stay, 16));
    };
    follow();
    railListeners.add(follow);
    return () => void railListeners.delete(follow);
  }, []);

  return (
    <section id="hero" aria-label="Overview">
      <div className="pin">
        <div ref={copy} className="hero-copy">
          <p className="mono">FOR VEHICLE DEALERS AND TEA EXPORTERS</p>
          <h1>
            Buyers say why they don&rsquo;t buy. <Quiet>We make sure you hear it.</Quiet>
          </h1>
          <p className="lede">
            Your salespeople send a voice note after every customer. Avara keeps what was said, shows what was missed and tells them what to do
            next.
          </p>
          <nav className="intents mono" aria-label="Jump directly to">
            {INTENTS.map(({ id, label, go }) => (
              <button key={id} className="intent-link" onPointerEnter={() => tick(1.04)} onClick={() => (track("intent_link", { to: id }), go())}>
                <span aria-hidden="true">→</span> {label}
              </button>
            ))}
          </nav>
        </div>
        <div className="split">
          <h2 ref={title}>
            <span>One voice note.</span> <span>Three answers.</span>
          </h2>
          <div ref={words} className="split-words">
            <p className="mono">VOICE NOTE, {NOTE.length}</p>
            <p className="said" lang="hi-Latn">
              {NOTE.spoken.map((w, i) => (
                <span key={i} ref={(el) => void (spoken.current[i] = el)}>
                  {w}{" "}
                </span>
              ))}
            </p>
            <p className="gloss">{NOTE.english}</p>
          </div>
          <ul className="beams">
            {BEAMS.map((b, i) => (
              <li
                key={b.id}
                ref={(el) => void (beamLabels[i] = el)}
                style={{ "--beam": b.color } as React.CSSProperties}
                onPointerEnter={() => (tick(1 + i * 0.08), (beamFocus.index = i))}
                onPointerLeave={() => (beamFocus.index = -1)}
              >
                <h3>
                  {b.name} <span>{b.means}</span>
                </h3>
                <p>{b.line}</p>
              </li>
            ))}
          </ul>
        </div>
        <div ref={cue} className="cue mono" data-on={revealed}>
          SCROLL
          <i />
        </div>
      </div>
    </section>
  );
}

function Quiet({ children }: { children: ReactNode }) {
  return <span className="quiet">{children}</span>;
}
