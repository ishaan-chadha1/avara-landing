"use client";

import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { tick } from "@/lib/audio";
import { STEPS } from "@/lib/journey";
import { NOTE } from "@/lib/note";
import { clamp01 } from "@/lib/rail";
import { goToSim, openModule, railListeners } from "@/lib/scroll";
import { track } from "@/lib/track";
import { canPlay, playNote } from "@/lib/voice";
import { useSceneStore } from "@/store/useSceneStore";
import { Fields } from "./Fields";

const EASE = [0.22, 1, 0.36, 1] as const;
const fade = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay: 0.12 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};
const row = (i: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { delay: 0.22 + i * 0.07, duration: 0.45, ease: EASE } },
});

/** Words that keep their identity: spoken in the note, filed in the record, found again by the dealer
 *  and by the company. */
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

/** Plays the sample note and reports how far it has got, 0-1. One note plays at a time. */
function usePlayer(paint: (p: number) => void, rest: () => void) {
  const stop = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(false);
  const [playable, setPlayable] = useState(false);
  useEffect(() => {
    setPlayable(canPlay());
    return () => stop.current?.();
  }, []);
  const toggle = () => {
    if (stop.current) return stop.current();
    setPlaying(true);
    track("play_sample");
    stop.current = playNote(paint, () => {
      stop.current = null;
      setPlaying(false);
      rest();
    });
  };
  return { playing, playable, toggle, busy: () => stop.current !== null };
}

function PlayButton({ playing, onClick, children = "PLAY SAMPLE" }: { playing: boolean; onClick: () => void; children?: string }) {
  return (
    <button type="button" className="play mono" aria-pressed={playing} onClick={onClick}>
      <i aria-hidden="true" data-on={playing} />
      {playing ? "STOP" : children}
    </button>
  );
}

