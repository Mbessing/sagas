import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { SETTINGS_FILE, type ManualSource } from "./types";

/**
 * Where manuals are read from and saved to.
 * - GitHub (when MANUAL_GITHUB_TOKEN is set): reads and commits content/manuals/** on MANUAL_GITHUB_BRANCH
 *   (default "main"), so saving from the live site works and every save is a commit you can undo.
 * - Local files otherwise. Saving to files only works with `npm run dev` (Vercel's disk is read-only).
 */
const ROOT = path.join(process.cwd(), "content", "manuals");
const REPO = process.env.MANUAL_GITHUB_REPO ?? "Mbessing/sagas";
const BRANCH = process.env.MANUAL_GITHUB_BRANCH ?? "main";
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
  return { slug, settings, chapters };
}

export async function writeFile(slug: string, name: string, source: string) {
  if (!isSafeSlug(slug) || !isSafeFile(name)) throw new Error("That file name is not allowed.");
  const kind = storeKind();
  if (kind === "read-only") throw new Error("Saving is off here. Set MANUAL_GITHUB_TOKEN on Vercel, or run the site with npm run dev.");
  if (kind === "github") {
    const p = `content/manuals/${slug}/${name}`;
    let sha: string | undefined;
    try {
      sha = (await gh<GhFile>(`contents/${p}?ref=${BRANCH}`)).sha;
    } catch {
      sha = undefined;
    }
    await gh(`contents/${p}`, {
      method: "PUT",
      body: JSON.stringify({
        message: `Manual: update ${slug}/${name}`,
        content: Buffer.from(source, "utf8").toString("base64"),
        branch: BRANCH,
        ...(sha ? { sha } : {}),
      }),
    });
    return;
  }
  const dir = path.join(ROOT, slug);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), source, "utf8");
}

export async function deleteFile(slug: string, name: string) {
  if (!isSafeSlug(slug) || !isSafeFile(name) || name === "manual.yml") throw new Error("That file can't be deleted.");
  const kind = storeKind();
  if (kind === "read-only") throw new Error("Saving is off here.");
  if (kind === "github") {
    const p = `content/manuals/${slug}/${name}`;
    let sha: string;
    try {
      sha = (await gh<GhFile>(`contents/${p}?ref=${BRANCH}`)).sha;
    } catch {
      return; // already gone
    }
    await gh(`contents/${p}`, { method: "DELETE", body: JSON.stringify({ message: `Manual: remove ${slug}/${name}`, sha, branch: BRANCH }) });
    return;
  }
  await fs.rm(path.join(ROOT, slug, name), { force: true });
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
