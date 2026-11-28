import type { LidArt } from "@/lib/products";
import { cn } from "@/lib/utils";

const display = { fontFamily: "var(--ff-display)", textTransform: "var(--display-case)" as never, letterSpacing: "var(--display-tracking)" };

/** Lid illustrations. All drawn from the active style's lid tokens, so every Saga follows the style switch. */
function Art({ art }: { art: LidArt }) {
  if (art === "city") {
    // Day Zero: Copenhagen at night. Spires, a dark skyline and the last helicopter against the moon.
    return (
      <>
        <circle cx="200" cy="112" r="44" style={{ fill: "var(--lid-sun)" }} />
        {/* helicopter */}
        <g style={{ fill: "var(--lid-ink)" }}>
          <path d="M176 104h22a7 7 0 0 1 0 14h-18z" />
          <rect x="150" y="108" width="28" height="3" />
          <rect x="174" y="98" width="34" height="2" />
          <rect x="188" y="100" width="2" height="5" />
          <rect x="182" y="120" width="20" height="1.6" />
        </g>
        <path
          d="M0 222V172h18v-14h16v20h12v-40l6-22 6 22v40h14v-24h22v30h10v-52l3-28 3 28v52h12v-18h20v-16h14v34h12v-22h10v-30l4-8 4 8v30h10v34h16v-26h18v16h16v-30h22v40h14V222Z"
          style={{ fill: "var(--lid-ink)" }}
        />
        <g style={{ fill: "var(--lid-line)" }} opacity=".75">
          <rect x="70" y="186" width="3" height="4" /><rect x="80" y="196" width="3" height="4" /><rect x="128" y="176" width="3" height="4" />
          <rect x="204" y="190" width="3" height="4" /><rect x="262" y="198" width="3" height="4" />
        </g>
        <text x="40" y="76" style={{ fill: "var(--lid-line)", fontFamily: "var(--ff-label)" }} fontSize="11" letterSpacing="2" opacity=".8">23:47</text>
      </>
    );
  }
  if (art === "hall") {
    // Stealing Mjölnir: a giant's longhouse under the mountains, the hammer in the sky.
    return (
      <>
        <circle cx="150" cy="112" r="48" style={{ fill: "var(--lid-sun)" }} />
        <g style={{ fill: "var(--lid-bg)" }}>
          <rect x="124" y="90" width="52" height="22" rx="3" />
          <rect x="146" y="112" width="8" height="34" />
          <rect x="143" y="144" width="14" height="5" rx="2" />
        </g>
        <path d="M0 200 L60 130 L96 168 L150 136 L204 168 L240 130 L300 200 V222 H0Z" style={{ fill: "var(--lid-ink)" }} opacity=".7" />
        <path d="M54 222 V182 L150 150 L246 182 V222Z" style={{ fill: "var(--lid-ink)" }} />
        <g style={{ stroke: "var(--lid-line)" }} strokeWidth="1.5" opacity=".7" fill="none">
          <path d="M54 182 L150 150 L246 182" />
          <path d="M150 150 l-16 -14 M150 150 l16 -14" />
        </g>
        <path d="M138 222 v-24 a12 12 0 0 1 24 0 v24z" style={{ fill: "var(--lid-line)" }} opacity=".8" />
      </>
    );
  }
  // Nine Days Dead: the world tree's roots, nine notches up the trunk.
  return (
    <>
      <circle cx="150" cy="96" r="26" style={{ fill: "var(--lid-sun)" }} />
      <path d="M142 104 h16 v50 c0 20 30 30 70 34 l-2 8 c-36-2-58-10-68-20 l-2 38 h-12 l-2-38 c-10 10-32 18-68 20 l-2-8 c40-4 70-14 70-34z" style={{ fill: "var(--lid-ink)" }} />
      <g style={{ stroke: "var(--lid-ink)" }} strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M150 170 C120 190 60 186 20 214" />
        <path d="M150 170 C180 190 240 186 280 214" />
        <path d="M150 186 C140 200 110 208 96 222" />
        <path d="M150 186 C160 200 190 208 204 222" />
      </g>
      <g style={{ fill: "var(--lid-line)" }} opacity=".85">
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x="147" y={150 - i * 5.5} width="6" height="2" />)}
      </g>
    </>
  );
}

/** A Saga box lid, drawn entirely from the active style's lid tokens. */
export function BoxLid({ title = "Day Zero", number = "I", art = "city", className }: { title?: string; number?: string; art?: LidArt; className?: string }) {
  return (
    <div className={cn("relative aspect-square w-full max-w-full overflow-hidden shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)]", className)}>
      <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full" role="img" aria-label={`Saga ${number} box lid: ${title}`}>
        <rect width="300" height="300" style={{ fill: "var(--lid-bg)" }} />
        <Art art={art} />
        <rect y="222" width="300" height="38" style={{ fill: "var(--lid-band)" }} />
        <text x="150" y="248" textAnchor="middle" style={{ fill: "var(--lid-band-text)", ...display }} fontSize={title.length > 13 ? 19 : 22}>
          {title}
        </text>
        <text x="150" y="44" textAnchor="middle" style={{ fill: "var(--lid-text)", ...display, fontWeight: "var(--display-weight)" as never }} fontSize="38">
          Sagas
        </text>
        <text x="150" y="284" textAnchor="middle" style={{ fill: "var(--lid-text)", fontFamily: "var(--ff-label)" }} fontSize="9" letterSpacing="2.5">
          {`SAGA ${number} · 3–5 PLAYERS · ONE NIGHT`}
        </text>
      </svg>
    </div>
  );
}
