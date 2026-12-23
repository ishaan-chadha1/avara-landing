import { CONTACT_EMAIL } from "./site";

export type Kind = "pilot" | "brief";
/** `mailto` is set when the visitor did nothing wrong, so they can still reach us by email. */
export type Problem = { message: string; mailto?: string };

const LABELS: Record<string, string> = { name: "Name", group: "Dealership group", city: "City", brand: "OEM brand", whatsapp: "WhatsApp", email: "Email" };

/** An email with what they already typed, so nobody fills the form in twice. */
export function mailtoFor(kind: Kind, fields: Record<string, unknown>) {
  const subject = kind === "pilot" ? "Floor pilot request" : "Architecture brief request";
  const lines = Object.keys(LABELS)
    .filter((k) => fields[k])
    .map((k) => `${LABELS[k]}: ${String(fields[k])}`);
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\r\n"))}`;
}

export async function sendEnquiry(form: HTMLFormElement, kind: Kind): Promise<Problem | null> {
  const fields = Object.fromEntries(new FormData(form));
  const mailto = mailtoFor(kind, fields);
  try {
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, ...fields }) });
    if (r.ok) return null;
    const { error } = (await r.json().catch(() => ({}))) as { error?: string };
    const message = error ?? "Your request was not sent.";
    return r.status === 400 ? { message } : { message, mailto };
  } catch {
    return { message: "Your request was not sent. Check your connection and try again.", mailto };
  }
}
