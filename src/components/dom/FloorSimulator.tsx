"use client";

import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { tick } from "@/lib/audio";
import { clamp01 } from "@/lib/rail";
import { railListeners } from "@/lib/scroll";
import { track } from "@/lib/track";
import { canPlay, playNote } from "@/lib/voice";
import { type Module, useSceneStore } from "@/store/useSceneStore";

const EASE = [0.22, 1, 0.36, 1] as const;
const fade = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay: 0.12 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

const STEPS: Record<Module, string[]> = {
  dealmate: ["VOICE NOTE", "LEAD AND QUOTE", "FOLLOW-UP"],
  recall: ["STOCK ON FLOOR", "DEMAND SPIKE", "REORDER"],
};

/** A phrase that keeps its identity: spoken in the note, then filed in the card. */
function Phrase({ id, children }: { id: string; children: string }) {
  return (
    <motion.span layoutId={`phrase-${id}`} className="phrase" transition={{ duration: 0.75, ease: EASE }}>
      {children}
    </motion.span>
  );
}

const BARS = Array.from({ length: 72 }, (_, i) => {
  const u = i / 71;
  const pause = Math.abs(u - 0.31) < 0.025 || Math.abs(u - 0.64) < 0.03 ? 0.12 : 1;
  return Math.max(0.07, Math.abs(Math.sin(i * 1.7) * 0.5 + Math.sin(i * 0.61 + 1) * 0.5) * (0.5 + 0.5 * Math.sin(Math.PI * u)) * pause);
});

