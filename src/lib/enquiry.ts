export async function sendEnquiry(form: HTMLFormElement, kind: "pilot" | "brief"): Promise<string | null> {
  const body = { kind, ...Object.fromEntries(new FormData(form)) };
  try {
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) return null;
    const { error } = (await r.json()) as { error?: string };
    return error ?? "Your request was not sent. Please try again.";
  } catch {
    return "Your request was not sent. Check your connection and try again.";
  }
}
