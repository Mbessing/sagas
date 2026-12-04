/** Small text helpers for the editor: the outline's headings and the word count. */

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
