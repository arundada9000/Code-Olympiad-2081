// Runs all 144 output-prediction programs with gcc, java, python and node, and stores what
// they really print in src/data/answers.json. Unchanged programs are skipped.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
const root = path.resolve(import.meta.dirname, "..");
const file = path.join(root, "src/data/answers.json");
const qs = JSON.parse(fs.readFileSync(path.join(root, "src/data/output.json"), "utf8"));
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
const only = process.argv[2]?.split(",");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "co81v-"));
const call = (cmd, args, cwd) => new Promise((res) => execFile(cmd, args, { cwd, timeout: 25000 }, (e, out, err) => res({ out: (out || "").replace(/\r/g, ""), err: (err || "").replace(/\r/g, ""), killed: e?.killed })));
const t0 = Date.now();
const runners = {
  async c(q, d) { fs.writeFileSync(d + "/a.c", q.code); await call("gcc", ["-w", "a.c", "-o", "a.exe", "-lm"], d); return call(d + "/a.exe", [], d); },
  async java(q, d) {
    let src = q.code;
    if (!/class /.test(src)) src = `public class Main { public static void main(String[] a) { ${src} ${/println/.test(src) ? "" : "System.out.println(total);"} } }`;
    fs.writeFileSync(d + "/Main.java", src);
    return call("java", ["-XX:TieredStopAtLevel=1", "-Xshare:auto", "Main.java"], d);
  },
  async python(q, d) { fs.writeFileSync(d + "/a.py", q.code); return call("python", ["-I", "a.py"], d); },
  async javascript(q, d) { fs.writeFileSync(d + "/a.cjs", q.code); return call(process.execPath, ["a.cjs"], d); },
};
const hash = (q) => crypto.createHash("sha1").update(q.lang + q.code).digest("hex").slice(0, 10);
const todo = qs.filter((q) => (!only || only.includes(q.lang)) && old[q.id]?.hash !== hash(q));
let left = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let q; (q = todo.shift()); ) {
    if (Date.now() - t0 > 50000) { left++; continue; }
    const d = fs.mkdtempSync(path.join(tmp, "q"));
    const r = await runners[q.lang](q, d);
    if (r.killed) { left++; continue; }
    let out = r.out;
    const ex = /^(Exception in thread.*|\w*Error: .*)$/m.exec(r.err);
    if (ex) out += ex[1].replace(/^Exception in thread "main" (?!java)/, 'Exception in thread "main" ') + "\n";
    else if (r.err && !out) { console.log(q.id, "stderr:", r.err.slice(0, 200)); continue; }
    old[q.id] = { hash: hash(q), out: out.replace(/\n$/, "") };
  }
}));
fs.rmSync(tmp, { recursive: true, force: true });
// several copies of this script may run side by side, one per language
const now = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
for (const q of qs) if (old[q.id] && (!only || only.includes(q.lang))) now[q.id] = old[q.id];
fs.writeFileSync(file, JSON.stringify(Object.fromEntries(qs.filter((q) => now[q.id]).map((q) => [q.id, now[q.id]])), null, 1) + "\n");
console.log(`${only || "all"}: ${Object.keys(now).length}/${qs.length} answered, ${left} left for the next run`);
