import { NextResponse } from "next/server";

/**
 * Email sign-up. Forwards to Klaviyo when KLAVIYO_PRIVATE_KEY and
 * KLAVIYO_LIST_ID are set in Vercel; otherwise accepts and logs, so the
 * page works before any accounts exist.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let body: { email?: unknown; source?: unknown; style?: unknown; edition?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Send JSON with an email field." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) {
    return NextResponse.json({ ok: false, error: "Add a valid email address, like name@example.com." }, { status: 422 });
  }
  const source = typeof body.source === "string" ? body.source.slice(0, 40) : "unknown";
  const style = typeof body.style === "string" ? body.style.slice(0, 20) : "unknown";
  const edition = typeof body.edition === "string" ? body.edition.slice(0, 20) : undefined;

  const key = process.env.KLAVIYO_PRIVATE_KEY;
  const list = process.env.KLAVIYO_LIST_ID;
  if (!key || !list) {
    console.info("[subscribe] no email provider configured", { source, style, edition });
    return NextResponse.json({ ok: true, stored: false });
  }

  const res = await fetch("https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs", {
    method: "POST",
    headers: {
      Authorization: `Klaviyo-API-Key ${key}`,
      revision: "2024-10-15",
      "content-type": "application/vnd.api+json",
      accept: "application/vnd.api+json",
    },
    body: JSON.stringify({
      data: {
        type: "profile-subscription-bulk-create-job",
        attributes: {
          custom_source: `sagas-site:${source}:${style}${edition ? `:${edition}` : ""}`,
          profiles: {
            data: [{ type: "profile", attributes: { email, subscriptions: { email: { marketing: { consent: "SUBSCRIBED" } } } } }],
          },
        },
        relationships: { list: { data: { type: "list", id: list } } },
      },
    }),
  });

  if (!res.ok) {
    console.error("[subscribe] Klaviyo error", res.status, await res.text());
    return NextResponse.json({ ok: false, error: "We couldn't add you right now. Try again in a minute." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, stored: true });
}
