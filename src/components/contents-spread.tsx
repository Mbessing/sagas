import type { Product } from "@/lib/products";
import { cn } from "@/lib/utils";

const shadow = "shadow-[0_18px_30px_-14px_rgba(0,0,0,.55)]";
const hex = { clipPath: "polygon(50% 0, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)" };

/**
 * Everything in a one-shot box, fanned out on the table: character sheets,
 * battle map, DM manual, DM screen, soundtrack card, tokens and dice.
 * Drawn from the style tokens, so it follows the style switch. Replaced by
 * the "spread" photo once one exists.
 */
export function ContentsSpread({ saga, className }: { saga: Product; className?: string }) {
  const sheets = [-42, -21, 0, 21, 42];
  return (
    <div className={cn("relative aspect-square w-full select-none", className)} role="img" aria-label={`Everything in the ${saga.title} box, spread out: ${saga.cast.toLowerCase()} sheets, battle map, DM manual, DM screen, soundtrack card, tokens and dice`}>
      {/* character sheets, fanned */}
      {sheets.map((deg, i) => (
        <div
          key={deg}
          className={cn("absolute left-[34%] top-[4%] flex h-[44%] w-[32%] flex-col gap-[6%] rounded-[3px] border bg-card p-[3%]", shadow)}
          style={{ transform: `rotate(${deg}deg)`, transformOrigin: "50% 125%" }}
        >
          <div className="flex items-center gap-[8%]">
            <div className="aspect-square w-[32%] rounded-full" style={{ background: i % 2 ? "var(--muted)" : "var(--secondary)", boxShadow: "inset 0 0 0 2px var(--border)" }} />
            <div className="flex flex-1 flex-col gap-1">
              <div className="h-[3px] w-full bg-foreground/70" />
              <div className="h-[2px] w-2/3 bg-foreground/30" />
            </div>
          </div>
          <span className="label truncate text-[clamp(5px,0.9vw,9px)] text-primary">{saga.cast} {i + 1}</span>
          {[90, 70, 85, 60, 75].map((w, j) => <div key={j} className="h-[2px] bg-foreground/20" style={{ width: `${w}%` }} />)}
        </div>
      ))}

      {/* battle map */}
      <div
        className={cn("absolute bottom-[12%] left-[0%] h-[34%] w-[50%] rounded-[3px]", shadow)}
        style={{
          transform: "rotate(-10deg)",
          background:
            "radial-gradient(circle at 30% 60%, var(--primary) 0 3%, transparent 3.5%), radial-gradient(circle at 62% 38%, var(--accent) 0 3%, transparent 3.5%), repeating-linear-gradient(0deg, transparent 0 11px, color-mix(in oklab, var(--foreground) 18%, transparent) 11px 12px), repeating-linear-gradient(90deg, transparent 0 11px, color-mix(in oklab, var(--foreground) 18%, transparent) 11px 12px), var(--muted)",
        }}
      />

      {/* DM screen */}
      <div className={cn("absolute right-[0%] top-[36%] flex h-[38%] w-[30%] rounded-[3px]", shadow)} style={{ transform: "rotate(9deg)", background: "var(--lid-band)" }}>
        {[0, 1, 2].map((k) => <div key={k} className="flex-1 border-r border-black/20 last:border-0" />)}
      </div>

      {/* DM manual */}
      <div
        className={cn("absolute left-[32%] top-[34%] flex h-[50%] w-[36%] flex-col items-center justify-between rounded-[3px] py-[5%]", shadow)}
        style={{ background: "var(--lid-bg)", color: "var(--lid-text)", transform: "rotate(-2deg)", boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--lid-line) 40%, transparent)" }}
      >
        <span className="display text-[clamp(12px,2.6vw,26px)] leading-none">Sagas</span>
        <span className="aspect-square w-[34%] rounded-full" style={{ background: "var(--lid-sun)" }} />
        <span className="w-full px-[6%] py-[3%] text-center" style={{ background: "var(--lid-band)", color: "var(--lid-band-text)" }}>
          <span className="display block truncate text-[clamp(9px,1.7vw,18px)] leading-tight">{saga.title}</span>
        </span>
        <span className="label text-[clamp(5px,0.8vw,8px)] opacity-80">DM manual</span>
      </div>

      {/* soundtrack card: QR code that opens the Pocket Bard scene */}
      <div
        className={cn("absolute bottom-[8%] right-[10%] flex aspect-square w-[20%] flex-col items-center justify-center gap-[6%] rounded-[3px] bg-card p-[3%]", shadow)}
        style={{ transform: "rotate(12deg)" }}
      >
        <div
          className="aspect-square w-[70%]"
          style={{ background: "repeating-conic-gradient(var(--foreground) 0 25%, transparent 0 50%) 0 0 / 22% 22%", boxShadow: "0 0 0 3px var(--card), 0 0 0 4px var(--foreground)" }}
        />
        <span className="label text-[clamp(4px,0.7vw,7px)]">Soundtrack</span>
      </div>

      {/* tokens */}
      {[[8, 78], [16, 86], [24, 80]].map(([x, y], k) => (
        <div key={k} className={cn("absolute aspect-square w-[9%] rounded-full border-2 border-card", shadow)} style={{ left: `${x}%`, top: `${y}%`, background: k === 1 ? "var(--primary)" : "var(--secondary)" }} />
      ))}

      {/* dice */}
      {[[44, 86, 14], [53, 90, -18], [61, 85, 30]].map(([x, y, r], k) => (
        <div key={k} className="absolute grid aspect-square w-[8%] place-items-center" style={{ left: `${x}%`, top: `${y}%`, transform: `rotate(${r}deg)`, ...hex, background: k === 1 ? "var(--accent)" : "var(--primary)" }}>
          <span className="label text-[clamp(5px,0.9vw,9px)] text-primary-foreground">{k === 1 ? "20" : k === 0 ? "12" : "8"}</span>
        </div>
      ))}
    </div>
  );
}
