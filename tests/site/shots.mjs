// Takes screenshots of pages and reports script errors.  node tests/site/shots.mjs wide|phone [theme] /path ...
import { chromium } from "playwright-core";
import path from "node:path";
const [size, ...rest] = process.argv.slice(2), theme = ["green", "paper", "turbo"].includes(rest[0]) ? rest.shift() : "turbo";
const phone = size === "phone", out = path.resolve(import.meta.dirname, "out");
const b = await chromium.launch();
const c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1360, height: 850 }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone, serviceWorkers: "block" });
await c.addInitScript((t) => { sessionStorage.setItem("co81-intro", 1); localStorage.setItem("co81-theme", t); const s = JSON.parse(localStorage.getItem("co81") || "{}"); s.seen = { ...s.seen, nudge: 1 }; localStorage.setItem("co81", JSON.stringify(s)); }, theme);
await Promise.all(rest.map(async (u) => {
  const full = u.endsWith("!"); u = u.replace(/!$/, "");
  const p = await c.newPage(); p.on("pageerror", (e) => console.log(u, "ERROR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log(u, "console", m.text()); });
  await p.goto("http://localhost:8081" + u); await p.waitForTimeout(1800);
  const over = await p.evaluate((w) => [...document.querySelectorAll("main *, footer *, header *")].filter((e) => { if (e.closest(".ed, pre, .tabs, .syms, .tscroll, .seg, .scene, .look, .sr, .pane, .tools")) return false; const r = e.getBoundingClientRect(); return r.width && r.right > w + 1; }).slice(0, 3).map((e) => e.tagName + "." + e.className + " " + Math.round(e.getBoundingClientRect().right)), phone ? 390 : 1360); if (over.length) console.log(u, "too wide:", over.join(" | "));
  await p.evaluate(() => dispatchEvent(new Event("co81-show"))); await p.waitForTimeout(100);
  await p.screenshot({ path: `${out}/${size}-${theme}-${u.replace(/\W+/g, "_") || "home"}.png`, fullPage: full });
}));
await b.close();
