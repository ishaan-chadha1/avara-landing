import { NextResponse } from "next/server";

/** Google's script can take several seconds to wake up. */
export const maxDuration = 30;

const FIELDS = {
  pilot: ["name", "group", "city", "brand", "whatsapp"],
  brief: ["email"],
} as const;

/** A light brake per address. Serverless instances keep their own count, which is enough here. */
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > 5;
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (tooMany(ip)) return fail("Too many requests from here. Please try again in a few minutes.", 429);
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("The request could not be read.", 400);
  }
  if (!body || typeof body !== "object") return fail("The request could not be read.", 400);
  if (body.website) return NextResponse.json({ ok: true }); // honeypot: only bots fill this in

  const kind = body.kind === "pilot" || body.kind === "brief" ? body.kind : null;
  if (!kind) return fail("Unknown request.", 400);
  const clean: Record<string, string> = {};
  for (const f of FIELDS[kind]) {
    const v = typeof body[f] === "string" ? (body[f] as string).trim() : "";
    if (!v || v.length > 160) return fail("Please fill in every field.", 400);
    clean[f] = v;
  }
  if (kind === "pilot") {
    const digits = clean.whatsapp.replace(/\D/g, "").replace(/^(0|91)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) return fail("Enter a 10-digit Indian mobile number.", 400);
    clean.whatsapp = `+91${digits}`;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) {
    return fail("Enter a valid email address.", 400);
  }

  const url = process.env.ENQUIRY_WEBHOOK_URL;
  if (!url) {
    if (process.env.NODE_ENV !== "production" && process.env.ENQUIRY_DRY_RUN) return NextResponse.json({ ok: true, dryRun: true });
    console.error("[enquiry] ENQUIRY_WEBHOOK_URL is not set");
    return fail("Your request was not sent.", 503);
  }
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, ...clean, at: new Date().toISOString(), secret: process.env.ENQUIRY_WEBHOOK_SECRET ?? "" }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) throw new Error(String(r.status));
    // Google Apps Script answers 200 even when it refuses, and a wrongly shared script answers with a
    // sign-in page. Only an explicit { ok: true } counts as delivered.
    const said = (await r.json().catch(() => null)) as { ok?: boolean } | null;
    if (said?.ok !== true) throw new Error("not delivered");
  } catch (e) {
    // The reason only, never what the visitor typed.
    console.error("[enquiry] not delivered:", e instanceof Error ? e.message : "unknown");
    return fail("Your request was not sent.", 502);
  }
  return NextResponse.json({ ok: true });
}
