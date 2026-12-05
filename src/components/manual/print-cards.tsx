"use client";

import * as React from "react";
import Link from "next/link";
import { Gem, GripVertical, HeartPulse, Printer, WandSparkles, X } from "lucide-react";
import { Button, Field, IconButton, Segmented, Select } from "./ui";
import { useLibraryTheme } from "./print-view";
import { cardsDoc, setCards, useCards } from "@/lib/manual/cards";
import { resolveTheme } from "@/lib/manual/themes";
import { cn } from "@/lib/utils";

const PAPER_KEY = "sagas-cards-paper";
const paperListeners = new Set<() => void>();
const subscribe = (l: () => void) => (paperListeners.add(l), () => void paperListeners.delete(l));

/** The card list beside a preview of the printed sheets. */
export function PrintCards() {
  const cards = useCards();
  const look = useLibraryTheme();
  const paper = React.useSyncExternalStore<"a4" | "letter">(subscribe, () => (localStorage.getItem(PAPER_KEY) === "letter" ? "letter" : "a4"), () => "a4");
  const setPaper = (p: "a4" | "letter") => {
    localStorage.setItem(PAPER_KEY, p);
    paperListeners.forEach((l) => l());
  };
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [drag, setDrag] = React.useState<number | null>(null);
  const [over, setOver] = React.useState<number | null>(null);
  const [count, setCount] = React.useState<{ cards: number; sheets: number } | null>(null);
  const origin = React.useSyncExternalStore(() => () => {}, () => window.location.origin, () => "");
  const doc = React.useMemo(() => (origin && cards.length ? cardsDoc(cards, resolveTheme(look.theme, { title: "Cards" }), origin, paper) : ""), [cards, look.theme, origin, paper]);
  React.useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && typeof e.data?.cardsReady === "number") setCount({ cards: e.data.cardsReady, sheets: e.data.sheets });
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <aside className="flex max-h-[45dvh] shrink-0 flex-col border-b border-border lg:max-h-none lg:w-80 lg:border-b-0 lg:border-r">
        <div className="space-y-3 border-b border-border p-3">
          <div className="flex items-end gap-3">
            <Field label="Paper" group>
              <Segmented value={paper} onChange={setPaper} options={[{ id: "a4", label: "A4" }, { id: "letter", label: "Letter" }]} />
            </Field>
            {look.themes.length > 0 && (
              <Field label="Theme" className="min-w-0 flex-1">
                <Select value={look.id} onChange={(e) => look.pick(e.target.value)} options={look.themes.map((t) => ({ value: t.id, label: t.name }))} />
              </Field>
            )}
          </div>
          <Button variant="primary" className="w-full" disabled={!cards.length} onClick={() => frame.current?.contentWindow?.print()}>
            <Printer /> Print
          </Button>
        </div>
        <div className="flex items-center justify-between px-3 pb-1 pt-2.5 text-[12px] text-muted-foreground">
          <span>{count && cards.length ? `${count.cards} ${count.cards === 1 ? "card" : "cards"} · ${count.sheets} ${count.sheets === 1 ? "sheet" : "sheets"}` : `${cards.length} ${cards.length === 1 ? "card" : "cards"}`}</span>
          {cards.length > 0 && (
            <button type="button" onClick={() => setCards(() => [])} className="hover:text-foreground">
              Clear
            </button>
          )}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {cards.map((c, i) => {
            const K = c.kind === "spell" ? WandSparkles : c.kind === "item" ? Gem : HeartPulse;
            return (
              <li
                key={c.id}
                draggable
                onDragStart={(e) => (setDrag(i), e.dataTransfer.setData("text/plain", c.id))}
                onDragOver={(e) => (e.preventDefault(), setOver(i))}
                onDragEnd={() => (setDrag(null), setOver(null))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag !== null && drag !== i) setCards((all) => { const next = [...all]; const [m] = next.splice(drag, 1); next.splice(i, 0, m); return next; });
                  setDrag(null);
                  setOver(null);
                }}
                className={cn("group flex items-center gap-2 rounded-md py-1 pl-1 pr-1.5 hover:bg-muted/60", drag === i && "opacity-40", over === i && drag !== null && drag !== i && "shadow-[inset_0_2px_0_var(--primary)]")}
              >
                <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground/50 group-hover:text-muted-foreground" aria-hidden />
                <K className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13.5px] font-medium">{c.name}</span>
                  <span className="truncate text-[12px] text-muted-foreground">{c.meta}</span>
                </span>
                <IconButton label="Remove" onClick={() => setCards((all) => all.filter((x) => x.id !== c.id))}>
                  <X />
                </IconButton>
              </li>
            );
          })}
        </ul>
      </aside>
      <div className="min-h-0 flex-1 bg-muted/40">
        {doc ? (
          <iframe ref={frame} title="Card sheets" srcDoc={doc} className="size-full border-0" />
        ) : (
          <div className="grid size-full place-items-center p-6 text-center">
            <div className="max-w-xs space-y-3">
              <p className="text-[14px] text-muted-foreground">No cards yet. Add spells, items or conditions from their cards in the Library.</p>
              <Link href="/manual/library?cat=spells" className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-[13px] font-medium hover:bg-muted">
                Open the Library
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
