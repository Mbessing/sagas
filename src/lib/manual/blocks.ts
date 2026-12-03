/** Finds the block around the cursor, so the inspector can show a form for it. Lines are 1-based. */
export type BlockAt = {
  kind: string;
  form: "fence" | "container";
  /** Line of the opening ``` or ::: */
  start: number;
  /** Line of the closing ``` or ::: */
  end: number;
  /** Text after :::name (the title), containers only. */
  arg: string;
  /** Lines between the fences. */
  body: string;
};

export const FENCE_KINDS = ["npc", "scene", "location", "scale", "quickstats", "statblock", "item", "spell", "map"] as const;
export const CONTAINER_KINDS = ["read-aloud", "tip", "cue", "sidebar", "rule", "secrets", "rewards", "handout"] as const;

export function blockAt(source: string, cursorLine: number): BlockAt | null {
  const lines = source.split("\n");
  const at = Math.min(Math.max(cursorLine, 1), lines.length) - 1;

  // Fenced data blocks first: they can sit inside a :::wide.
  let open = -1;
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^```/.test(l)) {
      if (!inFence) {
        open = i;
        inFence = true;
      } else {
        if (open <= at && i >= at) {
          const kind = lines[open].slice(3).trim().split(/\s+/)[0];
          if ((FENCE_KINDS as readonly string[]).includes(kind))
            return { kind, form: "fence", start: open + 1, end: i + 1, arg: "", body: lines.slice(open + 1, i).join("\n") };
          return null;
        }
        inFence = false;
      }
    }
  }

  // Then ::: containers (innermost that holds the cursor).
  const stack: { i: number; name: string; arg: string }[] = [];
  let found: BlockAt | null = null;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^:::\s*([a-z][\w-]*)\s*(.*)$/i);
    if (m) {
      stack.push({ i, name: m[1], arg: m[2] });
      continue;
    }
    if (/^:::\s*$/.test(lines[i]) && stack.length) {
      const o = stack.pop()!;
      if (o.i <= at && i >= at && (CONTAINER_KINDS as readonly string[]).includes(o.name)) {
        if (!found || o.i > found.start - 1) found = { kind: o.name, form: "container", start: o.i + 1, end: i + 1, arg: o.arg, body: lines.slice(o.i + 1, i).join("\n") };
      }
    }
  }
  return found;
}

/** Headings of a chapter, for the outline. */
export function headings(source: string) {
  const out: { level: number; text: string; line: number }[] = [];
  let fence = false;
  source.split("\n").forEach((l, i) => {
    if (/^```/.test(l)) fence = !fence;
    if (fence) return;
    const m = l.match(/^(#{1,2})\s+(.+)$/);
    if (m) out.push({ level: m[1].length, text: m[2].replace(/[*_`]/g, "").trim(), line: i + 1 });
  });
  return out;
}

export function wordCount(source: string) {
  const text = source
    .replace(/^---[\s\S]*?\n---/, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^:::.*$/gm, " ")
    .replace(/[#*_>`|[\]]/g, " ");
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
}
