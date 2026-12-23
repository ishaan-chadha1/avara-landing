"use client";

import { ScrambleText } from "./ScrambleText";
import { tick } from "@/lib/audio";
import { openExhibit } from "./Exhibit";
import { useSceneStore } from "@/store/useSceneStore";

const CARDS = [
  {
    eyebrow: "01 / FLOOR SALES",
    name: "DealMate",
    line: "A salesperson speaks for fifteen seconds after a walk-in. The lead, the quote and the next call are written down before the next customer arrives.",
    spec: "VOICE NOTE → LEAD → FOLLOW-UP",
  },
  {
    eyebrow: "02 / INVENTORY",
    name: "Recall",
    line: "Every model, colour and variant on your floor, watched against what customers are asking for, so the fast mover is reordered before it runs out.",
    spec: "SKU → DEMAND → REORDER",
  },
  {
    eyebrow: "03 / TELEMETRY",
    name: "Market Engine",
    line: "Registrations, subsidy changes and price bands across the country, read as one moving surface beneath your own numbers.",
    spec: "VAHAN → POLICY → PRICE BAND",
  },
];

export const openVitrine = (i: number) => openExhibit(i);

export function Corridor() {
  const active = useSceneStore((s) => s.vitrine);
  const hovered = useSceneStore((s) => s.hoveredVitrine);
  const exhibit = useSceneStore((s) => s.exhibit);
  const set = useSceneStore((s) => s.set);
  return (
    <section id="corridor" aria-label="Products">
      <div className="pin">
        {CARDS.map((c, i) => (
          <article
            key={c.name}
            className="vitrine-card"
            data-side={i === 1 ? "right" : "left"}
            data-on={active === i && exhibit < 0}
            data-at={[2.06, 2.5, 2.94][i]}
            onPointerEnter={() => (tick(1 + i * 0.06), set({ hoveredVitrine: i }))}
            onPointerLeave={() => set({ hoveredVitrine: -1 })}
          >
            <p className="mono">{c.eyebrow}</p>
            <h2>{c.name}</h2>
            <p className="lede">{c.line}</p>
            <ScrambleText className="mono spec" text={c.spec} play={hovered === i || active === i} />
            <button className="mono explore" aria-label={`Explore ${c.name}`} onClick={() => openVitrine(i)}>
              EXPLORE MODULE <span aria-hidden="true">→</span>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
