"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

/** Draft: not connected to an email list yet (Shopify / Klaviyo later). */
export function SignupForm() {
  const [state, setState] = React.useState<"idle" | "error" | "done">("idle");

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const email = new FormData(e.currentTarget).get("email");
        setState(typeof email === "string" && /.+@.+\..+/.test(email) ? "done" : "error");
      }}
      className="flex w-full max-w-md flex-col gap-2"
    >
      <Label htmlFor="signup-email">Email</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input id="signup-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" aria-invalid={state === "error" || undefined} aria-describedby="signup-msg" />
        <Button type="submit" className="shrink-0">Notify me</Button>
      </div>
      <p id="signup-msg" className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {state === "error" && <span className="text-destructive">Add a valid email address, like name@example.com.</span>}
        {state === "done" && "You're on the list. (Draft site: this isn't saved anywhere yet.)"}
        {state === "idle" && "One email when the Kickstarter opens. No spam."}
      </p>
    </form>
  );
}
