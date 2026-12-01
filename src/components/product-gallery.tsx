"use client";

import * as React from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { IMAGES, type SlotName } from "@/lib/images";
import { Zoom } from "./lightbox";
import { cn } from "@/lib/utils";

/**
 * One-shot gallery, the common product-page pattern:
 * one big image you can swipe or drag through, with the next image peeking in on phones,
 * and all thumbnails under it on every screen. Tap the big image for full screen.
 * Every slide sits in the same 4:3 frame, so the buy box beside it never jumps.
 * `contain` slides (the cut-out box spread) are never cropped; photos fill the frame.
 */
export function ProductGallery({ slides }: { slides: readonly { slot: SlotName; contain?: boolean; label: string }[] }) {
  const items = slides.filter((s) => IMAGES[s.slot].src);
  const slots = items.map((s) => s.slot);
  const [emblaRef, embla] = useEmblaCarousel({ loop: false, align: "start" });
  const [selected, setSelected] = React.useState(0);

  React.useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    return () => { embla.off("select", onSelect); };
  }, [embla]);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden" ref={emblaRef}>
        <ul className="-ml-3 flex touch-pan-y md:ml-0">
          {items.map((s, i) => {
            const img = IMAGES[s.slot];
            return (
              <li key={s.slot} className="min-w-0 shrink-0 grow-0 basis-[88%] pl-3 md:basis-full md:pl-0">
                <Zoom slots={slots} index={i} clip={false} className="hover:[&_img]:scale-100">
                  <div className={cn("relative aspect-[4/3] overflow-hidden rounded-md", !s.contain && "bg-muted")}>
                    <Image
                      src={img.src!}
                      alt={img.alt}
                      fill
                      sizes="(min-width: 768px) 55vw, 100vw"
                      loading={i === 0 ? "eager" : undefined}
                      fetchPriority={i === 0 ? "high" : undefined}
                      className={s.contain ? "object-contain" : "object-cover"}
                    />
                  </div>
                </Zoom>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Every screen: all thumbnails (Baymard: thumbnails beat dots; never hide images) */}
      <ul className="grid grid-cols-5 gap-2">
        {items.map((s, i) => {
          const img = IMAGES[s.slot];
          return (
            <li key={s.slot}>
              <button
                type="button"
                onClick={() => embla?.scrollTo(i)}
                aria-label={`Show ${s.label}`}
                aria-current={i === selected}
                className={cn("relative block aspect-square w-full overflow-hidden rounded-md border-2 transition-colors", i === selected ? "border-primary" : "border-transparent opacity-70 hover:opacity-100", !s.contain && "bg-muted")}
              >
                <Image src={img.src!} alt="" fill sizes="10vw" className={s.contain ? "object-contain p-1" : "object-cover"} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
