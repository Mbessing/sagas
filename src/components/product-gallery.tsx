"use client";

import * as React from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { IMAGES, type SlotName } from "@/lib/images";
import { EDITION_EVENT } from "@/lib/tier-pick";
import { Zoom } from "./lightbox";
import { cn } from "@/lib/utils";

export type GallerySlide = {
  slot: SlotName;
  label: string;
  /** Never crop (cut-out renders). */
  contain?: boolean;
  /** Show inside a tablet frame: the digital edition's files. */
  tablet?: boolean;
};

/**
 * One-shot gallery, the common product-page pattern:
 * one big image you can swipe or drag through, with the next image peeking in on phones,
 * and all thumbnails under it on every screen. Tap the big image for full screen.
 * Each edition has its own set of pictures; picking an edition in the buy box swaps the set.
 * Every slide sits in the same 4:3 frame, so the buy box beside it never jumps.
 */
export function ProductGallery({ sets, initial }: { sets: Record<string, readonly GallerySlide[]>; initial: string }) {
  const [setId, setSetId] = React.useState(sets[initial] ? initial : Object.keys(sets)[0]);
  const items = sets[setId].filter((s) => IMAGES[s.slot].src);
  const slots = items.map((s) => s.slot);
  const [emblaRef, embla] = useEmblaCarousel({ loop: false, align: "start" });
  const [selected, setSelected] = React.useState(0);

  React.useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    embla.on("select", onSelect).on("reInit", onSelect);
    return () => { embla.off("select", onSelect).off("reInit", onSelect); };
  }, [embla]);

  // Edition picked in the buy box → show that edition's pictures from the first one.
  React.useEffect(() => {
    const onEdition = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (sets[id]) setSetId(id);
    };
    window.addEventListener(EDITION_EVENT, onEdition);
    return () => window.removeEventListener(EDITION_EVENT, onEdition);
  }, [sets]);
  React.useEffect(() => { embla?.reInit(); embla?.scrollTo(0, true); }, [embla, setId]);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden" ref={emblaRef}>
        <ul className="-ml-3 flex touch-pan-y md:ml-0">
          {items.map((s, i) => {
            const img = IMAGES[s.slot];
            return (
              <li key={`${setId}-${s.slot}-${i}`} className="min-w-0 shrink-0 grow-0 basis-[88%] pl-3 md:basis-full md:pl-0">
                <Zoom slots={slots} index={i} clip={false} className="hover:[&_img]:scale-100">
                  <div className={cn("relative aspect-[4/3] overflow-hidden rounded-md", (!s.contain || s.tablet) && "bg-muted")}>
                    {s.tablet ? (
                      <Tablet>
                        <Image src={img.src!} alt={img.alt} fill sizes="(min-width: 768px) 40vw, 80vw" className="object-cover object-top" />
                      </Tablet>
                    ) : (
                      <Image
                        src={img.src!}
                        alt={img.alt}
                        fill
                        sizes="(min-width: 768px) 55vw, 100vw"
                        loading={i === 0 ? "eager" : undefined}
                        fetchPriority={i === 0 ? "high" : undefined}
                        className={s.contain ? "object-contain" : "object-cover"}
                      />
                    )}
                  </div>
                </Zoom>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Every screen: all thumbnails (Baymard: thumbnails beat dots; never hide images) */}
      <ul className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(items.length, 4)}, minmax(0, 1fr))` }}>
        {items.map((s, i) => {
          const img = IMAGES[s.slot];
          return (
            <li key={`${setId}-${s.slot}-${i}`}>
              <button
                type="button"
                onClick={() => embla?.scrollTo(i)}
                aria-label={`Show ${s.label}`}
                aria-current={i === selected}
                className={cn("relative block aspect-square w-full overflow-hidden rounded-md border-2 transition-colors", i === selected ? "border-primary" : "border-transparent opacity-70 hover:opacity-100", (!s.contain || s.tablet) && "bg-muted")}
              >
                {s.tablet ? (
                  <span className="absolute inset-[12%] overflow-hidden rounded-[3px] border-[3px] border-neutral-900 bg-neutral-900">
                    <Image src={img.src!} alt="" fill sizes="10vw" className="object-cover object-top" />
                  </span>
                ) : (
                  <Image src={img.src!} alt="" fill sizes="10vw" className={s.contain ? "object-contain p-1" : "object-cover"} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A plain tablet in landscape, centred in the frame, for the digital files. */
function Tablet({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-[8%]">
      <div className="relative aspect-[4/3] h-full max-w-full rounded-[4%/5.3%] bg-neutral-900 p-[2.5%] shadow-2xl">
        <div className="relative h-full w-full overflow-hidden rounded-[1.5%/2%] bg-white">{children}</div>
      </div>
    </div>
  );
}
