/**
 * Chrome writes every colour as RGB, so pure black text would become 4-colour "rich black" when converted
 * to CMYK, which blurs small text if the plates are slightly out of register. This rewrites neutral RGB
 * fills and strokes (black and greys, r = g = b) as DeviceGray, which Ghostscript then maps to the K plate only.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync, deflateSync } from "node:zlib";
import { PDFDocument, PDFName, PDFRawStream, PDFNumber } from "pdf-lib";

export async function grayToK(input, output, { bleedMm = 0 } = {}) {
  const doc = await PDFDocument.load(readFileSync(input), { updateMetadata: false });
  let changed = 0;
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const d = obj.dict;
    const sub = d.get(PDFName.of("Subtype"));
    const type = d.get(PDFName.of("Type"));
    if (sub && sub !== PDFName.of("Form")) continue; // images, fonts
    if (type && type !== PDFName.of("XObject")) continue; // xref, object streams, metadata
    if (d.get(PDFName.of("Length1")) || d.get(PDFName.of("Length2"))) continue; // font programs
    const filter = d.get(PDFName.of("Filter"));
    if (filter && filter !== PDFName.of("FlateDecode")) continue;
    let text;
    try {
      text = (filter ? inflateSync(obj.contents) : Buffer.from(obj.contents)).toString("latin1");
    } catch {
      continue;
    }
    let n = 0;
    const out = text.replace(/(^|[\s\]>)])(\d*\.?\d+) (\d*\.?\d+) (\d*\.?\d+) (rg|RG)(?=\s)/g, (m, pre, r, g, b, op) => {
      if (r !== g || g !== b) return m;
      n++;
      return `${pre}${r} ${op === "rg" ? "g" : "G"}`;
    });
    if (!n) continue;
    changed += n;
    const bytes = Buffer.from(out, "latin1");
    const data = filter ? deflateSync(bytes) : bytes;
    d.set(PDFName.of("Length"), PDFNumber.of(data.length));
    // Swap in the new bytes on the same object number.
    obj.contents = data;
  }
  // Tell the printer where the trim line is: TrimBox = page minus the bleed, BleedBox = the whole page.
  if (bleedMm > 0) {
    const b = (bleedMm / 25.4) * 72;
    for (const page of doc.getPages()) {
      const { width, height } = page.getMediaBox();
      page.setBleedBox(0, 0, width, height);
      page.setTrimBox(b, b, width - 2 * b, height - 2 * b);
    }
  }
  writeFileSync(output, await doc.save({ useObjectStreams: false }));
  return changed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const n = await grayToK(process.argv[2], process.argv[3]);
  console.log(`${n} neutral colours rewritten as grey`);
}
