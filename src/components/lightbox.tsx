"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { IMAGES, type SlotName } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * Makes an image clickable: opens it full size in an overlay.
 * Pass several slots to page through a set (arrow keys work too).
 * Slots without an image are skipped; if this one has none, nothing is clickable.
 */
export function Zoom({ slots, index = 0, children, className }: { slots: readonly SlotName[]; index?: number; children: React.ReactNode; className?: string }) {
  const images = slots.filter((s) => IMAGES[s].src);
  const start = images.indexOf(slots[index]);
  const [open, setOpen] = React.useState<number | null>(null);

  if (start < 0) return <>{children}</>;

  return (
    <>
      <button type="button" onClick={() => setOpen(start)} className={cn("block w-full cursor-zoom-in text-left", className)} aria-label={`Enlarge: ${IMAGES[slots[index]].alt}`}>
        {children}
      </button>
      {open !== null && <Overlay images={images} index={open} setIndex={setOpen} />}
    </>
  );
}

function Overlay({ images, index, setIndex }: { images: SlotName[]; index: number; setIndex: (i: number | null) => void }) {
  const img = IMAGES[images[index]];
  const many = images.length > 1;
  const go = React.useCallback((d: number) => setIndex((index + d + images.length) % images.length), [index, images.length, setIndex]);
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndex(null);
      if (many && e.key === "ArrowRight") go(1);
      if (many && e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [go, many, setIndex]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={img.alt} className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/90 p-4" onClick={() => setIndex(null)}>
      <button ref={closeRef} type="button" aria-label="Close" className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" onClick={() => setIndex(null)}>
        <X className="size-5" />
      </button>
      {/* One frame size for every image (fits 80% of the screen height), so a set never jumps in size. */}
      <div
        className="relative w-[min(calc(100vw-2rem),calc(80vh*var(--ar)))] md:w-[min(calc(100vw-10rem),calc(80vh*var(--ar)))]"
        style={{ "--ar": `${img.width / img.height}`, aspectRatio: `${img.width} / ${img.height}` } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- full-size original, no resizing wanted */}
        <img src={img.src!} alt={img.alt} width={img.width} height={img.height} className="size-full object-contain" />
        {many && (
          <>
            <button type="button" aria-label="Previous image" className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70 md:-left-14 md:bg-white/10 md:hover:bg-white/20" onClick={() => go(-1)}>
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" aria-label="Next image" className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70 md:-right-14 md:bg-white/10 md:hover:bg-white/20" onClick={() => go(1)}>
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>
      <p className="max-w-2xl text-center text-sm text-white/70" onClick={(e) => e.stopPropagation()}>
        {img.alt}
        {many && <span className="ml-2 tabular-nums">{index + 1} / {images.length}</span>}
      </p>
    </div>,
    document.body,
  );
}
