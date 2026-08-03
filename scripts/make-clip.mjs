// The moving picture in the README: the front page, scrolled.   node scripts/make-clip.mjs   (site must be running on 8081)
import { chromium } from "playwright-core";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" }), p = await c.newPage();
await c.addInitScript(() => (sessionStorage.setItem("co81-intro", 1), localStorage.setItem("co81", JSON.stringify({ seen: { nudge: 1 }, sound: false }))));
await p.goto("http://localhost:8081/"); await p.waitForSelector("html[data-ready]", { state: "attached" }); await p.waitForTimeout(3000);
const shots = [];
for (let y = 0; y <= 2300; y += 38) { await p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await p.waitForTimeout(15); shots.push(await sharp(await p.screenshot()).resize(800).png().toBuffer()); }
await b.close();
const out = fileURLToPath(new URL("../docs/screenshots/scroll.webp", import.meta.url));
const r = await sharp(shots, { join: { animated: true } }).webp({ quality: 62, effort: 4, delay: shots.map((_, i) => (i === shots.length - 1 ? 1600 : 100)), loop: 0 }).toFile(out);
console.log(shots.length, "frames", Math.round(r.size / 1024), "KB");
