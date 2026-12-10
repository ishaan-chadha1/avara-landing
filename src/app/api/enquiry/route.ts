import { NextResponse } from "next/server";

const FIELDS = {
  pilot: ["name", "group", "city", "brand", "whatsapp"],
  brief: ["email"],
} as const;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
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
    return fail("Requests are not open yet. Nothing was sent.", 503);
  }
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, ...clean, at: new Date().toISOString() }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(String(r.status));
  } catch {
    return fail("Your request was not sent. Please try again in a minute.", 502);
  }
  return NextResponse.json({ ok: true });
}
