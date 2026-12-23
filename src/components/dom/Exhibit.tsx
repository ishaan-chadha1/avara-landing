"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { chime, tick } from "@/lib/audio";
import { MAKERS, MONTHS, nf, TOTALS, YEAR } from "@/lib/market";
import { goTo, lockScroll, onBeforeScroll, openModule } from "@/lib/scroll";
import { track } from "@/lib/track";
import { useSceneStore } from "@/store/useSceneStore";

const EASE = [0.22, 1, 0.36, 1] as const;

const total = TOTALS.reduce((a, b) => a + b, 0);
const leader = MAKERS.map((m) => ({ name: m.name, units: m.months.reduce((a, b) => a + b, 0) })).sort((a, b) => b.units - a.units)[0];
const peak = TOTALS.indexOf(Math.max(...TOTALS));
const lakh = (n: number) => `${(n / 100000).toFixed(1)} lakh`;

const EXHIBITS = [
  {
    eyebrow: "EXHIBIT 01 / DEALMATE",
    title: "Fifteen seconds after every walk-in.",
    steps: [
      ["SPEAK", "The salesperson records a short voice note on the phone already in their pocket. No new app, no typing on the floor."],
      ["FILE", "Name, model, exchange and the promised call-back are pulled out and written into the lead. What wasn't said stays marked unknown."],
      ["FOLLOW UP", "A ready message for the rep to send, and the manager's floor view updates before the next customer walks in."],
    ],
    cta: "SEE IT ON THE FLOOR",
    go: () => openModule("dealmate"),
  },
  {
    eyebrow: "EXHIBIT 02 / RECALL",
    title: "The fast mover, reordered before it runs out.",
    steps: [
      ["WATCH", "Every model, colour and variant on the floor, counted against what customers are asking for that week."],
      ["WARN", "When enquiries outrun stock on one variant, it lifts and lights, days before the last unit leaves."],
      ["MOVE", "Transfer from the branch that isn't selling it, or reorder, sent to the dealer principal in one line."],
    ],
    cta: "SEE IT ON THE FLOOR",
    go: () => openModule("recall"),
  },
  {
    eyebrow: "EXHIBIT 03 / MARKET ENGINE",
    title: "The country's floor, under your own numbers.",
    steps: [
      ["REGISTER", `${lakh(total)} electric two-wheelers were registered on VAHAN in ${YEAR}, across every state except Telangana.`],
      ["LEAD", `${leader.name} registered the most: ${nf.format(leader.units)}. The busiest month was ${MONTHS[peak].slice(0, 1)}${MONTHS[peak].slice(1).toLowerCase()}, with ${nf.format(TOTALS[peak])}.`],
      ["READ", "Policy changes and price bands land as a moving surface, so your own floor is read against the market, not in isolation."],
    ],
    cta: "OPEN THE MARKET CHART",
    go: () => goTo("telemetry"),
  },
] as const;

export function openExhibit(i: number) {
  const s = useSceneStore.getState();
  if (s.exhibit === i) return;
  opener = document.activeElement as HTMLElement | null;
  tick(0.86);
  chime(i + 1);
  track("exhibit_open", { exhibit: ["dealmate", "recall", "market"][i] });
  lockScroll(true, "exhibit");
  s.set({ exhibit: i, hoveredVitrine: -1 });
}

let opener: HTMLElement | null = null;
export function closeExhibit() {
  const s = useSceneStore.getState();
  if (s.exhibit < 0) return;
  tick(1.1);
  lockScroll(false, "exhibit");
  s.set({ exhibit: -1 });
  // The card that opened it is hidden until the camera is back; return focus once it shows.
  const back = opener;
  opener = null;
  setTimeout(() => back?.isConnected && back.focus({ preventScroll: true }), 700);
}

export function Exhibit() {
  const exhibit = useSceneStore((s) => s.exhibit);
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const x = exhibit >= 0 ? EXHIBITS[exhibit] : null;

  // Leaving by any route (a menu link, a scroll) closes the exhibit first.
  useEffect(() => onBeforeScroll(closeExhibit), []);

  useEffect(() => {
    if (exhibit < 0) return;
    setStep(0);
    const t = setTimeout(() => close.current?.focus({ preventScroll: true }), 650);
    // Scrolling or swiping means "take me back".
    let pushed = 0;
    // Gestures inside the story panel scroll the panel; only gestures on the scene mean "back".
    const onPanel = (e: Event) => (e.target as Element).closest?.(".exhibit");
    const wheel = (e: WheelEvent) => {
      if (onPanel(e)) return;
      pushed += Math.abs(e.deltaY);
      if (pushed > 140) closeExhibit();
    };
    let y0 = 0;
    let fromPanel = false;
    const start = (e: TouchEvent) => {
      y0 = e.touches[0].clientY;
      fromPanel = Boolean(onPanel(e));
    };
    const move = (e: TouchEvent) => !fromPanel && Math.abs(e.touches[0].clientY - y0) > 60 && closeExhibit();
    const key = (e: KeyboardEvent) => {
      // The pilot drawer handles its own Esc.
      if (useSceneStore.getState().drawer) return;
      if (e.key === "Escape" || ["PageDown", "PageUp", " ", "ArrowDown", "ArrowUp"].includes(e.key) && !(e.target as Element).closest("button, a")) {
        e.preventDefault();
        closeExhibit();
      }
    };
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("keydown", key);
    };
  }, [exhibit]);

  // The story tells itself, one step at a time, unless the visitor is reading or prefers stillness.
  useEffect(() => {
    if (exhibit < 0 || held || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setStep((s) => (s + 1) % 3), 3600);
    return () => clearInterval(id);
  }, [exhibit, held]);

  useEffect(() => void useSceneStore.getState().set({ exhibitStep: step }), [step]);

  return (
    <AnimatePresence>
      {x && (
        <motion.aside
          key={exhibit}
          className="exhibit"
          data-lenis-prevent
          data-side={exhibit === 1 ? "right" : "left"}
          role="dialog"
          aria-modal="false"
          aria-label={x.eyebrow}
          initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE, delay: 0.45 } }}
          exit={{ opacity: 0, y: 12, filter: "blur(6px)", transition: { duration: 0.3 } }}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
        >
          <div className="exhibit-head">
            <p className="mono">{x.eyebrow}</p>
            <button ref={close} className="mono exhibit-close" onClick={closeExhibit}>
              BACK TO THE HALL <span aria-hidden="true">ESC</span>
            </button>
          </div>
          <h2>{x.title}</h2>
          <ol className="exhibit-steps">
            {x.steps.map(([label, text], i) => (
              <li key={label} data-on={i === step}>
                <button className="exhibit-step" aria-current={i === step} onClick={() => (tick(1 + i * 0.05), setHeld(true), setStep(i))}>
                  <span className="mono">
                    0{i + 1} / {label}
                  </span>
                  <i aria-hidden="true">{i === step && !held && <motion.b initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 3.6, ease: "linear" }} />}</i>
                </button>
                <motion.p initial={false} animate={{ height: i === step ? "auto" : 0, opacity: i === step ? 1 : 0 }} transition={{ duration: 0.5, ease: EASE }}>
                  {text}
                </motion.p>
              </li>
            ))}
          </ol>
          <button
            className="pill mono"
            onClick={() => {
              track("exhibit_cta", { exhibit: ["dealmate", "recall", "market"][exhibit] });
              x.go();
            }}
          >
            {x.cta} <span aria-hidden="true">→</span>
          </button>
          {exhibit === 2 && <p className="exhibit-note">VAHAN registrations, calendar {YEAR}. Telangana not included.</p>}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
