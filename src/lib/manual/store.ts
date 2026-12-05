import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { SETTINGS_FILE, type ManualSource } from "./types";
import { parseTheme, SAFE_THEME_ID, type Theme } from "./themes";

/**
 * Where manuals are read from and saved to.
 * - GitHub (when MANUAL_GITHUB_TOKEN is set): reads and commits content/manuals/** on MANUAL_GITHUB_BRANCH
 *   (default "main"), so saving from the live site works and every save is a commit you can undo.
 * - Local files otherwise. Saving to files only works with `npm run dev` (Vercel's disk is read-only).
 */
const ROOT = path.join(process.cwd(), "content", "manuals");
const THEMES = "content/manual-themes";
const REPO = process.env.MANUAL_GITHUB_REPO ?? "Mbessing/sagas";
// A Vercel preview reads and saves on its own branch, so a manual added on a branch shows up in that branch's preview.
const BRANCH =
  process.env.MANUAL_GITHUB_BRANCH ??
  (process.env.VERCEL_ENV === "preview" ? process.env.VERCEL_GIT_COMMIT_REF : undefined) ??
  "main";
const TOKEN = process.env.MANUAL_GITHUB_TOKEN;

const SAFE_SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;
const SAFE_FILE = /^(manual\.yml|[a-z0-9][a-z0-9-]{0,80}\.md)$/;
export const isSafeSlug = (s: string) => SAFE_SLUG.test(s);
export const isSafeFile = (s: string) => SAFE_FILE.test(s);

export type StoreKind = "github" | "files" | "read-only";
export function storeKind(): StoreKind {
  if (TOKEN) return "github";
  return process.env.NODE_ENV === "development" ? "files" : "read-only";
}

/* ---------- GitHub ---------- */

async function gh<T>(apiPath: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${apiPath}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}
type GhEntry = { name: string; path: string; type: string; sha: string };
type GhFile = GhEntry & { content: string; encoding: string };
const fromB64 = (s: string) => Buffer.from(s, "base64").toString("utf8");

/* ---------- API ---------- */

export async function listManuals(): Promise<string[]> {
  if (storeKind() === "github") {
    const items = await gh<GhEntry[]>(`contents/content/manuals?ref=${BRANCH}`);
    return items.filter((i) => i.type === "dir" && isSafeSlug(i.name)).map((i) => i.name);
  }
  const items = await fs.readdir(ROOT, { withFileTypes: true });
  return items.filter((d) => d.isDirectory() && isSafeSlug(d.name)).map((d) => d.name).sort();
}

export async function readManual(slug: string): Promise<ManualSource | null> {
  if (!isSafeSlug(slug)) return null;
  let files: { name: string; source: string }[];
  if (storeKind() === "github") {
    let items: GhEntry[];
    try {
      items = await gh<GhEntry[]>(`contents/content/manuals/${slug}?ref=${BRANCH}`);
    } catch {
      return null;
    }
    const wanted = items.filter((i) => i.type === "file" && isSafeFile(i.name));
    files = await Promise.all(
      wanted.map(async (i) => {
        const f = await gh<GhFile>(`contents/${i.path}?ref=${BRANCH}`);
        return { name: i.name, source: fromB64(f.content) };
      }),
    );
  } else {
    const dir = path.join(ROOT, slug);
    let names: string[];
    try {
      names = (await fs.readdir(dir)).filter(isSafeFile);
    } catch {
      return null;
    }
    files = await Promise.all(names.map(async (name) => ({ name, source: await fs.readFile(path.join(dir, name), "utf8") })));
  }
  const settings = files.find((f) => f.name === SETTINGS_FILE)?.source ?? "title: Untitled manual\n";
  const chapters = files.filter((f) => f.name !== SETTINGS_FILE).sort((a, b) => a.name.localeCompare(b.name));
  return withTheme({ slug, settings, chapters });
}

