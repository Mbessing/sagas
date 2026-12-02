"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * The EU "withdrawal function" (Consumer Rights Directive art. 11a, in force from 19 June 2026):
 * an easy-to-find button to withdraw from an online purchase, a short form, then a confirm button.
 * Posts to /api/withdraw, which emails the shop and sends the customer a receipt once configured.
 */
type State = { kind: "idle" | "review" | "sending" } | { kind: "done"; email: string } | { kind: "error"; message: string };

export function WithdrawalForm({ fallbackEmail }: { fallbackEmail: string }) {
  const [state, setState] = React.useState<State>({ kind: "idle" });
  const [fields, setFields] = React.useState({ name: "", email: "", order: "", items: "" });
  const set = (k: keyof typeof fields) => (e: React.ChangeEvent<HTMLInputElement>) => setFields((f) => ({ ...f, [k]: e.target.value }));

  async function confirm() {
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/withdraw", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(fields) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) setState({ kind: "done", email: fields.email });
      else setState({ kind: "error", message: data.error ?? "Something went wrong." });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server." });
    }
  }

  if (state.kind === "done") {
    return (
      <div role="status" className="surface flex flex-col gap-2 p-5">
        <p className="display text-2xl">Withdrawal received.</p>
        <p className="text-muted-foreground">We&apos;ve sent a receipt to {state.email}. Send the box back within 14 days and we&apos;ll refund you within 14 days of today.</p>
      </div>
    );
  }

  const ready = fields.name.trim() && /\S+@\S+\.\S+/.test(fields.email) && fields.order.trim();
  const review = state.kind === "review" || state.kind === "sending";

  return (
    <form
      className="surface flex flex-col gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        if (state.kind === "review") confirm();
        else setState({ kind: "review" });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label">Your name</span>
          <Input required autoComplete="name" value={fields.name} onChange={set("name")} readOnly={review} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label">Email used for the order</span>
          <Input required type="email" autoComplete="email" value={fields.email} onChange={set("email")} readOnly={review} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label">Order number</span>
          <Input required placeholder="#1001" value={fields.order} onChange={set("order")} readOnly={review} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="label">What you&apos;re returning (optional)</span>
          <Input placeholder="All of it" value={fields.items} onChange={set("items")} readOnly={review} />
        </label>
      </div>

      {review && (
        <p className="text-sm text-muted-foreground">
          Check the details above. When you confirm, you withdraw from this purchase and we email you a receipt.
        </p>
      )}
      {state.kind === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message} Email <a href={`mailto:${fallbackEmail}`} className="underline">{fallbackEmail}</a> instead and say you withdraw from order {fields.order || "(your order number)"}. That counts just the same.
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={!ready || state.kind === "sending"}>
          {review ? (state.kind === "sending" ? "Sending…" : "Confirm withdrawal") : "Withdraw from purchase"}
        </Button>
        {review && (
          <Button type="button" size="lg" variant="outline" onClick={() => setState({ kind: "idle" })} disabled={state.kind === "sending"}>
            Edit details
          </Button>
        )}
      </div>
    </form>
  );
}
