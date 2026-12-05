"use client";

import { useTermPopover } from "./term-popover";
import { useRulesVersion } from "./srd-library";
import * as React from "react";
import Link from "next/link";
import { load as yamlLoad } from "js-yaml";
import {
  ArrowRight, BookOpen, Check, ChevronLeft, Clock, Flag, Gem, Map as MapIcon, MoreHorizontal, RotateCcw, Skull, Undo2, Users, X,
} from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { cn } from "@/lib/utils";
import { buildModel } from "@/lib/manual/model";
import { renderManual } from "@/lib/manual/render";
import { formatMinutes, minutesOf, sceneFlow, type Flow, type FlowLink, type FlowScene } from "@/lib/manual/scene-flow";
import { readWorld, type World } from "@/lib/manual/world";
import { SETTINGS_FILE, type ManualSource } from "@/lib/manual/types";

const label = "font-display uppercase tracking-[0.1em] text-[11px] font-semibold";

type Tracker = { name: string; max: number; marks: number[] };
type Session = {
  v: 1;
  /** Scene ids in the order they were played; the last one is where the table is now. */
  route: string[];
  /** When each scene in the route was entered (ms). */
  at: number[];
  started: number;
  players: number;
  trackers: Record<string, number>;
  ended?: number;
};
type Foe = { name: string; as?: string; ac: string; hp: string; init: string; abilities: string; ref?: string };
type Person = { id: string; name: string; role: string; facts: [string, string][]; ref?: string };
type SceneText = { html: string; art?: string; foes: Foe[]; people: Person[]; items: { id: string; name: string }[] };

const sessionKey = (slug: string) => `sagas-play:${slug}`;
const draftKey = (slug: string) => `sagas-manual-draft:${slug}`;

/** The manual as the builder has it in this browser, unsaved changes included, so Play shows what you just wrote. */
function withDraft(m: ManualSource): ManualSource {
  try {
    const raw = localStorage.getItem(draftKey(m.slug));
    if (!raw) return m;
    const files = (JSON.parse(raw) as { v?: number; files: Record<string, string> }).files;
    const chapters = Object.keys(files)
      .filter((k) => k !== SETTINGS_FILE)
      .sort()
      .map((name) => ({ name, source: files[name] }));
    return { ...m, settings: files[SETTINGS_FILE] ?? m.settings, chapters };
  } catch {
    return m;
  }
}

function readTrackers(settings: string): Tracker[] {
  try {
    const d = (yamlLoad(settings) ?? {}) as { trackers?: unknown };
    if (!Array.isArray(d.trackers)) return [];
    return d.trackers
      .map((t: Record<string, unknown>) => ({
        name: String(t.name ?? ""),
        max: Math.max(1, Math.min(20, Number(t.max) || 10)),
        marks: Array.isArray(t.marks) ? t.marks.map(Number).filter((n) => n > 0) : [],
      }))
      .filter((t) => t.name);
  } catch {
    return [];
  }
}

/** Shortest way through the links, or null. */
function pathBetween(flow: Flow, from: string, to: string): string[] | null {
  const prev = new Map<string, string>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const at = queue.shift()!;
    if (at === to) {
      const out = [to];
      while (out[0] !== from) out.unshift(prev.get(out[0])!);
      return out;
    }
    for (const l of flow.links.filter((k) => k.from === at)) {
      if (seen.has(l.to)) continue;
      seen.add(l.to);
      prev.set(l.to, at);
      queue.push(l.to);
    }
  }
  return null;
}

