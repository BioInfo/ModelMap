// "Report an error" endpoint. Sends a user's correction to the maintainer via Resend.
// The only server secret in the app (RESEND_API_KEY, set as a Vercel env var, never in
// the repo). Corrections are the most valuable contribution to a curation atlas, so this
// is a first-class path, not an afterthought. Degrades to 503 when unconfigured.
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RESEND_KEY = process.env.RESEND_API_KEY || "";
const TO = process.env.REPORT_TO || "";
const FROM = process.env.REPORT_FROM || "ModelMap <modelmap@rundatarun.io>";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const validEmail = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);

export async function POST(req: NextRequest) {
  if (!RESEND_KEY || !TO)
    return NextResponse.json({ error: "reporting is not configured" }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object") throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "expected JSON body" }, { status: 400 });
  }

  // Honeypot: a hidden field real users never fill. Silently accept to not tip off bots.
  if (typeof body.website === "string" && body.website.trim())
    return NextResponse.json({ ok: true });

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 8)
    return NextResponse.json({ error: "please describe the error (a few words)" }, { status: 400 });
  if (message.length > 4000)
    return NextResponse.json({ error: "message too long" }, { status: 400 });

  const context = (typeof body.context === "string" ? body.context : "").slice(0, 500).trim();
  const reporter = (typeof body.email === "string" ? body.email : "").slice(0, 200).trim();
  const hasReply = validEmail(reporter);

  const html =
    `<h2 style="font-family:system-ui">ModelMap error report</h2>` +
    `<p><strong>What's wrong:</strong><br>${esc(message).replace(/\n/g, "<br>")}</p>` +
    (context ? `<p><strong>Where (card / page):</strong> ${esc(context)}</p>` : "") +
    `<p><strong>Reporter:</strong> ${hasReply ? esc(reporter) : "(not provided)"}</p>` +
    `<p style="color:#888"><small>via modelmap.vercel.app</small></p>`;

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: TO,
        subject: "ModelMap error report",
        html,
        ...(hasReply ? { reply_to: reporter } : {}),
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) {
      // Resend's error text can name the recipient address, so log it and keep it off the wire.
      console.error(`report: resend HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return NextResponse.json({ error: `send failed (${r.status})` }, { status: 502 });
    }
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "send failed" },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
