// Runs the drawing programs in src/drawings and saves each as a PNG (used as the poster before the page starts drawing).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { compile, Machine } from "../src/engine/index.js";
const root = path.resolve(import.meta.dirname, "..");
// how much pretend time to let each program run, in milliseconds
const TIME = { papers: 7800, today: 5000, printer: 9000, keys: 2600, memory: 5200, paint: 7600, crowd: 900, pen: 9000, scan: 3800, lock: 600, lab: 21000, cup: 3500, night: 14500, cable: 900, floppy: 5000, bell: 400, snake: 1500 };
export function draw(src, ms = 60000) {
  const c = compile(src);
  if (!c.ok) throw new Error(c.errors[0].line + ": " + c.errors[0].message);
  const m = new Machine(c.unit, { seed: 7 });
  const it = m.main();
  let t = 0, n = 0;
  for (;;) { m.fuel = 20000; const r = it.next(); if (r.done || r.value?.w === "key" || ++n > 400000) break; if (r.value?.w === "ms") { t += r.value.ms; if (t > ms) break; } }
  const { w, h } = m.screen, rgba = new Uint8ClampedArray(w * h * 4);
  m.screen.paint(rgba);
  return { w, h, rgba, lines: c.lines };
}
if (process.argv[1]?.endsWith("draw.mjs")) {
  const out = root + "/public/d"; fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(root + "/src/drawings")) {
    const name = f.replace(".c", ""), d = draw(fs.readFileSync(`${root}/src/drawings/${f}`, "utf8"), TIME[name]);
    await sharp(Buffer.from(d.rgba.buffer), { raw: { width: d.w, height: d.h, channels: 4 } }).png({ palette: true, colours: 16, dither: 0 }).toFile(`${out}/${name}.png`);
    console.log(name, d.lines, "lines", fs.statSync(`${out}/${name}.png`).size, "bytes");
  }
}
