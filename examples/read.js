// Read an ID: classification, OCR fields, MRZ, barcode, checks and image crops.
// Usage: node examples/read.js [front.jpg] [back.jpg] [--json]
// Image crops (portrait, signature, ...) are saved to out/<front-name>/.
import { mkdirSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { client, imageArg, run, show } from "../src/env.js";
import { KEY_FIELDS, humanize, isPast, keyFieldsOf, parseRead } from "../src/veristack.js";

const { values, positionals } = parseArgs({ options: { json: { type: "boolean" } }, allowPositionals: true });
const ICON = { pass: "OK", fail: "FAIL", skip: "-" };

run(async () => {
  const vs = client();
  const front = imageArg(positionals[0], "doc-nv-license-front.jpg");
  const back = positionals[0] ? imageArg(positionals[1]) : imageArg(undefined, "doc-nv-license-back.jpg");

  const raw = await vs.readDocument(front, back);
  if (values.json) show("POST /document/read", raw);
  const doc = parseRead(raw);

  if (!doc.recognised) return console.log("\nDocument not recognised. Try a sharper, straight-on photo.");

  console.log(`\n${doc.documentName}`);
  console.log(`${doc.country} | recognition score ${doc.score}${doc.verified !== null ? ` | ${doc.verified ? "verified" : "NOT verified"}` : ""}`);

  section("Holder & document", keyFieldsOf(doc.fields).map((k) => {
    const v = doc.fields[k].replace(/\n/g, ", ");
    return [humanize(k), k === "dateOfExpiry" && isPast(v) ? `${v}  (EXPIRED)` : v];
  }));
  const others = Object.entries(doc.fields).filter(([k]) => !KEY_FIELDS.includes(k));
  section("Other printed fields", others.map(([k, v]) => [humanize(k), v.replace(/\n/g, ", ")]));
  section("MRZ", Object.entries(doc.mrz).map(([k, v]) => [humanize(k), v]));
  section("Barcode", Object.entries(doc.barcode).map(([k, v]) => [humanize(k), v]));
  section("Checks", doc.checks.map((c) => [`${ICON[c.status]} ${c.label}`, c.reason ?? c.status]));
  section("Image quality", doc.quality.map((q) => [q.label, q.value === 1 ? "ok" : String(q.value)]));

  if (doc.images.length) {
    const dir = `out/${basename(front).replace(/\.\w+$/, "")}`;
    mkdirSync(dir, { recursive: true });
    for (const im of doc.images) {
      const file = `${dir}/p${im.page}-${im.name.replace(/[^\w-]+/g, "_")}.jpg`;
      writeFileSync(file, Buffer.from(im.b64, "base64"));
    }
    console.log(`\n${doc.images.length} image crop(s) saved to ${dir}/${doc.portrait ? " (portrait included, ready for face matching)" : ""}`);
  }
});

function section(title, rows) {
  if (!rows.length) return;
  console.log(`\n${title}`);
  const w = Math.min(28, Math.max(...rows.map(([k]) => k.length)));
  for (const [k, v] of rows) console.log(`  ${k.padEnd(w)}  ${v}`);
}
