"use client";

import { ScrambleText } from "./ScrambleText";
import { tick } from "@/lib/audio";
import { openExhibit } from "./Exhibit";
import { useSceneStore } from "@/store/useSceneStore";

const CARDS = [
  {
    eyebrow: "01 / FOR THE SALESPERSON",
    name: "DealMate",
    line: "Speak for fifteen seconds after a customer leaves. DealMate writes the record, spots what was missed and tells you who to call first.",
    spec: "VOICE NOTE → RECORD → NEXT CALL",
  },
  {
    eyebrow: "02 / FOR THE DEALER",
    name: "Recall",
    line: "Your whole sales team in one view. See who’s losing customers, why, and which one to save today.",
    spec: "TEAM → REASON → CUSTOMER",
  },
  {
    eyebrow: "03 / FOR THE MARKET",
    name: "Market Engine",
    line: "How many electric two-wheelers each maker registered, month by month, so you can read your own floor against the country.",
    spec: "VAHAN → MAKER → MONTH",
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
              LOOK INSIDE <span aria-hidden="true">→</span>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
