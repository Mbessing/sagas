"use client";

import * as React from "react";
import { CloudAlert, CloudCheck, CloudOff, CloudUpload, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StoreKind } from "@/lib/manual/store";
import { Tip } from "./ui";

/** Save state as one small icon, like Docs' cloud: the words live in the tooltip. */
export function SavePill({ store, changes, saving, error, restored, onSave }: { store: StoreKind; changes: number; saving: string; error: string; restored: boolean; onSave: () => void }) {
  let icon = <CloudCheck />;
  let tip = store === "github" ? "Saved to GitHub" : "Saved";
  let tone = "text-muted-foreground";
  if (saving === "saving") {
    icon = <LoaderCircle className="animate-spin" />;
    tip = "Saving…";
  } else if (saving === "error") {
    icon = <CloudAlert />;
    tone = "text-primary";
    tip = `Not saved · click to retry${error ? `. ${error.length > 90 ? error.slice(0, 88) + "…" : error}` : ""}`;
  } else if (store === "read-only") {
    icon = <CloudOff />;
    tip = changes ? "Saving is off · draft kept in this browser" : "Saving is off here";
  } else if (changes) {
    icon = <CloudUpload />;
    tip = restored ? "Unsaved draft from last time · click to save" : "Unsaved changes · click to save";
  }
  const canSave = store !== "read-only" && changes > 0 && saving !== "saving";
  return (
    <Tip label={tip}>
      <button
        type="button"
        aria-label={tip}
        onClick={canSave ? onSave : undefined}
        className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-lg outline-none [&_svg]:size-[18px]", canSave ? "hover:bg-muted" : "cursor-default", tone)}
      >
        {icon}
      </button>
    </Tip>
  );
}
