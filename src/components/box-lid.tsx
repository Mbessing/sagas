import { cn } from "@/lib/utils";

/** The Saga box lid, drawn entirely from the active style's lid tokens. */
export function BoxLid({ title = "The Drowned Bell", number = "I", className }: { title?: string; number?: string; className?: string }) {
  return (
    <div className={cn("relative aspect-square w-full max-w-full overflow-hidden shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)]", className)}>
      <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full" role="img" aria-label={`Saga ${number} box lid: ${title}`}>
        <rect width="300" height="300" style={{ fill: "var(--lid-bg)" }} />
        <circle cx="150" cy="126" r="50" style={{ fill: "var(--lid-sun)" }} />
        <g style={{ stroke: "var(--lid-line)" }} strokeWidth="1.2" opacity=".55" fill="none">
          <circle cx="150" cy="126" r="62" strokeDasharray="2 5" />
          <path d="M150 48v14M206 70l-9 9M94 70l9 9" />
        </g>
        <path d="M0 214 L50 146 L78 176 L120 116 L162 176 L196 138 L240 188 L272 160 L300 192 V300 H0Z" style={{ fill: "var(--lid-ink)" }} />
        <path d="M120 116 L162 176 L150 176 L120 132 Z" style={{ fill: "var(--lid-line)" }} opacity=".35" />
        <path d="M140 200 h20 v-26 l-10 -10 l-10 10z" style={{ fill: "var(--lid-line)" }} opacity=".8" />
        <rect y="222" width="300" height="38" style={{ fill: "var(--lid-band)" }} />
        <text x="150" y="248" textAnchor="middle" style={{ fill: "var(--lid-band-text)", fontFamily: "var(--ff-display)", textTransform: "var(--display-case)" as never, letterSpacing: "var(--display-tracking)" }} fontSize="22">
          {title}
        </text>
        <text x="150" y="44" textAnchor="middle" style={{ fill: "var(--lid-text)", fontFamily: "var(--ff-display)", textTransform: "var(--display-case)" as never, letterSpacing: "var(--display-tracking)", fontWeight: "var(--display-weight)" as never }} fontSize="38">
          Sagas
        </text>
        <text x="150" y="284" textAnchor="middle" style={{ fill: "var(--lid-text)", fontFamily: "var(--ff-label)" }} fontSize="9" letterSpacing="2.5">
          {`SAGA ${number} · 3–5 PLAYERS · ONE NIGHT`}
        </text>
      </svg>
    </div>
  );
}
