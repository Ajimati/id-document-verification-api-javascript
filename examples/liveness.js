// Document liveness: is this a genuine physical document, or a screen, photocopy or edited image?
// Usage: node examples/liveness.js [front.jpg] [back.jpg] [--json]
import { parseArgs } from "node:util";
import { client, imageArg, run, show } from "../src/env.js";
import { parseLiveness } from "../src/veristack.js";

const { values, positionals } = parseArgs({ options: { json: { type: "boolean" } }, allowPositionals: true });
const ICON = { pass: "OK", fail: "FAIL", skip: "-" };

run(async () => {
  const vs = client();
  const front = imageArg(positionals[0], "doc-passport.jpg");
  const back = imageArg(positionals[1]);

  const raw = await vs.documentLiveness(front, back);
  if (values.json) show("POST /document/liveness", raw);
  const r = parseLiveness(raw);

  if (!r.supported) {
    return console.log(`\nNo supported document recognised (overall: ${r.overall ?? "none"}).`);
  }
  console.log(`\n${r.documentName ?? "Document"}`);
  console.log(`Result: ${r.authentic ? "GENUINE" : "NOT GENUINE"} (${r.label})`);

  for (const p of r.pages) {
    console.log(`\nPage ${p.index} (${p.index === 0 ? "front" : "back"}): ${p.overall}`);
    for (const g of p.groups) {
      const head = g.score !== null ? `${g.score}%` : g.status;
      console.log(`  ${g.score !== null ? "%" : ICON[g.status]} ${g.title}: ${head}`);
      for (const c of g.checks) console.log(`      ${ICON[c.status]} ${c.title}`);
    }
  }
  if (r.failed.length) console.log(`\nFailed: ${r.failed.join("; ")}`);
});
