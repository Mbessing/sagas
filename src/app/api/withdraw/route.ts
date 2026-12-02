import { NextResponse } from "next/server";

/**
 * Withdrawal function (EU right of withdrawal, online button). Emails the shop and sends the
 * customer a receipt on a durable medium (email), as the law asks.
 *
 * Needs, in Vercel:
 *   RESEND_API_KEY   an API key from resend.com (or swap the fetch below for Shopify Flow / another mailer)
 *   WITHDRAW_TO      the shop inbox that handles returns
 *   WITHDRAW_FROM    a sender on a verified domain, like "Sagas <returns@playsagas.com>"
 * Until they are set, the form says it isn't connected and asks the customer to email instead.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Send JSON." }, { status: 400 });
  }
  const name = clean(body.name, 120);
  const email = clean(body.email, 254).toLowerCase();
  const order = clean(body.order, 40);
  const items = clean(body.items, 300) || "The whole order";
  if (!name || !order || !EMAIL.test(email)) {
    return NextResponse.json({ ok: false, error: "Add your name, email and order number." }, { status: 422 });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.WITHDRAW_TO;
  const from = process.env.WITHDRAW_FROM;
  if (!key || !to || !from) {
    console.info("[withdraw] no mailer configured", { order });
    return NextResponse.json({ ok: false, error: "The form isn't connected yet." }, { status: 503 });
  }

  const received = new Date().toLocaleString("en-GB", { timeZone: "Europe/Copenhagen", dateStyle: "long", timeStyle: "short" });
  const summary = `Name: ${name}\nEmail: ${email}\nOrder: ${order}\nReturning: ${items}\nReceived: ${received} (Copenhagen time)`;
  const send = (payload: object) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, ...payload }),
    });

  const [shop, receipt] = await Promise.all([
    send({ to, reply_to: email, subject: `Withdrawal: order ${order}`, text: `A customer has withdrawn from a purchase.\n\n${summary}` }),
    send({
      to: email,
      reply_to: to,
      subject: `We received your withdrawal for order ${order}`,
      text: `Hi ${name},\n\nThis confirms that we received your withdrawal from order ${order} on ${received}.\n\n${summary}\n\nSend the box back within 14 days. We refund you within 14 days of the date above, at the latest when we have the box back or you've shown us you sent it.\n\nSagas`,
    }),
  ]);
  if (!shop.ok || !receipt.ok) {
    console.error("[withdraw] mail error", shop.status, receipt.status);
    return NextResponse.json({ ok: false, error: "We couldn't send it right now." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