/** The manual with the theme its manual.yml names. */
async function withTheme(m: ManualSource): Promise<ManualSource> {
  const id = m.settings.match(/^theme\s*:\s*["']?([a-z0-9-]+)/m)?.[1];
  if (!id) return m;
  const theme = (await listThemes()).find((t) => t.id === id);
  return theme ? { ...m, theme } : m;
}

/* ---------- themes ---------- */

// One read serves every manual on a page: listing manuals would otherwise read the themes once each.
let themeCache: { at: number; themes: Promise<Theme[]> } | null = null;
export function listThemes(): Promise<Theme[]> {
  if (!themeCache || Date.now() - themeCache.at > 3000) themeCache = { at: Date.now(), themes: readThemes() };
  return themeCache.themes;
}

async function readThemes(): Promise<Theme[]> {
  let files: { id: string; text: string }[] = [];
  try {
    if (storeKind() === "github") {
      const items = await gh<GhEntry[]>(`contents/${THEMES}?ref=${BRANCH}`);
      files = await Promise.all(
        items
          .filter((i) => i.type === "file" && i.name.endsWith(".yml"))
          .map(async (i) => ({ id: i.name.slice(0, -4), text: fromB64((await gh<GhFile>(`contents/${i.path}?ref=${BRANCH}`)).content) })),
      );
    } else {
      const dir = path.join(process.cwd(), THEMES);
      const names = (await fs.readdir(dir)).filter((n) => n.endsWith(".yml"));
      files = await Promise.all(names.map(async (n) => ({ id: n.slice(0, -4), text: await fs.readFile(path.join(dir, n), "utf8") })));
    }
  } catch {
    return [];
  }
  return files
    .filter((f) => SAFE_THEME_ID.test(f.id))
    .map((f) => parseTheme(f.id, f.text))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function writeTheme(id: string, source: string) {
  if (!SAFE_THEME_ID.test(id)) throw new Error("That theme name is not allowed.");
  await writePath(`${THEMES}/${id}.yml`, source, `Manual theme: update ${id}`);
  themeCache = null;
}

export async function deleteTheme(id: string) {
  if (!SAFE_THEME_ID.test(id)) throw new Error("That theme name is not allowed.");
  await deletePath(`${THEMES}/${id}.yml`, `Manual theme: remove ${id}`);
  themeCache = null;
}

/** Write one file of the repository (relative path): a commit on GitHub, or the file on disk. */
async function writePath(p: string, source: string | Buffer, message: string) {
  const kind = storeKind();
  if (kind === "read-only") throw new SavingOff();
  if (kind === "github") {
    let sha: string | undefined;
    try {
      sha = (await gh<GhFile>(`contents/${p}?ref=${BRANCH}`)).sha;
    } catch {
      sha = undefined;
    }
    await gh(`contents/${p}`, {
      method: "PUT",
      body: JSON.stringify({ message, content: (typeof source === "string" ? Buffer.from(source, "utf8") : source).toString("base64"), branch: BRANCH, ...(sha ? { sha } : {}) }),
    });
    return;
  }
  const full = path.join(process.cwd(), p);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, source);
}

async function deletePath(p: string, message: string) {
  const kind = storeKind();
  if (kind === "read-only") throw new SavingOff();
  if (kind === "github") {
    let sha: string;
    try {
      sha = (await gh<GhFile>(`contents/${p}?ref=${BRANCH}`)).sha;
    } catch {
      return; // already gone
    }
    await gh(`contents/${p}`, { method: "DELETE", body: JSON.stringify({ message, sha, branch: BRANCH }) });
    return;
  }
  await fs.rm(path.join(process.cwd(), p), { force: true });
}

/** Saving isn't set up on this deployment: a plain message for the person, the fix as detail. */
export class SavingOff extends Error {
  detail = "Set MANUAL_GITHUB_TOKEN (a fine-grained GitHub token with Contents: read and write on this repository) and MANUAL_PASSWORD in the Vercel project settings, then redeploy. On your own computer, npm run dev saves to the files.";
  constructor() {
    super("Saving isn't set up on this site yet, so nothing can be saved here.");
  }
}

export async function writeFile(slug: string, name: string, source: string) {
  if (!isSafeSlug(slug) || !isSafeFile(name)) throw new Error("That file name is not allowed.");
  await writePath(`content/manuals/${slug}/${name}`, source, `Manual: update ${slug}/${name}`);
}

export async function deleteFile(slug: string, name: string) {
  if (!isSafeSlug(slug) || !isSafeFile(name) || name === "manual.yml") throw new Error("That file can't be deleted.");
  await deletePath(`content/manuals/${slug}/${name}`, `Manual: remove ${slug}/${name}`);
}

/** Removes a whole manual (its chapters, settings and images): one commit on GitHub, or the folder on disk. */
export async function deleteManual(slug: string) {
  if (!isSafeSlug(slug)) throw new Error("That manual can't be deleted.");
  const kind = storeKind();
  if (kind === "read-only") throw new SavingOff();
  const dir = `content/manuals/${slug}/`;
  if (kind === "files") {
    await fs.rm(path.join(process.cwd(), dir), { recursive: true, force: true });
    return;
  }
  const head = await gh<{ object: { sha: string } }>(`git/ref/heads/${BRANCH}`);
  const commit = await gh<{ tree: { sha: string } }>(`git/commits/${head.object.sha}`);
  const all = await gh<{ tree: { path: string; type: string; mode: string }[] }>(`git/trees/${commit.tree.sha}?recursive=1`);
  const gone = all.tree.filter((e) => e.type === "blob" && e.path.startsWith(dir));
  if (!gone.length) return;
  const tree = await gh<{ sha: string }>(`git/trees`, {
    method: "POST",
    body: JSON.stringify({ base_tree: commit.tree.sha, tree: gone.map((e) => ({ path: e.path, mode: e.mode, type: "blob", sha: null })) }),
  });
  const next = await gh<{ sha: string }>(`git/commits`, {
    method: "POST",
    body: JSON.stringify({ message: `Manual: delete ${slug}`, tree: tree.sha, parents: [head.object.sha] }),
  });
  await gh(`git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: next.sha }) });
}

/** When the manual last changed: the latest commit touching it on GitHub, or the newest file time on disk. */
export async function lastModified(slug: string): Promise<string | null> {
  if (!isSafeSlug(slug)) return null;
  try {
    if (storeKind() === "github") {
      const commits = await gh<{ commit: { committer: { date: string } } }[]>(`commits?sha=${BRANCH}&path=content/manuals/${slug}&per_page=1`);
      return commits[0]?.commit.committer.date ?? null;
    }
    const dir = path.join(ROOT, slug);
    const names = (await fs.readdir(dir)).filter(isSafeFile);
    const times = await Promise.all(names.map(async (n) => (await fs.stat(path.join(dir, n))).mtimeMs));
    return times.length ? new Date(Math.max(...times)).toISOString() : null;
  } catch {
    return null;
  }
}

/* ---------- history ---------- */

export type Version = { sha: string; date: string; message: string; author: string };
const SAFE_SHA = /^[0-9a-f]{7,40}$/;

/** Saved versions of a manual, newest first: the commits that touched its folder. */
export async function history(slug: string): Promise<Version[]> {
  if (!isSafeSlug(slug)) return [];
  if (storeKind() === "github") {
    const commits = await gh<{ sha: string; commit: { message: string; author: { name: string; date: string } } }[]>(
      `commits?sha=${BRANCH}&path=content/manuals/${slug}&per_page=40`,
    );
    return commits.map((c) => ({ sha: c.sha, date: c.commit.author.date, message: c.commit.message.split("\n")[0], author: c.commit.author.name }));
  }
  try {
    const out = await git(["log", "-n", "40", "--format=%H%x1f%aI%x1f%s%x1f%an", "--", `content/manuals/${slug}`]);
    return out
      .split("\n")
      .filter(Boolean)
      .map((l) => {
        const [sha, date, message, author] = l.split("\x1f");
        return { sha, date, message, author };
      });
  } catch {
    return [];
  }
}

/** The manual as it was in one saved version. */
export async function readManualAt(slug: string, sha: string): Promise<ManualSource | null> {
  if (!isSafeSlug(slug) || !SAFE_SHA.test(sha)) return null;
  let files: { name: string; source: string }[];
  if (storeKind() === "github") {
    try {
      const items = await gh<GhEntry[]>(`contents/content/manuals/${slug}?ref=${sha}`);
      files = await Promise.all(
        items
          .filter((i) => i.type === "file" && isSafeFile(i.name))
          .map(async (i) => ({ name: i.name, source: fromB64((await gh<GhFile>(`contents/${i.path}?ref=${sha}`)).content) })),
      );
    } catch {
      return null;
    }
  } else {
    try {
      const names = (await git(["ls-tree", "--name-only", sha, `content/manuals/${slug}/`])).split("\n").map((p) => p.split("/").pop()!).filter(isSafeFile);
      files = await Promise.all(names.map(async (name) => ({ name, source: await git(["show", `${sha}:content/manuals/${slug}/${name}`]) })));
    } catch {
      return null;
    }
  }
  const settings = files.find((f) => f.name === SETTINGS_FILE)?.source ?? "title: Untitled manual\n";
  const chapters = files.filter((f) => f.name !== SETTINGS_FILE).sort((a, b) => a.name.localeCompare(b.name));
  return withTheme({ slug, settings, chapters });
}

async function git(args: string[]): Promise<string> {
  const { execFile } = await import("node:child_process");
  return new Promise((resolve, reject) =>
    execFile("git", args, { cwd: process.cwd(), maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => (err ? reject(err) : resolve(stdout))),
  );
}

/* ---------- images (portraits, maps …): content/manuals/<slug>/images/<name> ---------- */

const SAFE_IMAGE = /^[a-z0-9][a-z0-9-]{0,80}\.(png|jpg|webp)$/;
export const isSafeImage = (s: string) => SAFE_IMAGE.test(s);

export async function writeImage(slug: string, name: string, data: Buffer) {
  if (!isSafeSlug(slug) || !isSafeImage(name)) throw new Error("That image name is not allowed.");
  await writePath(`content/manuals/${slug}/images/${name}`, data, `Manual: add image ${slug}/${name}`);
}

export async function readImage(slug: string, name: string): Promise<Buffer | null> {
  if (!isSafeSlug(slug) || !isSafeImage(name)) return null;
  const p = `content/manuals/${slug}/images/${name}`;
  try {
    if (storeKind() === "github") {
      // The contents API only inlines files up to 1 MB; the raw media type works for any size.
      const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${p}?ref=${BRANCH}`, {
        headers: { Accept: "application/vnd.github.raw+json", Authorization: `Bearer ${TOKEN}`, "X-GitHub-Api-Version": "2022-11-28" },
        cache: "no-store",
      });
      return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
    }
    return await fs.readFile(path.join(process.cwd(), p));
  } catch {
    return null;
  }
}
