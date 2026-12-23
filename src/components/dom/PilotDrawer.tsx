"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { duck } from "@/lib/audio";
import { type Problem, sendEnquiry } from "@/lib/enquiry";
import { PILOT_MESSAGE, whatsappLink } from "@/lib/site";
import { track } from "@/lib/track";
import { lockScroll } from "@/lib/scroll";
import { FormProblem, PrivacyNote } from "./FormProblem";
import { useSceneStore } from "@/store/useSceneStore";

const FIELDS = [
  { name: "name", label: "Name", autoComplete: "name" },
  { name: "group", label: "Company", autoComplete: "organization" },
  { name: "city", label: "City", autoComplete: "address-level2" },
  { name: "brand", label: "What You Sell", autoComplete: "off" },
  { name: "whatsapp", label: "WhatsApp Number", autoComplete: "tel", type: "tel" },
];

export function PilotDrawer() {
  const open = useSceneStore((s) => s.drawer);
  const set = useSceneStore((s) => s.set);
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const whatsapp = whatsappLink(PILOT_MESSAGE);
  const [error, setError] = useState<Problem | null>(null);

  useEffect(() => {
    const d = dialog.current!;
    duck(open);
    if (open && !d.open) {
      d.showModal();
      lockScroll(true, "drawer");
      track("drawer_open");
    } else if (!open && d.open) d.close();
  }, [open]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("sending");
    const problem = await sendEnquiry(e.currentTarget, "pilot");
    setError(problem);
    setState(problem ? "idle" : "sent");
    if (!problem) track("pilot_submitted");
  };

  return (
    <dialog
      ref={dialog}
      className="drawer"
      aria-labelledby="drawer-title"
      data-lenis-prevent
      onClose={() => {
        set({ drawer: false });
        lockScroll(false, "drawer");
        if (state === "sent") setState("idle");
      }}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <div className="drawer-body">
        <button type="button" className="mono close" onClick={() => dialog.current?.close()}>
          CLOSE
        </button>
        {state === "sent" ? (
          <div role="status" className="sent">
            <h2 id="drawer-title">Request received.</h2>
            <p className="lede">We will message you on WhatsApp to fix a time to visit your floor.</p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h2 id="drawer-title">Start a floor pilot</h2>
            <p className="lede">One floor, your own salespeople, fourteen days to set up.</p>
            {FIELDS.map((f) => (
              <label key={f.name}>
                <span>{f.label}</span>
                <input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} maxLength={160} required />
              </label>
            ))}
            <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            {error && <FormProblem problem={error} />}
            <PrivacyNote />
            <button className="pill mono" disabled={state === "sending"}>
              {state === "sending" ? "SENDING" : "REQUEST PILOT"}
            </button>
            {whatsapp && (
              <a className="wa mono" href={whatsapp} target="_blank" rel="noopener" onClick={() => track("whatsapp_click", { from: "drawer" })}>
                OR MESSAGE US ON WHATSAPP <span aria-hidden="true">↗</span>
              </a>
            )}
          </form>
        )}
      </div>
    </dialog>
  );
}
