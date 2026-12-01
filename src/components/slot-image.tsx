import Image from "next/image";
import { IMAGES, type SlotName } from "@/lib/images";
import { cn } from "@/lib/utils";

/** Shows the slot's image when one is set, otherwise the fallback (or a token-coloured pattern). */
export function SlotImage({
  slot,
  fallback,
  className,
  sizes = "(min-width: 768px) 50vw, 100vw",
  priority,
}: {
  slot: SlotName;
  fallback?: React.ReactNode;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const img = IMAGES[slot];
  if (img.src) {
    return (
      <Image
        src={img.src}
        alt={img.alt}
        width={img.width}
        height={img.height}
        sizes={sizes}
        loading={priority ? "eager" : undefined}
        fetchPriority={priority ? "high" : undefined}
        className={cn("h-auto w-full rounded-md object-cover", className)}
      />
    );
  }
  if (fallback) return <>{fallback}</>;
  return (
    <div
      role="img"
      aria-label={`${img.alt} (image coming)`}
      className={cn("w-full rounded-md border", className)}
      style={{
        aspectRatio: `${img.width} / ${img.height}`,
        background: "repeating-linear-gradient(135deg, var(--muted) 0 10px, var(--secondary) 10px 20px)",
      }}
    />
  );
}

export const hasImage = (slot: SlotName) => Boolean(IMAGES[slot].src);
