/** The address the site is served from. Link previews need it to be absolute. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3000"
).replace(/\/$/, "");

/** Where enquiries land, and what a visitor is offered if the form cannot deliver. */
export const CONTACT_EMAIL = "core@avaraintelligence.com";

/** A WhatsApp number in international form without "+", e.g. 9198xxxxxxxx. Unset hides the buttons. */
const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

export const whatsappLink = (text: string) => (WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}` : null);

export const PILOT_MESSAGE = "Hi Avara, I run a dealership and would like to know more about a floor pilot.";
