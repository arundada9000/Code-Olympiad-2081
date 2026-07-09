// Runs every reference solution to fill in expected outputs, and checks them against the sheet.
import fs from "node:fs";
import path from "node:path";
import { extra, program } from "../src/data/core-extra.mjs";
import { judge, normal } from "../src/engine/index.js";
const dir = path.resolve(import.meta.dirname, "../src/data");
const core = JSON.parse(fs.readFileSync(dir + "/core.json", "utf8"));
const out = {};
let bad = 0;
for (const q of core) {
  const x = extra[q.group][q.no - 1], id = `${q.group}-${q.no}`;
  const src = program(x, x.sol);
  out[id] = [];
  for (const t of x.tests) {
    const [input, want] = Array.isArray(t) ? t : [t, null];
    const r = await judge(src, input + "\n");
    const got = normal(r.out);
    if (!r.ok || (want != null && got !== want)) { bad++; console.log("✗", id, q.title, JSON.stringify(input), "got", JSON.stringify(got), "want", want, r.errors || r.fault || ""); }
    if (r.notes?.length) console.log("note", id, r.notes[0].message);
    out[id].push({ in: input, out: want ?? got, sheet: want != null || undefined });
  }
}
fs.writeFileSync(dir + "/core-tests.json", JSON.stringify(out, null, 1) + "\n");
console.log(Object.values(out).flat().length, "tests written,", bad, "problems");
process.exitCode = bad ? 1 : 0;
