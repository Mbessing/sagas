"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { IMAGES, type SlotName } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * Makes an image clickable: opens a full-screen carousel, the same viewer as
 * the Countdown room pages. Swipe or drag (Embla), arrows, Esc / ← / →, tap
 * outside the image to close, and a counter at the bottom.
 * Pass several slots to page through a set; slots without an image are skipped.
 */
/** `clip={false}` for cut-out images (the box spread): the hover zoom grows past the frame instead of cropping the edges. */
export function Zoom({ slots, index = 0, children, className, clip = true }: { slots: readonly SlotName[]; index?: number; children: React.ReactNode; className?: string; clip?: boolean }) {
  const images = slots.filter((s) => IMAGES[s].src);
  const start = images.indexOf(slots[index]);
  const [open, setOpen] = React.useState<number | null>(null);

  if (start < 0) return <>{children}</>;

  return (
    <>
      <button type="button" onClick={() => setOpen(start)} className={cn("block w-full cursor-zoom-in rounded-md text-left", clip && "overflow-hidden", "[&_img]:transition-transform [&_img]:duration-500 [&_img]:ease-out hover:[&_img]:scale-105", className)} aria-label={`Enlarge: ${IMAGES[slots[index]].alt}`}>
        {children}
      </button>
      {open !== null && <Viewer images={images} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Next's image optimizer, so swiping stays smooth (q=75 reuses the grid's cache). */
const opt = (src: string, w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

const ROUND = "absolute z-20 inline-flex size-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60";

function Viewer({ images, start, onClose }: { images: SlotName[]; start: number; onClose: () => void }) {
  const multi = images.length > 1;
  const [emblaRef, embla] = useEmblaCarousel({ loop: multi, startIndex: start, align: "center" });
  const [selected, setSelected] = React.useState(start);
  // Tell a tap from a drag, so swiping never closes the viewer.
  const dragged = React.useRef(false);

  React.useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    const onDown = () => (dragged.current = false);
    const onScroll = () => (dragged.current = true);
    embla.on("select", onSelect).on("pointerDown", onDown).on("scroll", onScroll);
    return () => {
      embla.off("select", onSelect).off("pointerDown", onDown).off("scroll", onScroll);
    };
  }, [embla]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") embla?.scrollPrev();
      else if (e.key === "ArrowRight") embla?.scrollNext();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [embla, onClose]);

  return createPortal(
    // Near-opaque page colour, no backdrop blur (blur re-renders every frame while dragging).
    <div role="dialog" aria-modal="true" aria-label="Image viewer" className="fixed inset-0 z-[100] bg-background/98">
      <div className="h-full w-full overflow-hidden" ref={emblaRef}>
        <div className="flex h-full">
          {images.map((slot) => {
            const img = IMAGES[slot];
            return (
              <div key={slot} className="flex h-full min-w-0 flex-[0_0_100%] items-center justify-center p-3" onClick={() => !dragged.current && onClose()}>
                {/* Every image gets the same frame (94% wide or 90% high, whichever fits), so a set never jumps in size. */}
                {/* eslint-disable-next-line @next/next/no-img-element -- optimizer URL with srcSet, like Countdown */}
                <img
                  src={opt(img.src!, 1920)}
                  srcSet={`${opt(img.src!, 1080)} 1080w, ${opt(img.src!, 1920)} 1920w`}
                  sizes="94vw"
                  alt={img.alt}
                  width={img.width}
                  height={img.height}
                  draggable={false}
                  onClick={(e) => e.stopPropagation()}
                  className="h-auto w-[min(94vw,calc(90svh*var(--ar)))] select-none rounded-md object-contain shadow-2xl"
                  style={{ "--ar": `${img.width / img.height}` } as React.CSSProperties}
                />
              </div>
            );
          })}
        </div>
      </div>

      <button type="button" aria-label="Close" onClick={onClose} className={cn(ROUND, "top-3 right-3")}>
        <X className="size-6" />
      </button>
      {multi && (
        <>
          <button type="button" aria-label="Previous image" onClick={() => embla?.scrollPrev()} className={cn(ROUND, "top-1/2 left-3 -translate-y-1/2 sm:left-5")}>
            <ChevronLeft className="size-7" />
          </button>
          <button type="button" aria-label="Next image" onClick={() => embla?.scrollNext()} className={cn(ROUND, "top-1/2 right-3 -translate-y-1/2 sm:right-5")}>
            <ChevronRight className="size-7" />
          </button>
          <span className="label absolute bottom-5 left-1/2 z-20 -translate-x-1/2 text-xs text-muted-foreground tabular-nums">
            {selected + 1} / {images.length}
          </span>
        </>
      )}
    </div>,
    document.body,
  );
}
