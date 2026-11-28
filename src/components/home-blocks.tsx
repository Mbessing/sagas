import Image from "next/image";
import { Star } from "lucide-react";
import { FOUNDER } from "@/lib/content";
import { FOUNDER_PHOTO, HERO_VIDEO } from "@/lib/images";
import { PROOF } from "@/lib/site";

/** Proof line under the hero form. Renders nothing until PROOF has real numbers. */
export function HeroProof() {
  const { rating, listSize } = PROOF;
  if (!rating && !listSize) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
      {rating && (
        <a href={rating.url} target="_blank" rel="noopener" className="flex items-center gap-2 hover:underline">
          <span className="flex text-primary" aria-hidden>
            {Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-4" fill={i < Math.round(rating.score) ? "currentColor" : "none"} />)}
          </span>
          <span><b className="tabular-nums">{rating.score.toLocaleString("en-GB", { maximumFractionDigits: 1 })}</b> from {rating.count} {rating.label}</span>
        </a>
      )}
      {listSize && <span className="text-muted-foreground"><b className="text-foreground tabular-nums">{listSize.toLocaleString("en-GB")}</b> people are on the list</span>}
    </div>
  );
}

/** Hero video when one is set, otherwise the given image. */
export function HeroMedia({ fallback }: { fallback: React.ReactNode }) {
  if (!HERO_VIDEO.src) return <>{fallback}</>;
  return (
    <video
      className="aspect-square w-full rounded-md object-cover"
      src={HERO_VIDEO.src}
      poster={HERO_VIDEO.poster}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="A group playing Day Zero at night"
    />
  );
}

export function FounderBlock() {
  return (
    <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
      {FOUNDER_PHOTO.src ? (
        <Image src={FOUNDER_PHOTO.src} alt={FOUNDER_PHOTO.alt} width={800} height={800} className="size-40 rounded-full object-cover md:size-52" />
      ) : (
        <div className="display grid size-40 place-items-center rounded-full bg-primary text-6xl text-primary-foreground md:size-52" aria-hidden>
          {FOUNDER.name.charAt(0)}
        </div>
      )}
      <div className="flex max-w-2xl flex-col gap-3">
        <p className="label text-primary">Who&apos;s behind Sagas</p>
        <h2 className="display text-4xl sm:text-5xl">Made by {FOUNDER.name}, in Denmark.</h2>
        {FOUNDER.paragraphs.map((p) => <p key={p} className="text-muted-foreground">{p}</p>)}
        <p className="label">{FOUNDER.name} · {FOUNDER.role}</p>
      </div>
    </div>
  );
}