/** Splits the rendered manual into each scene's own text and the reference blocks it points to. */
function readRendered(html: string, flow: Flow) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const refs = new Map<string, string>();
  doc.querySelectorAll<HTMLElement>('[id^="sb-"], aside.npc[id], aside.item[id], aside.location[id]').forEach((el) => {
    if (!refs.has(el.id)) refs.set(el.id, el.outerHTML);
  });
  const scenes = new Map<string, SceneText>();
  for (const s of flow.scenes) {
    const sec = doc.querySelector<HTMLElement>(`section.chapter[data-file="${CSS.escape(s.file)}"]`);
    if (!sec) continue;
    const art =
      sec.querySelector<HTMLElement>(".opener-art:not(.placeholder), .closer-art:not(.placeholder)")?.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ??
      doc.querySelector<HTMLElement>(`section.art-page[data-file="${CSS.escape(s.file)}"]`)?.dataset.art;
    sec.querySelectorAll(".opener-art, .closer-art, .ch-title, .scene-info, .tab-run, .timeline-run").forEach((el) => el.remove());
    sec.querySelectorAll(".dropcap").forEach((el) => el.replaceWith(el.textContent ?? ""));
    const foes: Foe[] = [...sec.querySelectorAll<HTMLTableRowElement>(".quickstats tbody tr")].map((tr) => {
      const td = [...tr.querySelectorAll("td")];
      const nameCell = td[0];
      const as = nameCell?.querySelector(".qs-as")?.textContent ?? undefined;
      nameCell?.querySelector(".qs-as")?.remove();
      return {
        name: nameCell?.textContent?.trim() ?? "",
        as,
        ac: td[1]?.textContent ?? "",
        hp: td[2]?.textContent ?? "",
        init: td[3]?.textContent ?? "",
        abilities: td[4]?.textContent ?? "",
        ref: tr.querySelector<HTMLAnchorElement>("a.pref")?.getAttribute("href")?.slice(1),
      };
    });
    const people: Person[] = [...sec.querySelectorAll<HTMLElement>("aside.npc")].map((a) => {
      const dts = [...a.querySelectorAll("dt")];
      return {
        id: a.id,
        name: a.querySelector("h4")?.textContent ?? "",
        role: a.querySelector(".npc-role")?.textContent ?? "",
        facts: dts.filter((dt) => dt.textContent !== "Stats").map((dt) => [dt.textContent ?? "", dt.nextElementSibling?.textContent ?? ""] as [string, string]),
        ref: a.querySelector<HTMLAnchorElement>("a.pref")?.getAttribute("href")?.slice(1),
      };
    });
    const items = [...sec.querySelectorAll<HTMLElement>("aside.item")].map((a) => ({ id: a.id, name: a.querySelector("h4")?.textContent ?? a.querySelector(".box-label")?.textContent?.trim() ?? "Item" }));
    scenes.set(s.id, { html: sec.innerHTML, art, foes, people, items });
  }
  return { scenes, refs };
}