function Wave({ bars = BARS, innerRef }: { bars?: number[]; innerRef: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={innerRef} className="voice" aria-hidden="true">
      {[0, 1].map((layer) => (
        <div key={layer} className={layer ? "played" : undefined}>
          {bars.map((h, i) => (
            <i key={i} style={{ height: `${Math.round(h * 100)}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function VoiceNote() {
  const wave = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const paint = (p: number) => {
    wave.current?.style.setProperty("--p", `${p * 100}%`);
    if (time.current) time.current.textContent = `0:${String(Math.round(p * NOTE.seconds)).padStart(2, "0")}`;
  };
  // Scroll scrubs the note, unless it is being played.
  const fromScroll = () => paint(clamp01((useSceneStore.getState().rail.sim * STEPS.length) / 0.85));
  const player = usePlayer(paint, fromScroll);
  useEffect(() => {
    const draw = () => !player.busy() && fromScroll();
    draw();
    railListeners.add(draw);
    return () => void railListeners.delete(draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div key="note" className="stage note" {...fade}>
      <div className="note-head mono">
        <span className="note-title">
          AFTER THE CUSTOMER LEAVES
          {player.playable && <PlayButton playing={player.playing} onClick={player.toggle} />}
        </span>
        <span>
          <span ref={time}>0:00</span> / {NOTE.length}
        </span>
      </div>
      <Wave innerRef={wave} />
      <div className="transcript">
        <p lang="hi-Latn">
          <Phrase id="name">Sharma ji</Phrase> aaye the. <Phrase id="likes">Range</Phrase> theek lagi, but <Phrase id="block">price</Phrase> pe issue hai.{" "}
          <Phrase id="with">Papa</Phrase> se discuss karenge. <Phrase id="next">Kal call</Phrase> karna hai.
        </p>
        <p className="gloss">{NOTE.english}</p>
      </div>
    </motion.div>
  );
}

const SHORT = BARS.filter((_, i) => i % 2 === 0);

function CustomerRecord() {
  const wave = useRef<HTMLDivElement>(null);
  const paint = (p: number) => wave.current?.style.setProperty("--p", `${p * 100}%`);
  const player = usePlayer(paint, () => paint(0));
  return (
    <motion.div key="record" className="stage record" {...fade}>
      <div className="lead-head">
        <h3>
          <Phrase id="name">Sharma ji</Phrase>
        </h3>
        <p className="mono">KEPT THREE WAYS</p>
      </div>
      <div className="kept">
        <motion.section {...row(0)}>
          <h4 className="mono">THE RECORDING</h4>
          <Wave innerRef={wave} bars={SHORT} />
          {player.playable && (
            <PlayButton playing={player.playing} onClick={player.toggle}>
              PLAY
            </PlayButton>
          )}
        </motion.section>
        <motion.section {...row(1)}>
          <h4 className="mono">THE EXACT WORDS</h4>
          <blockquote lang="hi-Latn">&ldquo;Range theek lagi, but price pe issue hai.&rdquo;</blockquote>
        </motion.section>
        <motion.section {...row(2)}>
          <h4 className="mono">WHAT IT MEANS</h4>
          <dl>
            <div>
              <dt>Likes</dt>
              <dd>
                <Phrase id="likes">Range</Phrase>
              </dd>
            </div>
            <div>
              <dt>Blocked by</dt>
              <dd>
                <Phrase id="block">Price</Phrase>
              </dd>
            </div>
            <div>
              <dt>Decides with</dt>
              <dd>
                <Phrase id="with">Father</Phrase>
              </dd>
            </div>
            <div>
              <dt>Next step</dt>
              <dd>
                <Phrase id="next">Call tomorrow</Phrase>
              </dd>
            </div>
            <div className="unknown">
              <dt>EMI</dt>
              <dd>Not mentioned. Ask him</dd>
            </div>
          </dl>
        </motion.section>
      </div>
    </motion.div>
  );
}

const CALL = [
  ["avara", "Sharma ji wanted to ask his father. Did you speak today?"],
  ["rep", "Haan, papa ko EMI zyada lag rahi hai."],
  ["avara", "Your finance sheet has a longer EMI. Want it on WhatsApp to share?"],
  ["rep", "Haan, bhej do. Kal subah call karunga."],
] as const;

function NextCall() {
  return (
    <motion.div key="next" className="stage next" {...fade}>
      <div className="today">
        <p className="mono">HIS LIST, THIS MORNING</p>
        <ol>
          {[
            ["Sharma ji", "Call about the price. Offer EMI", true],
            ["Gupta ji", "Test ride at 4", false],
            ["Khan ji", "Send the quote", false],
          ].map(([name, todo, first], i) => (
            <motion.li key={String(name)} data-fresh={first} {...row(i)}>
              <b>{first ? <Phrase id="name">Sharma ji</Phrase> : name}</b>
              <span>{todo}</span>
            </motion.li>
          ))}
        </ol>
      </div>
      <div className="call">
        <p className="mono">
          THE EVENING CALL <em className="soon">COMING SOON</em>
        </p>
        <ul>
          {CALL.map(([who, line], i) => (
            <motion.li key={line} data-who={who} {...row(i + 2)}>
              {line}
            </motion.li>
          ))}
        </ul>
        <motion.p className="saved" {...row(7)}>
          Saved: EMI is the worry. Call tomorrow morning.
        </motion.p>
      </div>
    </motion.div>
  );
}

const TEAM = [
  ["Ravi", 9, 4, true],
  ["Meena", 11, 1, false],
  ["Imran", 7, 2, false],
  ["Divya", 8, 0, false],
] as const;

function Team() {
  return (
    <motion.div key="team" className="stage team" {...fade}>
      <div className="roster">
        <p className="mono">YOUR SALES TEAM, THIS WEEK</p>
        <div role="table" aria-label="Sales team this week">
          <div role="row" className="mono">
            <span role="columnheader">NAME</span>
            <span role="columnheader">CUSTOMERS</span>
            <span role="columnheader">STUCK ON PRICE</span>
          </div>
          {TEAM.map(([name, met, stuck, hot], i) => (
            <motion.div role="row" key={name} data-fresh={hot} {...row(i)}>
              <b role="rowheader">{name}</b>
              <span role="cell" className="num">
                {met}
              </span>
              <span role="cell" className="num">
                {stuck}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="ask">
        <p className="mono">ASK ANYTHING</p>
        <motion.p className="question" {...row(2)}>
          Who is losing customers on price this week?
        </motion.p>
        <motion.div className="answer" {...row(4)}>
          <p>
            <b>Ravi.</b> Four of his nine customers stopped at price, and EMI never came up with any of them.
          </p>
          <p>
            Start with <Phrase id="name">Sharma ji</Phrase>. He&rsquo;s talking to his father, and Ravi promised him a call.
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}

const DEALERS = [
  ["Whitefield", 34, "Price"],
  ["Mysuru", 21, "Waiting time"],
  ["Hubballi", 16, "Exchange value"],
  ["Indiranagar", 9, "Colour not in stock"],
] as const;

function Network() {
  const wave = useRef<HTMLDivElement>(null);
  const paint = (p: number) => wave.current?.style.setProperty("--p", `${p * 100}%`);
  const player = usePlayer(paint, () => paint(0));
  return (
    <motion.div key="network" className="stage network" {...fade}>
      <div className="dealers">
        <p className="mono">CUSTOMERS LOST THIS MONTH, AND WHY</p>
        <ul>
          {DEALERS.map(([name, lost, why], i) => (
            <motion.li key={name} data-fresh={i === 0} {...row(i)}>
              <b>{name}</b>
              <i aria-hidden="true">
                <motion.s initial={{ scaleX: 0 }} animate={{ scaleX: lost / 34, transition: { delay: 0.35 + i * 0.07, duration: 0.9, ease: EASE } }} />
              </i>
              <span className="num">{lost}</span>
              <span>{why}</span>
            </motion.li>
          ))}
        </ul>
      </div>
      <motion.div className="trail" {...row(5)}>
        <p className="mono">FOLLOW ANY NUMBER BACK TO THE CUSTOMER</p>
        <ol>
          <li>Whitefield</li>
          <li>Ravi</li>
          <li>
            <Phrase id="name">Sharma ji</Phrase>
          </li>
          <li className="original">
            {player.playable && (
              <PlayButton playing={player.playing} onClick={player.toggle}>
                HEAR IT
              </PlayButton>
            )}
            <Wave innerRef={wave} bars={SHORT} />
            <span lang="hi-Latn">&ldquo;Price pe issue hai.&rdquo;</span>
          </li>
        </ol>
      </motion.div>
    </motion.div>
  );
}

const SCENES = [VoiceNote, CustomerRecord, NextCall, Team, Network];
const NOTES = [
  "Example customer and figures.",
  "Example customer. What wasn’t said stays marked.",
  "Example customer. The evening call isn’t live yet.",
  "Example dealer and figures.",
  "Example figures. The company view isn’t live yet.",
];

const METRICS = [
  ["< 15s", "Voice-to-CRM Logging"],
  ["100%", "WhatsApp-Native Floor Adoption"],
  ["0", "New Apps for Sales Reps"],
];

export function FloorSimulator() {
  const module = useSceneStore((s) => s.module);
  const step = useSceneStore((s) => s.simStep);
  const Scene = SCENES[step];
  return (
    <section id="product" aria-label="DealMate and Recall">
      <div className="sheet">
        <div id="floor-pin">
          <div className="pin sim">
            <div className="sim-head">
              <h2>
                <span className="mono sim-product">{module.toUpperCase()}</span>
                {["He says it once.", "Nothing he said is lost.", "Ravi knows who to call.", "The dealer sees who’s stuck.", "The company hears the customer."][step]}
              </h2>
              <div className="toggle mono" role="group" aria-label="Choose a product">
                {(["dealmate", "recall"] as const).map((m) => (
                  <button key={m} aria-pressed={module === m} onClick={() => (tick(m === "recall" ? 1.08 : 1), openModule(m), track("module_switch", { to: m }))}>
                    {module === m && <motion.i layoutId="toggle" transition={{ duration: 0.45, ease: EASE }} />}
                    <span>{m.toUpperCase()}</span>
                  </button>
                ))}
              </div>
            </div>
            <MotionConfig reducedMotion="user">
              <LayoutGroup id="sim">
                <motion.div className="frame" layoutRoot>
                  {/* The scenes overlap for a moment, so a phrase can travel from one to the next. */}
                  <AnimatePresence mode="popLayout" initial={false}>
                    <Scene key={step} />
                  </AnimatePresence>
                </motion.div>
              </LayoutGroup>
            </MotionConfig>
            <ol className="steps mono">
              {STEPS.map((s, i) => (
                <li key={s.label} data-on={i === step} data-past={i < step}>
                  <button aria-current={i === step ? "step" : undefined} onClick={() => (tick(1 + i * 0.05), goToSim(i))}>
                    <span>{i === 0 || STEPS[i - 1].who !== s.who ? s.who : "\u00a0"}</span>
                    {s.label}
                  </button>
                </li>
              ))}
            </ol>
            <p className="step-now mono" aria-hidden="true">
              {step + 1} / {STEPS.length} {STEPS[step].who}, {STEPS[step].label}
            </p>
            <p className="sample">{NOTES[step]}</p>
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
          <Fields />
        </div>
      </div>
    </section>
  );
}
