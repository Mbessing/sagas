"use client";

import * as React from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { EXPLAINER_VIDEO, IMAGES } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * Frame options for the explainer, all drawn from the active style's tokens:
 *   "mount"   a card-coloured mount with a thin accent line inside, like a framed print
 *   "cut"     chamfered corners with a primary outline and an offset shadow, like a game card
 *   "poster"  full-bleed still with the title and play button set in the site's type
 */
export type VideoFrame = "mount" | "cut" | "poster";
export const VIDEO_FRAME: VideoFrame = "poster";

const CUT = "polygon(18px 0, calc(100% - 18px) 0, 100% 18px, 100% calc(100% - 18px), calc(100% - 18px) 100%, 18px 100%, 0 calc(100% - 18px), 0 18px)";

/**
 * 16:9 explainer slot. Fixed aspect ratio, so nothing shifts when the video loads. The video file is
 * only requested after a press on play. Until EXPLAINER_VIDEO.src is set it shows "coming soon".
 */
export function ExplainerVideo({ frame = VIDEO_FRAME }: { frame?: VideoFrame }) {
  const [playing, setPlaying] = React.useState(false);
  const { src, title } = EXPLAINER_VIDEO;
  const poster = EXPLAINER_VIDEO.poster ?? IMAGES.tablePhoto1.src!;
  const status = src ? "1 min" : "Video coming soon";

  const screen = (
    <div className={cn("relative aspect-video w-full overflow-hidden bg-card", frame === "mount" && "rounded-[calc(var(--radius)*0.6)]")}>
      {playing && src ? (
        <video className="absolute inset-0 size-full object-cover" src={src} controls autoPlay playsInline title={title} />
      ) : (
        <button
          type="button"
          onClick={() => src && setPlaying(true)}
          disabled={!src}
          aria-label={src ? `Play: ${title}` : `${title} (video coming soon)`}
          className="group absolute inset-0 text-white disabled:cursor-default"
        >
          <Image src={poster} alt="" fill sizes="(min-width: 1280px) 1152px, 100vw" className="object-cover" />
          {frame === "poster" ? (
            <>
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" aria-hidden />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-left md:p-8">
                <span className="flex min-w-0 flex-col gap-2">
                  <span className="label text-xs text-white/75">{status}</span>
                  <span className="display text-3xl leading-none md:text-5xl">{title}</span>
                </span>
                <span className="grid size-14 shrink-0 place-items-center rounded-[var(--radius)] bg-primary text-primary-foreground shadow-xl md:size-20">
                  <Play className="ml-1 size-6 fill-current md:size-8" aria-hidden />
                </span>
              </span>
            </>
          ) : (
            <>
              <span className="absolute inset-0 bg-black/45" aria-hidden />
              <span className="relative grid h-full place-items-center">
                <span className="flex flex-col items-center gap-3">
                  <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl md:size-20">
                    <Play className="ml-1 size-7 fill-current md:size-8" aria-hidden />
                  </span>
                  <span className="label text-xs">{src ? title : "Explainer video coming soon"}</span>
                </span>
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );

  if (frame === "mount") {
    return (
      <div className="rounded-[var(--radius)] border bg-card p-2.5 shadow-[var(--shadow)] md:p-4">
        <div className="rounded-[calc(var(--radius)*0.6)] ring-1 ring-accent/50 ring-offset-4 ring-offset-card">{screen}</div>
      </div>
    );
  }
  if (frame === "cut") {
    return (
      <div className="relative">
        <div className="absolute inset-0 translate-x-2 translate-y-2 bg-primary/25" style={{ clipPath: CUT }} aria-hidden />
        <div className="relative bg-primary p-[2px]" style={{ clipPath: CUT }}>
          <div style={{ clipPath: CUT }}>{screen}</div>
        </div>
      </div>
    );
  }
  return <div className="overflow-hidden rounded-[var(--radius)] border shadow-[var(--shadow)]">{screen}</div>;
}