export function PlayMode({ initial }: { initial: ManualSource }) {
  const [source, setSource] = React.useState(initial);
  React.useEffect(() => setSource(withDraft(initial)), [initial]); // eslint-disable-line react-hooks/set-state-in-effect

  const flow = React.useMemo(() => sceneFlow(buildModel(source).entities), [source]);
  const rendered = React.useMemo(() => renderManual(source), [source]);
  const [text, setText] = React.useState<ReturnType<typeof readRendered> | null>(null);
  React.useEffect(() => setText(readRendered(rendered.html, flow)), [rendered, flow]); // eslint-disable-line react-hooks/set-state-in-effect
  const trackers = React.useMemo(() => readTrackers(source.settings), [source.settings]);
  const world = React.useMemo(() => readWorld(source.settings), [source.settings]);
  const byId = React.useMemo(() => new Map(flow.scenes.map((s) => [s.id, s])), [flow]);
  const title = rendered.settings.title;
  const main = flow.scenes.filter((s) => !s.floating);
  const floating = flow.scenes.filter((s) => s.floating);
  const longest = Math.max(0, ...flow.routes.map((r) => r.minutes));

  // The evening at the table, kept in this browser. Running a game never changes the manual.
  const [session, setSession] = React.useState<Session | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => {
    let s: Session | null = null;
    try {
      const raw = localStorage.getItem(sessionKey(initial.slug));
      if (raw) s = JSON.parse(raw) as Session;
    } catch {}
    if (s && !s.route.every((id) => byId.has(id))) s = null;
    const want = new URLSearchParams(window.location.search).get("scene");
    if (want && byId.has(want)) s = jump(s ?? fresh(), want);
    setSession(s); // eslint-disable-line react-hooks/set-state-in-effect
    setLoaded(true);
  }, [byId]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!loaded) return;
    try {
      if (session) localStorage.setItem(sessionKey(initial.slug), JSON.stringify(session));
      else localStorage.removeItem(sessionKey(initial.slug));
    } catch {}
    const q = new URLSearchParams(window.location.search);
    const now = session?.route.at(-1);
    if (now) q.set("scene", now);
    else q.delete("scene");
    const url = `${window.location.pathname}${q.size ? `?${q}` : ""}`;
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", url);
  }, [session, loaded, initial.slug]);

  function fresh(players = 4): Session {
    return { v: 1, route: main[0] ? [main[0].id] : [], at: [Date.now()], started: Date.now(), players, trackers: Object.fromEntries(trackers.map((t) => [t.name, 0])) };
  }
  /** Go to a scene: back along the route, on along the links, or (a correction) the shortest way from the start. */
  function jump(s: Session, to: string): Session {
    const i = s.route.indexOf(to);
    if (i >= 0) return { ...s, route: s.route.slice(0, i + 1), at: s.at.slice(0, i + 1), ended: undefined };
    const now = s.route.at(-1);
    const target = byId.get(to);
    if (target?.floating || !now) return { ...s, route: [...s.route, to], at: [...s.at, Date.now()], ended: undefined };
    const on = pathBetween(flow, now, to);
    if (on) return { ...s, route: [...s.route, ...on.slice(1)], at: [...s.at, ...on.slice(1).map(() => Date.now())], ended: undefined };
    const fromStart = main[0] ? pathBetween(flow, main[0].id, to) : null;
    const route = fromStart ?? [to];
    return { ...s, route, at: route.map(() => Date.now()), ended: undefined };
  }

  const [view, setView] = React.useState<"scene" | "world">("scene");
  const [tab, setTab] = React.useState<"foes" | "people" | "items">("foes");
  const [reading, setReading] = React.useState<string | null>(null);
  const [ref, setRef] = React.useState<string | null>(null);
  const [menu, setMenu] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const currentId = session?.route.at(-1);
  const current = currentId ? byId.get(currentId) : undefined;
  // From a scene that can happen any time, play goes on from where the table was before it.
  const lastFixed = session ? [...session.route].reverse().map((id) => byId.get(id)).find((s) => s && !s.floating) : undefined;
  const next: FlowLink[] = current ? (current.floating && lastFixed ? flow.links.filter((l) => l.from === lastFixed.id) : flow.links.filter((l) => l.from === current.id)) : [];
  const advance = (to: string) => setSession((s) => s && jump(s, to));
  const back = () => setSession((s) => (s && s.route.length > 1 ? { ...s, route: s.route.slice(0, -1), at: s.at.slice(0, -1), ended: undefined } : s));

  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "Escape") {
        setReading(null);
        setRef(null);
        setMenu(false);
        return;
      }
      if (reading || !session || session.ended) return;
      const n = Number(e.key);
      if (n >= 1 && n <= next.length) advance(next[n - 1].to);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  // Scroll to the top of each new scene.
  const scroller = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [currentId]);

  const scene = current && text?.scenes.get(current.id);
  const playedMin = session ? Math.round(((session.ended ?? now) - session.started) / 60000) : 0;
  const sceneMin = session ? Math.round((now - (session.at.at(-1) ?? now)) / 60000) : 0;
  const writeHref = `/manual/${initial.slug}?mode=write${currentId ? `&scene=${encodeURIComponent(currentId)}` : ""}`;

  // Clicks inside the scene's text: read-aloud boxes open full screen, stat and item references open beside it.
  // Rules terms in the scene and reference text: tap a dotted word for its definition.
  const playRoot = React.useRef<HTMLDivElement>(null);
  const [rulesVersion] = useRulesVersion();
  const terms = useTermPopover(rulesVersion, (t) => window.open(`/manual/library?cat=${t.cat}&open=${encodeURIComponent(t.id)}`, "_blank"));
  const sceneHtml = scene?.html;
  const refHtml = ref ? text?.refs.get(ref) : undefined;
  React.useEffect(() => {
    const root = playRoot.current;
    if (!root) return;
    return terms.bind(root, (r) => ({ left: r.left, top: r.top, bottom: r.bottom, width: r.width }), Array.from(root.querySelectorAll(".play-text > *")));
  }, [terms.bind, sceneHtml, refHtml]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTextClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    const a = t.closest<HTMLAnchorElement>("a[href^='#']");
    if (a) {
      e.preventDefault();
      const id = a.getAttribute("href")!.slice(1);
      if (text?.refs.has(id)) setRef(id);
      return;
    }
    const ra = t.closest<HTMLElement>("aside.read-aloud");
    if (ra) setReading(ra.innerHTML);
  };

  if (!loaded || !text) return <div data-style="vanguardnight" className="h-dvh bg-background" />;

  if (!session) {
    return <StartScreen title={title} tagline={rendered.settings.tagline} cover={rendered.settings.cover} flow={flow} trackers={trackers} writeHref={writeHref} onStart={(players) => setSession(fresh(players))} />;
  }

  return (
    <div ref={playRoot} data-style="vanguardnight" className="flex h-dvh flex-col bg-background text-foreground">
      {terms.popover}
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border px-4">
        <Link href={writeHref} className="flex h-9 items-center gap-1.5 rounded-[2px] px-2 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground">
          <ChevronLeft className="size-4" /> Back to writing
        </Link>
        <span className="h-6 w-px bg-border" />
        <RavenMark className="size-5 text-primary" />
        <p className="truncate font-display text-[18px] font-bold uppercase tracking-[0.04em]">{title}</p>
        <span className={cn(label, "rounded-[2px] bg-primary px-2 py-1 text-primary-foreground")}>Live</span>
        <div className="ml-auto flex items-center gap-5 text-[13px] text-muted-foreground">
          <span className="hidden items-center gap-1.5 md:inline-flex" title="Time played tonight">
            <Clock className="size-4" /> <b className="font-semibold text-foreground">{formatMinutes(playedMin) || "0 min"}</b>
            {longest > 0 && <> of ~{formatMinutes(longest)}</>}
          </span>
          {world.map && (
            <div className="flex rounded-[2px] bg-secondary p-0.5">
              {(["scene", "world"] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} className={cn("flex h-8 items-center gap-1.5 rounded-[2px] px-3 font-display text-[13px] font-semibold uppercase tracking-[0.08em]", view === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
                  {v === "scene" ? <BookOpen className="size-4" /> : <MapIcon className="size-4" />}
                  {v}
                </button>
              ))}
            </div>
          )}
          <div className="relative">
            <button type="button" aria-label="Session" onClick={() => setMenu((m) => !m)} className="flex size-9 items-center justify-center rounded-[2px] hover:bg-secondary hover:text-foreground">
              <MoreHorizontal className="size-5" />
            </button>
            {menu && (
              <div className="absolute right-0 top-11 z-40 w-[240px] rounded-[2px] border border-border bg-card p-1.5 text-foreground shadow-[0_20px_40px_-12px_rgb(0_0_0/0.6)]">
                <p className={cn(label, "px-2 pb-1 pt-1 text-muted-foreground")}>Players</p>
                <div className="flex gap-1 px-2 pb-2">
                  {[2, 3, 4, 5, 6, 7].map((n) => (
                    <button key={n} type="button" onClick={() => setSession({ ...session, players: n })} className={cn("h-8 flex-1 rounded-[2px] text-[13px] font-semibold", session.players === n ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/70")}>
                      {n}
                    </button>
                  ))}
                </div>
                <button type="button" disabled={session.route.length < 2} onClick={() => (back(), setMenu(false))} className="flex w-full items-center gap-2 rounded-[2px] px-2 py-2 text-left text-[13.5px] hover:bg-secondary disabled:opacity-40">
                  <Undo2 className="size-4" /> Back one scene
                </button>
                <button type="button" onClick={() => (setSession({ ...session, ended: Date.now() }), setMenu(false))} className="flex w-full items-center gap-2 rounded-[2px] px-2 py-2 text-left text-[13.5px] hover:bg-secondary">
                  <Flag className="size-4" /> End the session
                </button>
                <button type="button" onClick={() => (setSession(null), setMenu(false))} className="flex w-full items-center gap-2 rounded-[2px] px-2 py-2 text-left text-[13.5px] text-primary hover:bg-secondary">
                  <RotateCcw className="size-4" /> Start a new session
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Tonight's route: done, now, still possible, no longer possible. */}
        <aside className="hidden w-[248px] shrink-0 overflow-auto border-r border-border p-4 lg:block">
          <p className={cn(label, "mb-3 text-muted-foreground")}>Tonight</p>
          <RouteRail flow={flow} scenes={main} session={session} onJump={advance} />
          {floating.length > 0 && (
            <>
              <p className={cn(label, "mb-2 mt-6 text-muted-foreground")}>Any time</p>
              {floating.map((s) => (
                <button key={s.id} type="button" onClick={() => advance(s.id)} className={cn("flex w-full items-center gap-2 rounded-[2px] px-1 py-1.5 text-left text-[13.5px] hover:bg-secondary", s.id === currentId && "font-semibold text-primary")}>
                  <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-border text-[12px]">{s.number}</span> {s.name}
                </button>
              ))}
            </>
          )}
        </aside>

        {/* The scene's own text, or the world */}
        <main ref={scroller} className="relative flex min-w-0 flex-1 flex-col overflow-auto">
          {view === "world" && world.map ? (
            <div className="min-h-0 flex-1 p-6">
              <PlayWorld world={world} flow={flow} session={session} onJump={advance} />
            </div>
          ) : current ? (
            <article className="mx-auto w-full max-w-[760px] flex-1 px-6 pb-24 pt-8 md:px-10">
              {scene?.art && <div className="mb-8 aspect-[2550/700] w-full rounded-[2px] bg-cover bg-center opacity-90" style={{ backgroundImage: `url('${scene.art}')` }} />}
              <p className={cn(label, "text-primary")}>Scene {current.number}</p>
              <h1 className="mt-1 font-display text-[44px] font-bold uppercase leading-[0.95] tracking-[0.01em]">{current.name}</h1>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-y border-border py-2.5 text-[13px] text-muted-foreground">
                {current.time && (
                  <span>
                    <b className="font-semibold text-foreground">{current.time}</b> planned{sceneMin > 0 && <>, {formatMinutes(sceneMin)} so far</>}
                  </span>
                )}
                {current.type && <span>{current.type}</span>}
                {current.map && <span>{current.map}</span>}
                {current.place && <span>{world.places.find((p) => p.id === current.place)?.name}</span>}
              </div>
              <div className="play-text mt-6" data-players={session.players} onClick={onTextClick} dangerouslySetInnerHTML={{ __html: scene?.html ?? "" }} ref={(el) => markPartySize(el, session.players)} />
            </article>
          ) : null}

          {/* Where next: always at hand */}
          {current && (
            <div className="sticky bottom-0 mt-auto border-t border-border bg-background/95 px-6 py-4 backdrop-blur md:px-10">
              <div className="mx-auto flex max-w-[760px] items-center gap-3">
                <p className={cn(label, "hidden w-24 shrink-0 text-muted-foreground sm:block")}>Where next</p>
                {next.length && !session.ended ? (
                  next.map((l, i) => {
                    const s = byId.get(l.to)!;
                    return (
                      <button key={l.to} type="button" onClick={() => advance(l.to)} className="group flex h-14 min-w-0 flex-1 items-center gap-3 rounded-[2px] border border-border px-4 text-left hover:border-primary hover:bg-primary hover:text-primary-foreground">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-[2px] border border-current text-[12px] font-semibold opacity-60">{i + 1}</span>
                        <span className="min-w-0 flex-1">
                          {l.label && <span className="block truncate text-[12px] font-semibold text-primary group-hover:text-primary-foreground">{l.label}</span>}
                          <span className="block truncate font-display text-[17px] font-bold uppercase leading-tight">{s.name}</span>
                        </span>
                        <ArrowRight className="size-5 shrink-0" />
                      </button>
                    );
                  })
                ) : (
                  <button type="button" onClick={() => setSession({ ...session, ended: session.ended ?? Date.now() })} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[2px] bg-primary font-display text-[17px] font-bold uppercase text-primary-foreground hover:bg-primary/90">
                    <Flag className="size-5" /> End the session
                  </button>
                )}
              </div>
            </div>
          )}
        </main>

        {/* At hand: who is here and what to keep count of */}
        <aside className="hidden w-[320px] shrink-0 flex-col border-l border-border xl:flex">
          <div className="flex border-b border-border">
            {(
              [
                ["foes", "Foes", Skull, scene?.foes.length ?? 0],
                ["people", "People", Users, scene?.people.length ?? 0],
                ["items", "Items", Gem, scene?.items.length ?? 0],
              ] as const
            ).map(([id, l, Icon, n]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={cn("relative flex h-11 flex-1 items-center justify-center gap-1.5 font-display text-[13px] font-semibold uppercase tracking-[0.08em]", tab === id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-4" /> {l}
                {n > 0 && <span className="text-[11px] opacity-60">{n}</span>}
                {tab === id && <span className="absolute inset-x-3 bottom-0 h-[2px] bg-primary" />}
              </button>
            ))}
          </div>
          <div className="flex-1 space-y-2 overflow-auto p-4">
            {tab === "foes" &&
              (scene?.foes.length ? (
                scene.foes.map((f, i) => (
                  <button key={i} type="button" disabled={!f.ref || !text.refs.has(f.ref)} onClick={() => f.ref && setRef(f.ref)} className="block w-full rounded-[2px] border border-border bg-card p-3 text-left enabled:hover:border-foreground/40">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-[17px] font-bold uppercase leading-tight">{f.name}</span>
                      <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">
                        AC {f.ac} · HP {f.hp}
                      </span>
                    </span>
                    {f.as && <span className="block text-[12px] text-muted-foreground">Uses the {f.as} stats</span>}
                    {f.abilities && <span className="mt-1 block text-[13px] leading-snug text-foreground/80">{f.abilities}</span>}
                    <span className="mt-1 block text-[11.5px] text-muted-foreground">Init {f.init}</span>
                  </button>
                ))
              ) : (
                <p className="text-[13px] text-muted-foreground">No fights planned in this scene.</p>
              ))}
            {tab === "people" &&
              (scene?.people.length ? (
                scene.people.map((p) => (
                  <div key={p.id} className="rounded-[2px] border border-border bg-card p-3">
                    <p className="font-display text-[17px] font-bold uppercase leading-tight">{p.name}</p>
                    <p className="text-[12.5px] text-muted-foreground">{p.role}</p>
                    {p.facts.map(([k, v]) => (
                      <p key={k} className="mt-1.5 text-[13px] leading-snug">
                        <b className="font-semibold">{k}.</b> {v}
                      </p>
                    ))}
                    {p.ref && text.refs.has(p.ref) && (
                      <button type="button" onClick={() => setRef(p.ref!)} className="mt-2 text-[12.5px] font-semibold text-primary hover:underline">
                        Stat block
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-[13px] text-muted-foreground">Nobody new here.</p>
              ))}
            {tab === "items" &&
              (scene?.items.length ? (
                scene.items.map((it) => (
                  <button key={it.id} type="button" onClick={() => setRef(it.id)} className="block w-full rounded-[2px] border border-border bg-card p-3 text-left hover:border-foreground/40">
                    <span className="font-display text-[17px] font-bold uppercase">{it.name}</span>
                  </button>
                ))
              ) : (
                <p className="text-[13px] text-muted-foreground">No items in this scene.</p>
              ))}
          </div>
          {trackers.map((t) => {
            const v = session.trackers[t.name] ?? 0;
            const set = (n: number) => setSession({ ...session, trackers: { ...session.trackers, [t.name]: n } });
            return (
              <div key={t.name} className="border-t border-border p-4">
                <p className={cn(label, "mb-2 flex justify-between text-muted-foreground")}>
                  {t.name}{" "}
                  <span className="text-foreground">
                    {v} / {t.max}
                  </span>
                </p>
                <div className="flex gap-1">
                  {Array.from({ length: t.max }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`${t.name} ${i + 1}`}
                      onClick={() => set(i + 1 === v ? i : i + 1)}
                      className={cn("h-7 flex-1 rounded-[2px]", i < v ? (t.marks.some((m) => i + 1 >= m) ? "bg-primary" : "bg-foreground") : "bg-secondary", t.marks.includes(i + 1) && "ring-1 ring-inset ring-primary/60")}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </aside>
      </div>

      {reading && (
        <button type="button" onClick={() => setReading(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-background/[0.97] p-8 text-left md:p-16">
          <span className="max-w-[900px]">
            <span className={cn(label, "mb-6 block text-primary")}>Read aloud · {current?.name}</span>
            <span className="play-read block [font-family:var(--font-crimson),Georgia,serif] text-[30px] italic leading-[1.5] md:text-[34px]" dangerouslySetInnerHTML={{ __html: reading }} />
            <span className="mt-10 flex items-center gap-2 text-[13px] text-muted-foreground">
              <X className="size-4" /> Tap or press Esc to close
            </span>
          </span>
        </button>
      )}

      {ref && text.refs.get(ref) && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onClick={() => setRef(null)}>
          <div className="h-full w-full max-w-[460px] overflow-auto border-l border-border bg-background p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex justify-end">
              <button type="button" aria-label="Close" onClick={() => setRef(null)} className="flex size-9 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-secondary hover:text-foreground">
                <X className="size-5" />
              </button>
            </div>
            <div className="play-text play-ref" onClick={onTextClick} dangerouslySetInnerHTML={{ __html: text.refs.get(ref)! }} />
          </div>
        </div>
      )}

      {session.ended && <Summary flow={flow} session={session} writeHref={writeHref} onResume={() => setSession({ ...session, ended: undefined })} onNew={() => setSession(null)} />}
    </div>
  );
}

/** Marks the Party size row for tonight's number of players ("5–6" covers 5 and 6). */
function markPartySize(el: HTMLElement | null, players: number) {
  if (!el) return;
  el.querySelectorAll<HTMLElement>(".sc-row").forEach((row) => {
    const n = row.querySelector(".sc-n")?.textContent ?? "";
    const [a, b] = n.split(/[–-]/).map((x) => parseInt(x, 10));
    const hit = !isNaN(a) && (isNaN(b) ? players === a : players >= a && players <= b);
    row.classList.toggle("is-tonight", hit);
  });
}

function RouteRail({ flow, scenes, session, onJump }: { flow: Flow; scenes: FlowScene[]; session: Session; onJump: (id: string) => void }) {
  const current = session.route.at(-1)!;
  const taken = new Set(session.route);
  return (
    <ol className="relative space-y-1 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-border">
      {scenes.map((s) => {
        const now = s.id === current;
        const done = taken.has(s.id) && !now;
        const gone = !taken.has(s.id) && !pathBetween(flow, current, s.id);
        const i = session.route.indexOf(s.id);
        const choice = i > 0 ? flow.links.find((l) => l.from === session.route[i - 1] && l.to === s.id)?.label : undefined;
        return (
          <li key={s.id}>
            <button type="button" onClick={() => onJump(s.id)} title={now ? undefined : done ? "Go back to this scene" : "Jump to this scene"} className={cn("relative flex w-full items-start gap-3 rounded-[2px] py-1.5 text-left hover:bg-secondary/60", gone && "opacity-30")}>
              <span className={cn("relative z-10 mt-0.5 flex size-[31px] shrink-0 items-center justify-center rounded-full border font-display text-[15px] font-bold", now ? "border-primary bg-primary text-primary-foreground" : done ? "border-foreground/40 bg-background text-foreground" : "border-border bg-background text-muted-foreground")}>
                {done ? <Check className="size-4" /> : s.number}
              </span>
              <span className="min-w-0 pt-1">
                {choice && <span className="block text-[11.5px] font-semibold text-primary">{choice}</span>}
                <span className={cn("block truncate text-[14px]", now ? "font-semibold" : done ? "text-foreground/80" : "text-muted-foreground", gone && "line-through")}>{s.name}</span>
                <span className="block text-[11.5px] text-muted-foreground">{s.time}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** The world map in Play: tonight's route from place to place, the place you are at, and what players haven't found yet. */
function PlayWorld({ world, flow, session, onJump }: { world: World; flow: Flow; session: Session; onJump: (id: string) => void }) {
  const byId = new Map(flow.scenes.map((s) => [s.id, s]));
  const visited = new Set(session.route.map((id) => byId.get(id)?.place).filter(Boolean));
  const current = byId.get(session.route.at(-1)!)?.place;
  const pts = session.route
    .map((id) => world.places.find((p) => p.id === byId.get(id)?.place))
    .filter((p, i, a) => p && p !== a[i - 1]) as typeof world.places;
  const [ratio, setRatio] = React.useState(1.4);
  return (
    <div className="flex size-full items-center justify-center">
      <div className="relative max-h-full w-full overflow-hidden rounded-[2px] border border-border" style={{ aspectRatio: ratio, maxWidth: `calc((100dvh - 14rem) * ${ratio})` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={world.map} alt="World map" onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} className="absolute inset-0 size-full [filter:brightness(.42)_saturate(.7)]" />
        <svg className="absolute inset-0 size-full" viewBox="0 0 1 1" preserveAspectRatio="none">
          {world.regions.map((r) => (
            <polygon key={r.id} points={r.outline.map((p) => p.join(",")).join(" ")} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
          ))}
          {pts.length > 1 && <polyline points={pts.map((p) => p.at.join(",")).join(" ")} fill="none" stroke="var(--primary)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        </svg>
        {world.regions.map((r) => {
          if (r.outline.length < 3) return null;
          const cx = r.outline.reduce((a, p) => a + p[0], 0) / r.outline.length;
          const bottom = Math.max(...r.outline.map((p) => p[1]));
          return (
            <span key={r.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-full text-center" style={{ left: `${cx * 100}%`, top: `calc(${bottom * 100}% - 8px)` }}>
              <span className="block font-display text-[14px] font-bold uppercase tracking-[0.1em] [text-shadow:0_0_6px_#000]">{r.name}</span>
              {r.state && <span className="block text-[11.5px] font-semibold italic text-foreground/70 [text-shadow:0_0_6px_#000]">{r.state}</span>}
            </span>
          );
        })}
        {world.places.map((p) => {
          const here = p.id === current;
          const seen = visited.has(p.id);
          const scenes = flow.scenes.filter((s) => s.place === p.id);
          return (
            <button
              key={p.id}
              type="button"
              disabled={!scenes.length}
              onClick={() => scenes[0] && onJump(scenes.find((s) => !session.route.includes(s.id))?.id ?? scenes[0].id)}
              title={p.hidden && !seen ? "Players haven't found this place yet" : undefined}
              className={cn("absolute flex -translate-x-[8px] -translate-y-1/2 items-center gap-1.5 whitespace-nowrap", p.hidden && !seen && "opacity-50")}
              style={{ left: `${p.at[0] * 100}%`, top: `${p.at[1] * 100}%` }}
            >
              {here && <span className="absolute -left-[9px] top-1/2 size-[34px] -translate-y-1/2 rounded-full bg-primary/25" />}
              <span className={cn("relative size-4 shrink-0 rounded-full border-[3px] border-[#1b1a18]", here ? "bg-primary" : seen ? "bg-foreground" : "bg-foreground/50")} />
              <span className={cn("text-[14px] [text-shadow:0_0_4px_#000,0_0_8px_#000]", here ? "font-bold text-foreground" : "font-semibold text-foreground/85", p.hidden && !seen && "italic")}>{p.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StartScreen({ title, tagline, cover, flow, trackers, writeHref, onStart }: { title: string; tagline?: string; cover?: string; flow: Flow; trackers: Tracker[]; writeHref: string; onStart: (players: number) => void }) {
  const [players, setPlayers] = React.useState(4);
  const longest = Math.max(0, ...flow.routes.map((r) => r.minutes));
  const shortest = Math.min(...flow.routes.map((r) => r.minutes).filter((m) => m > 0), longest);
  // What to have ready, in the order the book needs it.
  const maps = [...new Set(flow.scenes.map((s) => s.map).filter((m): m is string => !!m && !/^none$/i.test(m)))];
  return (
    <div data-style="vanguardnight" className="relative flex min-h-dvh flex-col bg-background text-foreground">
      {cover && <div className="absolute inset-0 bg-cover bg-center opacity-25" style={{ backgroundImage: `url('${cover}')` }} />}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/85 to-background/40" />
      <header className="relative flex h-14 items-center px-4">
        <Link href={writeHref} className="flex h-9 items-center gap-1.5 rounded-[2px] px-2 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground">
          <ChevronLeft className="size-4" /> Back to writing
        </Link>
      </header>
      <div className="relative mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-6 pb-16">
        <RavenMark className="size-8 text-primary" />
        <h1 className="mt-4 font-display text-[64px] font-bold uppercase leading-[0.9]">{title}</h1>
        {tagline && <p className="mt-4 max-w-[560px] [font-family:var(--font-crimson),Georgia,serif] text-[19px] leading-relaxed text-foreground/85">{tagline}</p>}
        <div className="mt-8 grid gap-6 border-y border-border py-6 sm:grid-cols-2">
          <div>
            <p className={cn(label, "mb-2 text-muted-foreground")}>Players tonight</p>
            <div className="flex gap-1">
              {[2, 3, 4, 5, 6, 7].map((n) => (
                <button key={n} type="button" onClick={() => setPlayers(n)} className={cn("h-10 flex-1 rounded-[2px] font-display text-[18px] font-bold", players === n ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/70")}>
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] text-muted-foreground">Party size notes in each scene follow this number.</p>
          </div>
          <div className="text-[14px] leading-relaxed">
            <p className={cn(label, "mb-2 text-muted-foreground")}>Have ready</p>
            <p>
              {flow.scenes.length} scenes, {longest ? (shortest !== longest ? `${formatMinutes(shortest)} to ${formatMinutes(longest)}` : formatMinutes(longest)) : "no times set"}
            </p>
            {maps.length > 0 && <p className="text-foreground/80">Battle maps: {maps.join(", ")}</p>}
            {trackers.length > 0 && <p className="text-foreground/80">Keep count of: {trackers.map((t) => t.name).join(", ")}</p>}
          </div>
        </div>
        <button type="button" onClick={() => onStart(players)} className="mt-8 flex h-14 items-center justify-center gap-2 rounded-[2px] bg-primary font-display text-[20px] font-bold uppercase tracking-[0.06em] text-primary-foreground hover:bg-primary/90">
          Start the session <ArrowRight className="size-5" />
        </button>
        <p className="mt-3 text-center text-[12.5px] text-muted-foreground">Keys 1, 2, 3 pick where the story goes next. The session is kept in this browser.</p>
      </div>
    </div>
  );
}

function Summary({ flow, session, writeHref, onResume, onNew }: { flow: Flow; session: Session; writeHref: string; onResume: () => void; onNew: () => void }) {
  const byId = new Map(flow.scenes.map((s) => [s.id, s]));
  const end = session.ended ?? session.started;
  const rows = session.route.map((id, i) => {
    const s = byId.get(id)!;
    const took = Math.round(((session.at[i + 1] ?? end) - session.at[i]) / 60000);
    return { s, took, planned: minutesOf(s.time) };
  });
  const total = Math.round((end - session.started) / 60000);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/[0.97] p-6">
      <div className="w-full max-w-[560px]">
        <p className={cn(label, "text-primary")}>Session over</p>
        <h2 className="mt-1 font-display text-[44px] font-bold uppercase leading-none">{formatMinutes(total) || "Under a minute"}</h2>
        <p className="mt-2 text-[14px] text-muted-foreground">Tonight&apos;s route, with the time each scene took against the time planned.</p>
        <ol className="mt-6 divide-y divide-border border-y border-border">
          {rows.map(({ s, took, planned }) => (
            <li key={s.id} className="flex items-baseline gap-3 py-2.5 text-[14px]">
              <span className="w-5 text-right font-display font-bold text-muted-foreground">{s.number}</span>
              <span className="flex-1">{s.name}</span>
              <span className={cn("tabular-nums", planned && took > planned * 1.25 ? "text-primary" : "text-foreground/80")}>{formatMinutes(took) || "0 min"}</span>
              <span className="w-20 text-right text-[12.5px] tabular-nums text-muted-foreground">{planned ? `of ${formatMinutes(planned)}` : ""}</span>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-2">
          <button type="button" onClick={onResume} className="flex h-11 items-center gap-2 rounded-[2px] border border-border px-4 text-[14px] hover:bg-secondary">
            <Undo2 className="size-4" /> Keep playing
          </button>
          <Link href={writeHref} className="flex h-11 items-center gap-2 rounded-[2px] border border-border px-4 text-[14px] hover:bg-secondary">
            <ChevronLeft className="size-4" /> Back to writing
          </Link>
          <button type="button" onClick={onNew} className="ml-auto flex h-11 items-center gap-2 rounded-[2px] bg-primary px-4 font-display text-[15px] font-bold uppercase tracking-[0.06em] text-primary-foreground">
            <RotateCcw className="size-4" /> New session
          </button>
        </div>
      </div>
    </div>
  );
}
