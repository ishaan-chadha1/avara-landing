import { track as send } from "@vercel/analytics";

/** What the funnel is made of. Names only: nothing a visitor types is ever sent. */
export type Event =
  | "chapter_reached"
  | "intent_link"
  | "exhibit_open"
  | "exhibit_cta"
  | "module_switch"
  | "play_sample"
  | "chart_view"
  | "drawer_open"
  | "pilot_submitted"
  | "brief_submitted"
  | "whatsapp_click"
  | "email_click";

export function track(event: Event, props?: Record<string, string | number | boolean>) {
  try {
    send(event, props);
  } catch {
    /* analytics must never break the page */
  }
  if (process.env.NODE_ENV !== "production") console.debug("[track]", event, props ?? "");
}
