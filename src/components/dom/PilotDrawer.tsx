"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { duck } from "@/lib/audio";
import { sendEnquiry } from "@/lib/enquiry";
import { lockScroll } from "@/lib/scroll";
import { useSceneStore } from "@/store/useSceneStore";

const FIELDS = [
  { name: "name", label: "Name", autoComplete: "name" },
  { name: "group", label: "Dealership Group", autoComplete: "organization" },
  { name: "city", label: "City", autoComplete: "address-level2" },
  { name: "brand", label: "OEM Brand", autoComplete: "off" },
  { name: "whatsapp", label: "WhatsApp Number", autoComplete: "tel", type: "tel" },
];

export function PilotDrawer() {
  const open = useSceneStore((s) => s.drawer);
  const set = useSceneStore((s) => s.set);
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = dialog.current!;
    duck(open);
    if (open && !d.open) {
      d.showModal();
      lockScroll(true);
    } else if (!open && d.open) d.close();
  }, [open]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("sending");
    const problem = await sendEnquiry(e.currentTarget, "pilot");
    setError(problem);
    setState(problem ? "idle" : "sent");
  };

  return (
    <dialog
      ref={dialog}
      className="drawer"
      aria-labelledby="drawer-title"
      data-lenis-prevent
      onClose={() => {
        set({ drawer: false });
        lockScroll(false);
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
            <p className="lede">One showroom, your own salespeople, fourteen days to set up.</p>
            {FIELDS.map((f) => (
              <label key={f.name}>
                <span>{f.label}</span>
                <input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} maxLength={160} required />
              </label>
            ))}
            <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button className="pill mono" disabled={state === "sending"}>
              {state === "sending" ? "SENDING" : "REQUEST PILOT"}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
