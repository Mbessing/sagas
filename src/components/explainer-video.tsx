"use client";

import * as React from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { EXPLAINER_VIDEO, IMAGES } from "@/lib/images";

/**
 * 16:9 explainer slot with the same corner radius as the buttons in each style. Fixed aspect
 * ratio, so nothing shifts when the video loads. The video file is only requested after a press
 * on play. Until EXPLAINER_VIDEO.src is set it shows "coming soon".
 */
export function ExplainerVideo() {
  const [playing, setPlaying] = React.useState(false);
  const { src, title } = EXPLAINER_VIDEO;
  const poster = EXPLAINER_VIDEO.poster ?? IMAGES.tablePhoto1.src!;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-card">
      {playing && src ? (
        <video className="absolute inset-0 size-full object-cover" src={src} controls autoPlay playsInline title={title} />
      ) : (
        <button
          type="button"
          onClick={() => src && setPlaying(true)}
          disabled={!src}
          aria-label={src ? `Play: ${title}` : `${title} (video coming soon)`}
          className="group absolute inset-0 grid place-items-center text-white disabled:cursor-default"
        >
          <Image src={poster} alt="" fill sizes="(min-width: 1280px) 1152px, 100vw" className="object-cover" />
          <span className="absolute inset-0 bg-black/45" aria-hidden />
          <span className="relative flex flex-col items-center gap-3">
            <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform group-enabled:group-hover:scale-105 md:size-20">
              <Play className="ml-1 size-7 fill-current md:size-8" aria-hidden />
            </span>
            <span className="label text-xs">{src ? title : "Explainer video coming soon"}</span>
          </span>
        </button>
      )}
    </div>
  );
}
