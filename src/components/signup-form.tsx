"use client";

import * as React from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useSagaStyle } from "./style-provider";

type Props = {
  /** Where on the site the form sits, sent with the sign-up for reporting. */
  source: string;
  edition?: string;
  cta?: string;
  note?: string;
  compact?: boolean;
  className?: string;
};

export function SignupForm({ source, edition, cta = "Get the early-bird price", note = "One email when the Kickstarter opens. Unsubscribe any time.", compact, className }: Props) {
  const { style } = useSagaStyle();
  const id = React.useId();
  const [state, setState] = React.useState<"idle" | "sending" | "error" | "done">("idle");
  const [error, setError] = React.useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError("Add a valid email address, like name@example.com.");
      setState("error");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, source, style, edition }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) throw new Error(data.error);
      track("signup", { source, style, edition: edition ?? "none" });
      setState("done");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong. Try again in a minute.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className={cn("flex items-start gap-3", className)} role="status">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-4" /></span>
        <div>
          <p className="display text-2xl">You&apos;re on the list.</p>
          <p className="text-sm text-muted-foreground">We&apos;ll email you the moment Day Zero goes live, with your early-bird link.</p>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className={cn("flex w-full flex-col gap-2", className)}>
      <Label htmlFor={`${id}-email`} className={compact ? "sr-only" : undefined}>Email</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id={`${id}-email`} name="email" type="email" inputMode="email" placeholder="you@example.com" autoComplete="email" aria-invalid={state === "error" || undefined} aria-describedby={`${id}-msg`} />
        <Button type="submit" className="shrink-0" loading={state === "sending"}>
          {cta} <ArrowRight />
        </Button>
      </div>
      <p id={`${id}-msg`} className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {state === "error" ? <span className="text-destructive">{error}</span> : note}
      </p>
      <p className="text-xs text-muted-foreground">
        We only use your email for Sagas news. <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">Privacy policy</Link>
      </p>
    </form>
  );
}