function VoiceNote() {
  const wave = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(false);
  const [playable, setPlayable] = useState(false);

  const paint = (p: number) => {
    wave.current?.style.setProperty("--p", `${p * 100}%`);
    if (time.current) time.current.textContent = `0:${String(Math.round(p * 12)).padStart(2, "0")}`;
  };
  const fromScroll = () => paint(clamp01(useSceneStore.getState().rail.sim / 0.3));

  // Scroll scrubs the note, unless it is being played; leaving the step stops it.
  useEffect(() => {
    const draw = () => !stop.current && fromScroll();
    draw();
    setPlayable(canPlay());
    railListeners.add(draw);
    return () => {
      railListeners.delete(draw);
      stop.current?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = () => {
    if (stop.current) return stop.current();
    setPlaying(true);
    track("play_sample");
    stop.current = playNote(paint, () => {
      stop.current = null;
      setPlaying(false);
      fromScroll();
    });
  };
  return (
    <motion.div key="note" className="stage note" {...fade}>
      <div className="note-head mono">
        <span className="note-title">
          WHATSAPP VOICE NOTE
          {playable && (
            <button type="button" className="play" aria-pressed={playing} onClick={toggle}>
              <i aria-hidden="true" data-on={playing} />
              {playing ? "STOP" : "PLAY SAMPLE"}
            </button>
          )}
        </span>
        <span>
          <span ref={time}>0:00</span> / 0:12
        </span>
      </div>
      <div ref={wave} className="voice" aria-hidden="true">
        {[0, 1].map((layer) => (
          <div key={layer} className={layer ? "played" : undefined}>
            {BARS.map((h, i) => (
              <i key={i} style={{ height: `${Math.round(h * 100)}%` }} />
            ))}
          </div>
        ))}
      </div>
      <p className="transcript">
        Customer{" "}
        <span className="keep">
          <Phrase id="name">Rajesh</Phrase>,
        </span>{" "}
        interested in{" "}
        <span className="keep">
          <Phrase id="model">450X</Phrase>,
        </span>{" "}
        wants exchange valuation on{" "}
        <span className="keep">
          <Phrase id="exchange">old Activa</Phrase>,
        </span>{" "}
        call back <Phrase id="next">tomorrow 4 PM</Phrase>
      </p>
    </motion.div>
  );
}

function LeadCard() {
  return (
    <motion.div key="lead" className="stage lead" {...fade}>
      <div className="lead-head">
        <div>
          <p className="mono">LEAD AND QUOTE</p>
          <h3>
            <Phrase id="name">Rajesh</Phrase>
          </h3>
        </div>
        <div className="score">
          <span className="mono">PRIORITY SCORE</span>
          <b className="num">82</b>
        </div>
      </div>
      <ul className="signals mono">
        <li>SOURCE: VOICE NOTE, 12S</li>
        <li>LANGUAGE: ENGLISH</li>
        <li>CAPTURED: 4 DETAILS</li>
        <li>STILL TO ASK: 1</li>
      </ul>
      <dl className="fields">
        <div>
          <dt className="mono">MODEL</dt>
          <dd>
            <Phrase id="model">450X</Phrase>
          </dd>
        </div>
        <div>
          <dt className="mono">FINANCING INTENT</dt>
          <dd className="unknown">Not mentioned. Ask on the call</dd>
        </div>
        <div>
          <dt className="mono">EXCHANGE FLAG</dt>
          <dd>
            <Phrase id="exchange">old Activa</Phrase>
          </dd>
        </div>
        <div>
          <dt className="mono">NEXT ACTION</dt>
          <dd>
            Call back <Phrase id="next">tomorrow 4 PM</Phrase>
          </dd>
        </div>
      </dl>
    </motion.div>
  );
}

const FLOOR = [
  ["Rajesh", "450X", "Call, tomorrow 4 PM", true],
  ["Meena", "Rizta", "Test ride, Saturday", false],
  ["Imran", "450S", "Quote sent, no reply", false],
  ["Divya", "Rizta", "Finance papers due", false],
] as const;

function FollowUp() {
  return (
    <motion.div key="follow" className="stage follow" {...fade}>
      <div className="chat">
        <p className="mono">FOLLOW-UP, SENT BY THE REP</p>
        <motion.div
          className="bubble"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: 0.3, duration: 0.5, ease: EASE } }}
        >
          Hi Rajesh, thank you for visiting today. I will call you tomorrow at 4 PM about the 450X. Please keep the Activa&rsquo;s RC handy
          and I will have the exchange value ready.
          <span className="mono">18:42 ✓✓</span>
        </motion.div>
      </div>
      <div className="floor">
        <p className="mono">
          MANAGER FLOOR VIEW <em className="live">LIVE</em>
        </p>
        <ul>
          {FLOOR.map(([name, model, next, fresh], i) => (
            <motion.li
              key={name}
              data-fresh={fresh}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0, transition: { delay: 0.3 + i * 0.07, duration: 0.45, ease: EASE } }}
            >
              <b>{name}</b>
              <span>{model}</span>
              <span>{next}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

const MODELS = ["450X", "450S", "Rizta S", "Rizta Z"];
const COLOURS = [
  ["White", "#FDFDFD"],
  ["Grey", "#8A94A3"],
  ["Black", "#1D222C"],
  ["Blue", "#54749C"],
  ["Green", "#7C9482"],
] as const;
const STOCK = [
  [6, 4, 5, 3, 2],
  [3, 5, 4, 2, 3],
  [5, 7, 4, 4, 3],
  [8, 6, 5, 7, 4],
];
const HOT = [3, 3];

function StockGrid({ step }: { step: number }) {
  return (
    <motion.div key="stock" className="stage stock" data-step={step} {...fade}>
      <div className="stock-head">
        <p className="mono">{step ? "ENQUIRIES UP ON ONE VARIANT" : "UNITS ON FLOOR, BY MODEL AND COLOUR"}</p>
        <AnimatePresence>
          {step === 1 && (
            <motion.p className="mono alert" {...fade}>
              STOCKOUT IN 3 DAYS
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div className="grid" role="table" aria-label="Units on floor">
        <div role="row" className="grid-row mono">
          <span role="columnheader">MODEL</span>
          {COLOURS.map(([c, hex]) => (
            <span role="columnheader" key={c}>
              <i style={{ background: hex }} />
              <em>{c}</em>
            </span>
          ))}
        </div>
        {MODELS.map((m, r) => (
          <div role="row" className="grid-row" key={m}>
            <b role="rowheader">{m}</b>
            {STOCK[r].map((n, c) => {
              const hot = step === 1 && r === HOT[0] && c === HOT[1];
              return (
                <span role="cell" key={c} className="cell num" data-hot={hot} data-dim={step === 1 && !hot}>
                  {hot ? 2 : n}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function Reorder() {
  return (
    <motion.div key="reorder" className="stage follow" {...fade}>
      <div className="order">
        <p className="mono">REORDER RECOMMENDATION</p>
        <h3>Rizta Z, Blue</h3>
        <dl className="fields one">
          <div>
            <dt className="mono">ON FLOOR</dt>
            <dd className="num">2</dd>
          </div>
          <div>
            <dt className="mono">ENQUIRIES, 7 DAYS</dt>
            <dd className="num">11</dd>
          </div>
          <div>
            <dt className="mono">ORDER</dt>
            <dd className="num">8</dd>
          </div>
        </dl>
      </div>
      <div className="chat">
        <p className="mono">TO THE DEALER PRINCIPAL</p>
        <motion.div
          className="bubble"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.3, duration: 0.5, ease: EASE } }}
        >
          Rizta Z in Blue will run out by Saturday. Your Whitefield floor has 5 and has sold none this week. Move 3 across today and order
          8.
          <span className="mono">09:05</span>
        </motion.div>
      </div>
    </motion.div>
  );
}

const METRICS = [
  ["< 15s", "Voice-to-CRM Logging"],
  ["100%", "WhatsApp-Native Floor Adoption"],
  ["0", "New Apps for Sales Reps"],
];

/** Within one product the steps overlap, so phrases can travel from one to the next. */
function Steps({ module, step }: { module: Module; step: number }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {module === "dealmate" && step === 0 && <VoiceNote key="note" />}
      {module === "dealmate" && step === 1 && <LeadCard key="lead" />}
      {module === "dealmate" && step === 2 && <FollowUp key="follow" />}
      {module === "recall" && step < 2 && <StockGrid key="stock" step={step} />}
      {module === "recall" && step === 2 && <Reorder key="reorder" />}
    </AnimatePresence>
  );
}

export function FloorSimulator() {
  const module = useSceneStore((s) => s.module);
  const step = useSceneStore((s) => s.simStep);
  const set = useSceneStore((s) => s.set);
  return (
    <section id="product" aria-label="DealMate and Recall">
      <div className="sheet">
        <div id="floor-pin">
          <div className="pin sim">
            <div className="toggle mono" role="group" aria-label="Choose a product">
              {(["dealmate", "recall"] as const).map((m) => (
                <button key={m} aria-pressed={module === m} onClick={() => (tick(m === "recall" ? 1.08 : 1), set({ module: m }), track("module_switch", { to: m }))}>
                  {module === m && <motion.i layoutId="toggle" transition={{ duration: 0.45, ease: EASE }} />}
                  <span>{m.toUpperCase()}</span>
                </button>
              ))}
            </div>
            <MotionConfig reducedMotion="user">
              <LayoutGroup id="sim">
                <motion.div className="frame" layoutRoot>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={module}
                      className="module"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: 0.3 } }}
                      exit={{ opacity: 0, transition: { duration: 0.16 } }}
                    >
                      <Steps module={module} step={step} />
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </LayoutGroup>
            </MotionConfig>
            <ol className="steps mono">
              {STEPS[module].map((s, i) => (
                <li key={s} data-on={i === step}>
                  {s}
                </li>
              ))}
            </ol>
            <p className="sample">Example showroom, illustrative figures.</p>
          </div>
        </div>
        <div className="metrics-band">
          <dl className="metrics">
            {METRICS.map(([n, label]) => (
              <div key={label}>
                <dd className="num">{n}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
