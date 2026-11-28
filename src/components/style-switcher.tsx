"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { STYLES } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useSagaStyle } from "./style-provider";

/** Floating lab bar for trying the five styles. Remove before launch. */
export function StyleSwitcher() {
  const { style, setStyle } = useSagaStyle();
  const path = usePathname();
  const onSystem = path.startsWith("/design-system");
  const [open, setOpen] = React.useState(false);
  const current = STYLES.find((s) => s.id === style)?.name ?? "Style";

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed z-50 rounded-full border border-white/15 bg-[#111]/90 px-4 py-2 font-[system-ui] text-[13px] text-white shadow-2xl backdrop-blur"
        style={{ left: "max(0.75rem, env(safe-area-inset-left, 0px))", bottom: "calc(var(--switcher-lift, 0px) + max(0.75rem, env(safe-area-inset-bottom, 0px)))" }}
        aria-expanded={false}
      >
        Style: {current}
      </button>
    );
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 flex justify-center"
      style={{
        paddingBottom: "calc(var(--switcher-lift, 0px) + max(0.75rem, env(safe-area-inset-bottom, 0px)))",
        paddingLeft: "max(0.75rem, env(safe-area-inset-left, 0px))",
        paddingRight: "max(0.75rem, env(safe-area-inset-right, 0px))",
      }}
    >
      <div
        role="group"
        aria-label="Try a style"
        className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/15 bg-[#111]/90 p-1 font-[system-ui] text-[13px] text-white shadow-2xl backdrop-blur"
      >
        <span className="hidden px-3 text-white/60 sm:inline">Style</span>
        {STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStyle(s.id)}
            aria-pressed={style === s.id}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 transition-colors",
              style === s.id ? "bg-white text-black" : "text-white/80 hover:bg-white/10",
            )}
          >
            {s.name}
          </button>
        ))}
        <span className="mx-1 h-5 w-px shrink-0 bg-white/20" aria-hidden />
        <Link
          onClick={() => setOpen(false)}
          href={onSystem ? "/" : "/design-system"}
          className="shrink-0 rounded-full px-3 py-1.5 text-white/80 hover:bg-white/10"
        >
          {onSystem ? "Website" : "Design system"}
        </Link>
        <button type="button" onClick={() => setOpen(false)} aria-label="Hide style bar" className="shrink-0 rounded-full px-3 py-1.5 text-white/60 hover:bg-white/10">✕</button>
      </div>
    </div>
  );
}
