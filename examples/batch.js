// Batch: read every image in a folder and write the key fields to out/documents.csv.
// One /document/read call per image (each image is treated as a front side).
//
// Usage: node examples/batch.js [folder] [--concurrency 3]
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { SAMPLES_DIR, client, run } from "../src/env.js";
import { parseRead } from "../src/veristack.js";

const { values, positionals } = parseArgs({
  options: { concurrency: { type: "string", default: "3" } },
  allowPositionals: true,
});
const COLUMNS = ["file", "document", "country", "score", "name", "number", "birth", "expiry", "checks_failed", "error"];

run(async () => {
  const vs = client();
  const dir = resolve(positionals[0] ?? SAMPLES_DIR);
  const files = readdirSync(dir).filter((f) => [".jpg", ".jpeg", ".png", ".webp"].includes(extname(f).toLowerCase()));
  if (!files.length) throw new Error(`No images in ${dir}`);

  const rows = [];
  let next = 0;
  async function worker() {
    while (next < files.length) {
      const file = files[next++];
      try {
        const d = parseRead(await vs.readDocument(join(dir, file)));
        const f = d.fields;
        rows.push({
          file,
          document: d.documentName ?? "",
          country: d.country ?? "",
          score: d.score ?? "",
          name: f.surnameAndGivenNames ?? [f.givenNames, f.surname].filter(Boolean).join(" "),
          number: f.documentNumber ?? "",
          birth: f.dateOfBirth ?? "",
          expiry: f.dateOfExpiry ?? "",
          checks_failed: d.checks.filter((c) => c.status === "fail").map((c) => c.key).join(" "),
          error: "",
        });
        console.log(`OK   ${file}: ${d.documentName ?? "not recognised"}`);
      } catch (err) {
        rows.push({ file, error: err.message });
        console.log(`FAIL ${file}: ${err.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Number(values.concurrency)) }, worker));

  rows.sort((a, b) => a.file.localeCompare(b.file));
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n");
  mkdirSync("out", { recursive: true });
  writeFileSync("out/documents.csv", csv + "\r\n");
  console.log(`\n${rows.length} row(s) -> out/documents.csv`);
});
