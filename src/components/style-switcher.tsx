"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { STYLES } from "@/lib/styles";
import { KS_PHASE_KEY, STAGE_PICKS, STAGE_STORAGE_KEY } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useSagaStyle } from "./style-provider";

/** The stage shown in this browser lives on <html data-stage> (boot script in src/lib/site.ts). */
function subscribeStage(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-stage", "data-ks-phase"] });
  return () => mo.disconnect();
}
type Pick = (typeof STAGE_PICKS)[number];
/** The switcher's pick: stage plus, for Kickstarter, the phase (first 48 hours or after). */
function useStage() {
  const id = React.useSyncExternalStore(
    subscribeStage,
    () => {
      const d = document.documentElement.dataset;
      return d.stage === "kickstarter" ? `kickstarter-${d.ksPhase === "after" ? "after" : "48h"}` : (d.stage as string);
    },
    () => "prelaunch",
  );
  const setStage = (p: Pick) => {
    const d = document.documentElement.dataset;
    d.stage = p.stage;
    if (p.phase) d.ksPhase = p.phase;
    try {
      localStorage.setItem(STAGE_STORAGE_KEY, p.stage);
      if (p.phase) localStorage.setItem(KS_PHASE_KEY, p.phase);
      else localStorage.removeItem(KS_PHASE_KEY);
    } catch {}
  };
  const pick = STAGE_PICKS.find((p) => p.id === id);
  return { id, label: pick?.label ?? "Stage", setStage };
}

/** Floating lab bar for trying the styles and launch stages in this browser. Remove before launch. */
export function StyleSwitcher() {
  const { style, setStyle } = useSagaStyle();
  const { id: stageId, label: stageLabel, setStage } = useStage();
  const path = usePathname();
  const onSystem = path.startsWith("/design-system");
  const [open, setOpen] = React.useState(false);
  const current = STYLES.find((s) => s.id === style)?.name ?? "Style";
  if (path.startsWith("/manual")) return null; // the manual builder has its own full-screen UI


  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed z-50 hidden place-items-center rounded-full border border-white/15 bg-[#111]/90 font-[system-ui] text-[13px] text-white opacity-80 shadow-2xl backdrop-blur hover:opacity-100 sm:flex sm:size-auto sm:px-4 sm:py-2 sm:opacity-100"
        style={{ left: "max(0.75rem, env(safe-area-inset-left, 0px))", bottom: "calc(var(--switcher-lift, 0px) + max(0.75rem, env(safe-area-inset-bottom, 0px)))" }}
        aria-expanded={false}
        data-nosnippet
        aria-label={`Style: ${current}, stage: ${stageLabel}`}
      >
        {/* Hidden on phones so it never covers content. */}
        <span>Style: {current} · {stageLabel}</span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      data-nosnippet
      aria-label="Try a style"
      className="fixed z-50 w-[min(26rem,calc(100vw-1.5rem))] rounded-2xl border border-white/15 bg-[#111]/95 p-3 font-[system-ui] text-[13px] text-white shadow-2xl backdrop-blur"
      style={{ left: "max(0.75rem, env(safe-area-inset-left, 0px))", bottom: "calc(var(--switcher-lift, 0px) + max(0.75rem, env(safe-area-inset-bottom, 0px)))" }}
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-white/60">Try a style ({STYLES.length})</span>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-full px-2 py-1 text-white/60 hover:bg-white/10">✕</button>
      </div>
      <div className="grid max-h-[55vh] grid-cols-2 gap-1 overflow-y-auto">
        {STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStyle(s.id)}
            aria-pressed={style === s.id}
            title={s.summary}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
              style === s.id ? "bg-white text-black" : "text-white/85 hover:bg-white/10",
            )}
          >
            <span className="flex shrink-0 overflow-hidden rounded-full ring-1 ring-white/30" aria-hidden>
              {s.swatch.map((c) => <span key={c} className="block h-4 w-2" style={{ background: c }} />)}
            </span>
            <span className="truncate">{s.name}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 mb-1 px-1 text-white/60">Launch stage (only in this browser)</div>
      <div className="grid grid-cols-2 gap-1">
        {STAGE_PICKS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setStage(p)}
            aria-pressed={stageId === p.id}
            className={cn("rounded-lg px-2.5 py-2 transition-colors", stageId === p.id ? "bg-white text-black" : "text-white/85 hover:bg-white/10")}
          >
            {p.label}
          </button>
        ))}
      </div>
      <Link
        onClick={() => setOpen(false)}
        href={onSystem ? "/" : "/design-system"}
        className="mt-2 block rounded-lg px-2.5 py-2 text-center text-white/70 hover:bg-white/10"
      >
        {onSystem ? "Back to the website" : "Open the design system"}
      </Link>
    </div>
  );
}
