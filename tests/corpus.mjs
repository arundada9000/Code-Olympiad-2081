// Golden answers from gcc for every C file in the archive and in tests/c.
//   node tests/corpus.mjs            ask gcc about new or changed files, then compare
// The answers are cached in tests/golden.json, so later runs (and CI) need no gcc.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { judge, normal } from "../src/engine/index.js";

const root = path.resolve(import.meta.dirname, "..");
const A = path.join(root, "Complete questions and answers");
const GOLD = path.join(import.meta.dirname, "golden.json");
const dirs = [path.join(A, "Core Programming all codes in c"), path.join(A, "Output predicion all language codes/Codes/c"), path.join(import.meta.dirname, "c")];
const inputs = { "roman-to-integer.c": "MCMXCIV\n", "balanced-paranthesis.c": "(()())\n", "non-repeating.c": "swiss\n", "missing-number.c": "5\n1 4 2 5\n", "traverse-matrix-spiral.c": "3 3\n1 2 3 4 5 6 7 8 9\n" };

export const clean = (s) => normal(String(s).replace(/\f/g, ""));
export function corpus() {
  return dirs.filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith(".c")).map((f) => {
    const src = fs.readFileSync(path.join(d, f), "utf8").replace(/\r\n/g, "\n");
    const input = inputs[f] ?? "153 2 3\n";
    return { file: path.join(d, f), name: path.relative(root, path.join(d, f)).replaceAll("\\", "/"), src, input, hash: crypto.createHash("sha1").update(src + "\0" + input).digest("hex").slice(0, 12) };
  }));
}
export const golden = () => (fs.existsSync(GOLD) ? JSON.parse(fs.readFileSync(GOLD, "utf8")) : {});

async function main() {
  const gold = golden(), list = corpus(), next = {};
  for (const c of list) if (gold[c.name]?.hash === c.hash) next[c.name] = gold[c.name];
  const todo = list.filter((c) => !next[c.name]);
  const t0 = Date.now();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "co81-"));
  const call = (cmd, args, input, timeout) => new Promise((res) => { const p = execFile(cmd, args, { timeout }, (e, out, err) => res({ out, err, killed: e?.killed, code: e?.code })); p.stdin.on("error", () => {}); p.stdin.end(input || ""); });
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let c; Date.now() - t0 < 50000 && (c = todo.shift()); ) {
      const exe = path.join(tmp, c.hash + ".exe");
      const g = await call("gcc", ["-w", "-std=gnu11", "-fpermissive", "-x", "c", c.file, "-o", exe, "-lm"], "", 30000);
      if (!fs.existsSync(exe)) { console.log("gcc:", c.name, g.err?.split("\n")[0]); continue; }
      const r = await call(exe, [], c.input, 20000);
      if (r.killed) { console.log("timed out, will retry next run:", c.name); continue; }
      next[c.name] = { hash: c.hash, out: clean(r.out) };
    }
  }));
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(GOLD, JSON.stringify(Object.fromEntries(Object.entries(next).sort()), null, 1) + "\n");
  if (todo.length) console.log(`${todo.length} files left for the next run`);
  let ok = 0, bad = 0;
  for (const c of list) {
    if (!next[c.name]) continue;
    const r = await judge(c.src, c.input);
    if (clean(r.out) === next[c.name].out) ok++;
    else { bad++; console.log(`--- ${c.name}\nwant ${JSON.stringify(next[c.name].out).slice(0, 400)}\n got ${JSON.stringify(clean(r.out)).slice(0, 400)}`, r.errors || r.fault || ""); }
  }
  console.log(`${ok} match gcc, ${bad} differ, ${list.length} files`);
  process.exitCode = bad ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) await main();
