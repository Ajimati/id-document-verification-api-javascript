// Full document check: read + authenticity in parallel, then one decision.
// Usage: node examples/verify.js [front.jpg] [back.jpg]
import { client, imageArg, run } from "../src/env.js";
import { decide, parseLiveness, parseRead } from "../src/veristack.js";

run(async () => {
  const vs = client();
  const front = imageArg(process.argv[2], "doc-passport-card-front.jpg");
  const back = process.argv[2] ? imageArg(process.argv[3]) : imageArg(undefined, "doc-passport-card-back.jpg");

  const t = Date.now();
  const [rawRead, rawLive] = await Promise.all([vs.readDocument(front, back), vs.documentLiveness(front, back)]);
  const read = parseRead(rawRead);
  const live = parseLiveness(rawLive);
  const { decision, reasons } = decide(read, live);

  const f = read.fields;
  console.log(`\nDocument   ${read.documentName ?? "not recognised"}`);
  console.log(`Holder     ${f.surnameAndGivenNames ?? ([f.givenNames, f.surname].filter(Boolean).join(" ") || "-")}`);
  console.log(`Number     ${f.documentNumber ?? "-"}`);
  console.log(`Expires    ${f.dateOfExpiry ?? "-"}`);
  console.log(`Genuine    ${live.supported ? (live.authentic ? "yes" : "no") : "not checkable"}`);
  console.log(`Checks     ${read.checks.map((c) => `${c.key}:${c.status}`).join("  ") || "-"}`);
  console.log(`\nDecision: ${decision}${reasons.length ? ` (${reasons.join("; ")})` : ""}`);
  console.log(`(2 API calls in parallel, ${Date.now() - t} ms)`);
});
