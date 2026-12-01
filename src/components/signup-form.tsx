"use client";

import * as React from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useSagaStyle } from "./style-provider";
import { useTierPick } from "@/lib/tier-pick";

type Props = {
  /** Where on the site the form sits, sent with the sign-up for reporting. */
  source: string;
  edition?: string;
  cta?: string;
  /** Line under the field. null hides it. */
  note?: string | null;
  /** inverse: for the accent band (light field, dark button). */
  variant?: "default" | "inverse";
  compact?: boolean;
  className?: string;
};

const TIER_NAMES: Record<string, string> = { digital: "Digital", core: "Core box", collectors: "Collector's box" };

export function SignupForm({ source, edition: editionProp, cta = "Get the early-bird price", note = "One email when the Kickstarter opens. Unsubscribe any time.", variant = "default", compact, className }: Props) {
  const inverse = variant === "inverse";
  const { style } = useSagaStyle();
  const picked = useTierPick();
  /** A product page passes its edition; elsewhere use the tier picked in the box table. */
  const edition = editionProp ?? picked ?? undefined;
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
        <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", inverse ? "bg-background text-foreground" : "bg-primary text-primary-foreground")}><Check className="size-4" /></span>
        <div>
          <p className="display text-2xl">You&apos;re on the list.</p>
          <p className={cn("text-sm", inverse ? "opacity-85" : "text-muted-foreground")}>We&apos;ll email you the moment Day Zero goes live, with your early-bird link.</p>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className={cn("flex w-full flex-col gap-2", className)}>
      {!editionProp && picked && TIER_NAMES[picked] && (
        <p className="label text-xs">Your pick: {TIER_NAMES[picked]}</p>
      )}
      <Label htmlFor={`${id}-email`} className={compact || inverse ? "sr-only" : undefined}>Email</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id={`${id}-email`} name="email" type="email" inputMode="email" placeholder="you@example.com" autoComplete="email" aria-invalid={state === "error" || undefined} aria-describedby={`${id}-msg`} className={inverse ? "h-12 border-0 bg-background text-foreground" : undefined} />
        <Button type="submit" className={cn("shrink-0", inverse && "h-12 bg-foreground text-background hover:bg-foreground/90")} loading={state === "sending"}>
          {cta} <ArrowRight />
        </Button>
      </div>
      {(note !== null || state === "error") && (
        <p id={`${id}-msg`} className={cn("min-h-5 text-sm", inverse ? "opacity-85" : "text-muted-foreground")} aria-live="polite">
          {state === "error" ? <span className={inverse ? "font-semibold" : "text-destructive"}>{error}</span> : note}
        </p>
      )}
      <p className={cn("text-xs", inverse ? "opacity-90" : "text-muted-foreground")}>
        We only use your email for Sagas news. <Link href="/privacy" className="underline underline-offset-2 hover:opacity-100">Privacy policy</Link>
      </p>
    </form>
  );
}
