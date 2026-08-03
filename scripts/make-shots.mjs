// Screenshots for the README and the install prompt.   node scripts/make-shots.mjs   (site must be running on 8081)
import { chromium } from "playwright-core";
import sharp from "sharp";
const base = "http://localhost:8081", root = new URL("..", import.meta.url), b = await chromium.launch();
const go = async (name, url, o, act) => {
  const c = await b.newContext({ serviceWorkers: "block", reducedMotion: "no-preference", ...o.ctx }), p = await c.newPage();
  await c.addInitScript((t) => { if (self !== top) return; sessionStorage.setItem("co81-intro", 1); localStorage.setItem("co81-theme", t); localStorage.setItem("co81", JSON.stringify({ theme: t, seen: { nudge: 1 }, sound: false })); }, o.theme || "turbo");
  await p.goto(base + url); await p.waitForSelector("html[data-ready]", { state: "attached" }); await p.evaluate(() => document.fonts.ready); await act?.(p); await p.waitForTimeout(o.wait || 600);
  const im = sharp(await p.screenshot());
  for (const d of o.to) await im.clone().webp({ quality: 88, effort: 6 }).toFile(new URL(`${d}/${name}.webp`, root).pathname.replace(/^\/(\w:)/, "$1").replaceAll("%20", " "));
  await c.close();
};
const wide = { ctx: { viewport: { width: 1280, height: 800 } }, to: ["docs/screenshots"] }, phone = { ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, to: ["docs/screenshots"] };
const both = (o) => ({ ...o, to: ["docs/screenshots", "public/s"] });
const src = '#include <stdio.h>\n\nint main() {\n    int a[6] = {19, 4, 12, 7, 3, 9};\n    int i, j, t;\n    for (i = 0; i < 5; i++)\n        for (j = 0; j < 5 - i; j++)\n            if (a[j] > a[j + 1]) {\n                t = a[j];\n                a[j] = a[j + 1];\n                a[j + 1] = t;\n            }\n    for (i = 0; i < 6; i++) printf("%d ", a[i]);\n    return 0;\n}\n';
const step = (n) => async (p) => { await p.locator(".ed textarea").first().fill(src); for (let i = 0; i < n; i++) { await p.keyboard.press("F7"); await p.waitForTimeout(25); } await p.evaluate(() => scrollTo(0, 130)); };
await Promise.all([
  go("home-wide", "/", both({ ...wide, wait: 5200 })),
  go("debug-wide", "/compiler/", both(wide), step(34)),
  go("question-wide", "/rounds/core/armstrong-number/", wide, async (p) => { await p.locator(".ed textarea").fill(await p.evaluate(() => [...document.querySelectorAll("details pre.src")].map((x) => x.textContent).find((t) => t.includes("main")))); await p.locator('[data-a="check"]').click(); await p.getByText(/ALL \d+ PASSED/).waitFor(); }),
  go("papers-green", "/rounds/", { ...wide, theme: "green" }),
  go("written-paper", "/rounds/written/a/", { ...wide, theme: "paper" }),
  go("developer-wide", "/developer/", { ...wide, wait: 4500 }),
  go("home-phone", "/", both({ ...phone, wait: 5200 })),
  go("question-phone", "/rounds/output/a-c/", both(phone), async (p) => { const q = p.locator("#q2"); await q.locator("textarea").fill("7 8 5"); await q.locator("form .btn").first().click(); await q.scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, document.querySelector("#q2").offsetTop + document.querySelector("#q2").offsetParent.offsetTop - 70)); }),
  go("menu-phone", "/", phone, async (p) => { await p.keyboard.press("F10"); await p.waitForTimeout(500); }),
  go("debug-phone", "/compiler/", phone, async (p) => { await step(20)(p); await p.evaluate(() => scrollTo(0, 470)); }),
]);
await b.close(); console.log("done");
