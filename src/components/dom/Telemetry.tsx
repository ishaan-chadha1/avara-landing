"use client";

import { useEffect, useRef } from "react";
import { tick } from "@/lib/audio";
import { index, MAKERS, MONTHS, nf, quarterTotals, share, units, YEAR } from "@/lib/market";
import { smooth } from "@/lib/rail";
import { track } from "@/lib/track";
import { railListeners } from "@/lib/scroll";
import { type Segment, useSceneStore } from "@/store/useSceneStore";

const VIEWS: { id: Segment; label: string; note: string }[] = [
  { id: "volume", label: "EV 2W UNITS", note: "Bar height is electric two-wheelers registered that month." },
  { id: "share", label: "EV 2W SHARE", note: "Bar height is each maker's share of all electric two-wheelers registered that month." },
  {
    id: "policy",
    label: "POLICY IMPACT",
    note: "PM E-DRIVE support halved on 1 April 2025, from ₹5,000 to ₹2,500 per kWh. Bar height is each maker against its own January to March average.",
  },
];

function Tooltip() {
  const bar = useSceneStore((s) => s.hoveredBar);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const x = Math.min(e.clientX + 18, window.innerWidth - 236);
      const y = Math.max(12, e.clientY - 108);
      el.style.transform = `translate3d(${x}px,${y}px,0)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
    };
  }, []);
  useEffect(() => {
    if (bar) tick(0.95 + (bar.maker / 12) * 0.25);
  }, [bar]);
  return (
    <div ref={ref} className="tooltip mono" data-on={Boolean(bar)} aria-hidden="true">
      {bar && (
        <>
          <p>
            {MAKERS[bar.maker].name} <span>{`${MONTHS[bar.month]} ${YEAR}`}</span>
          </p>
          <b className="num">{nf.format(units(bar.maker, bar.month))}</b>
          <p>
            <span>SHARE</span> {share(bar.maker, bar.month).toFixed(1)}%
          </p>
          <p>
            <span>VS Q1 AVERAGE</span> {Math.round(index(bar.maker, bar.month))}
          </p>
        </>
      )}
    </div>
  );
}

/** The same numbers as the sculpture, for screen readers and anyone who wants to check them. */
function ChartTable() {
  return (
    <details className="as-table">
      <summary className="mono">VIEW AS TABLE</summary>
      <div className="table-wrap" data-lenis-prevent>
        <table>
          <caption>Electric two-wheelers registered per month in {YEAR}, by maker. Source: VAHAN, Telangana not included.</caption>
          <thead>
            <tr>
              <th scope="col">Maker</th>
              {MONTHS.map((m) => (
                <th scope="col" key={m}>
                  {m.slice(0, 1) + m.slice(1).toLowerCase()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MAKERS.map((m) => (
              <tr key={m.name}>
                <th scope="row">{m.name}</th>
                {m.months.map((v, i) => (
                  <td key={i}>{nf.format(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function Telemetry() {
  const segment = useSceneStore((s) => s.segment);
  const quarter = useSceneStore((s) => s.quarter);
  const set = useSceneStore((s) => s.set);
  const held = useRef(false);
  const pin = useRef<HTMLDivElement>(null);

  // Scrolling plays the year. Touching the scrubber takes over until the section is left.
  useEffect(() => {
    const play = () => {
      const s = useSceneStore.getState();
      const { t } = s.rail;
      // Everything here has left before the closing headline arrives.
      const out = Math.max(1 - smooth(5.6, 5.92, t), smooth(6.93, 7.09, t));
      if (pin.current) {
        pin.current.style.opacity = String(1 - out);
        // Faded controls must not catch clicks, but they stay reachable by keyboard (see data-at).
        pin.current.style.pointerEvents = out > 0.5 ? "none" : "";
      }
      if (t < 5.3 || t > 7.6) held.current = false;
      if (held.current || t < 5.3 || t > 7.6) return;
      const q = Math.max(0, Math.min(3, Math.floor((t - 6) * 5)));
      if (q !== s.quarter) s.set({ quarter: q });
    };
    railListeners.add(play);
    return () => void railListeners.delete(play);
  }, []);

  const view = VIEWS.find((v) => v.id === segment)!;
  const q = quarterTotals(quarter);
  return (
    <section id="telemetry" aria-label="Market Engine">
      <div ref={pin} className="pin market" data-at="6.45">
        <header>
          <p className="mono">MARKET ENGINE</p>
          <h2>The country&rsquo;s showroom floor, month by month.</h2>
          <p className="lede">{view.note}</p>
        </header>
        <dl className="readout" aria-live="polite">
          <div>
            <dt className="mono">{`Q${quarter + 1} ${YEAR}, ALL MAKERS`}</dt>
            <dd className="num">{nf.format(q.now)}</dd>
          </div>
          <div>
            <dt className="mono">VS PREVIOUS QUARTER</dt>
            <dd className="num">{q.change === null ? "BASELINE" : `${q.change > 0 ? "+" : "−"}${Math.abs(q.change).toFixed(1)}%`}</dd>
          </div>
          <div>
            <dt className="mono">MOST REGISTERED</dt>
            <dd>{q.leader.name}</dd>
          </div>
        </dl>
        <div className="toolbar mono">
          <div role="group" aria-label="View">
            {VIEWS.map((v) => (
              <button key={v.id} aria-pressed={segment === v.id} onClick={() => (tick(0.95 + VIEWS.indexOf(v) * 0.1), set({ segment: v.id }), track("chart_view", { view: v.id }))}>
                {v.label}
              </button>
            ))}
          </div>
          <div className="scrubber">
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={quarter}
              aria-label="Quarter"
              aria-valuetext={`Q${quarter + 1}`}
              style={{ "--q": quarter / 3 } as React.CSSProperties}
              onChange={(e) => {
                held.current = true;
                tick(1 + Number(e.target.value) * 0.05);
                set({ quarter: Number(e.target.value) });
              }}
            />
            <div aria-hidden="true">
              {[0, 1, 2, 3].map((n) => (
                <span key={n} data-on={n === quarter}>
                  Q{n + 1}
                </span>
              ))}
            </div>
          </div>
        </div>
        <ChartTable />
        <p className="source">Source: VAHAN registrations, calendar {YEAR}, Telangana not included. Twelve makers shown.</p>
      </div>
      <Tooltip />
    </section>
  );
}
