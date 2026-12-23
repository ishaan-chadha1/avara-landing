"use client";

import { type FormEvent, useState } from "react";
import { tick } from "@/lib/audio";
import { type Problem, sendEnquiry } from "@/lib/enquiry";
import { goTo, openModule } from "@/lib/scroll";
import { CONTACT_EMAIL, PILOT_MESSAGE, whatsappLink } from "@/lib/site";
import { track } from "@/lib/track";
import { FormProblem, PrivacyNote } from "./FormProblem";
import { useSceneStore } from "@/store/useSceneStore";

export function Closing() {
  const set = useSceneStore((s) => s.set);
  const whatsapp = whatsappLink(PILOT_MESSAGE);
  const [brief, setBrief] = useState<"closed" | "open" | "sending" | "sent">("closed");
  const [error, setError] = useState<Problem | null>(null);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBrief("sending");
    const problem = await sendEnquiry(e.currentTarget, "brief");
    setError(problem);
    setBrief(problem ? "open" : "sent");
    if (!problem) track("brief_submitted");
  };
  return (
    <section id="closing" aria-label="Start a pilot">
      <h2>Deploy on your showroom floor in 14 days.</h2>
      <div className="doors">
        <div className="door">
          <p>For Dealers &amp; Exporters</p>
          <div className="door-actions">
            <button className="pill mono" onClick={() => (tick(0.9), set({ drawer: true }))}>
              START A FLOOR PILOT
            </button>
            {whatsapp && (
              <a className="wa mono" href={whatsapp} target="_blank" rel="noopener" onClick={() => track("whatsapp_click", { from: "closing" })}>
                WHATSAPP <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </div>
        <div className="door">
          <p>For Partners &amp; Investors</p>
          {brief === "closed" && (
            <button className="pill ghost mono" onClick={() => (tick(), setBrief("open"))}>
              REQUEST ARCHITECTURE BRIEF
            </button>
          )}
          {(brief === "open" || brief === "sending") && (
            <form className="brief" onSubmit={submit}>
              <input name="email" type="email" aria-label="Work email" placeholder="Work email" autoComplete="email" required autoFocus />
              <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <button className="pill mono" disabled={brief === "sending"}>
                {brief === "sending" ? "SENDING" : "SEND"}
              </button>
            </form>
          )}
          {brief === "sent" && <p role="status">Request received. The brief will come to your inbox.</p>}
          {error && brief !== "sent" && <FormProblem problem={error} />}
          {(brief === "open" || brief === "sending") && <PrivacyNote />}
        </div>
      </div>
      <footer className="mono">
        <span>BENGALURU, INDIA</span>
        <span>
          © 2026 AVARA<span className="wide"> INTELLIGENCE</span>
        </span>
        <a href={`mailto:${CONTACT_EMAIL}`} onClick={() => track("email_click", { from: "footer" })}>
          {CONTACT_EMAIL.toUpperCase()}
        </a>
        {/* A plain link: the text page starts fresh, without the scroll scenes this page is built on. */}
        <a href="/privacy">PRIVACY</a>
        <span className="links">
          <button onClick={() => openModule("dealmate")}>DEALMATE</button>
          <button onClick={() => openModule("recall")}>RECALL</button>
          <button onClick={() => goTo("telemetry")}>MARKET ENGINE</button>
        </span>
      </footer>
    </section>
  );
}
