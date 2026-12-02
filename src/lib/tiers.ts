import { type SlotName } from "@/lib/images";

/** Kickstarter tiers: the same adventure as a download, a box, or a collector's box. Prices in DKK incl. VAT. */
export const TIERS = [
  { id: "digital", name: "Digital", price: 199, earlyBird: 149, desc: "Print it, or play online in Foundry VTT.", slot: null },
  { id: "core", name: "Core", price: 549, earlyBird: 449, desc: "Everything for one epic night.", slot: "boxCore" },
  { id: "collectors", name: "Collector's", price: 1199, earlyBird: 999, desc: "A shelf piece worth showing off.", slot: "boxCollectors" },
] as const satisfies readonly { id: string; name: string; price: number; earlyBird: number; desc: string; slot: SlotName | null }[];

