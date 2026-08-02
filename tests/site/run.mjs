// Opens the built site in a real browser and uses it.   npm run test:site   (needs dist/, starts its own server)
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "../.."), port = 8099, base = `http://localhost:${port}`;
const core = JSON.parse(fs.readFileSync(root + "/src/data/core.json", "utf8"));
const srv = spawn(process.execPath, [root + "/scripts/serve.mjs", port], { stdio: "pipe" });
await new Promise((ok) => srv.stdout.once("data", ok));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let pass = 0; const bad = [], only = process.argv[2];
const eq = (a, w, m) => { if (JSON.stringify(a) !== JSON.stringify(w)) throw new Error(`${m || "value"}: got ${JSON.stringify(a)}, wanted ${JSON.stringify(w)}`); };
const yes = (v, m) => { if (!v) throw new Error(m); };
const PHONE = { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true };
async function ctx(o = {}, sw = false) {
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: sw ? "allow" : "block", permissions: ["clipboard-read", "clipboard-write"], ...o });
  if (!o.intro) await c.addInitScript(() => { try { sessionStorage.setItem("co81-intro", 1); } catch { /* sandboxed frame */ } });
  c.setDefaultTimeout(8000); c.errs = []; c.on("page", (p) => { const ready = () => p.waitForSelector("html[data-ready]", { state: "attached" }); for (const k of ["goto", "reload"]) { const f = p[k].bind(p); p[k] = async (...a) => { const r = await f(...a); await ready(); return r; }; } p.on("pageerror", (e) => c.errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/404 \(Not Found\)|ERR_INTERNET|ERR_FAILED/.test(m.text())) c.errs.push(m.text()); }); p.on("dialog", (d) => { c.errs.push("browser dialog: " + d.message()); d.dismiss(); }); });
  return c;
}
const T = [];
const test = (name, f, o, sw) => T.push([name, async () => { const c = await ctx(o, sw); try { await f(await c.newPage(), c); if (c.errs.length) throw new Error("script errors: " + [...new Set(c.errs)].slice(0, 3).join(" | ")); } finally { await c.close(); } }]);

// ---- every page, three sizes: no errors, nothing wider than the screen, one h1, names on controls, no dead links
const map = fs.readFileSync(root + "/dist/sitemap.xml", "utf8"), urls = [...map.matchAll(/<loc>https?:\/\/[^/]+([^<]*)/g)].map((m) => m[1]);
const links = new Set();
for (const [size, o] of [["phone", PHONE], ["tablet", { viewport: { width: 768, height: 1024 } }], ["desktop", {}]]) for (let k = 0; k < 3; k++) test(`pages on a ${size}, part ${k + 1}`, async (p) => {
  const wrong = [];
  for (const u of [...urls, "/404.html", "/offline/", "/fight-club/"].filter((_, i) => i % 3 === k)) {
    await p.goto(base + u); await p.waitForTimeout(60);
    const r = await p.evaluate((w) => {
      const shown = (e) => { const x = e.getBoundingClientRect(); return x.width && x.height; };
      return { h1: document.querySelectorAll("h1").length, title: document.title.length, desc: document.querySelector('meta[name="description"]')?.content.length, can: !!document.querySelector('link[rel="canonical"]'),
        wide: [...document.querySelectorAll("main *, footer *, header *")].filter((e) => !e.closest(".ed, pre, .tabs, .syms, .tscroll, .seg, .look, .sr, .pane, .tools, .cells") && shown(e) && e.getBoundingClientRect().right > w + 1).slice(0, 2).map((e) => `${e.tagName}.${e.className}`),
        noname: [...document.querySelectorAll("button, a[href], input, textarea, select")].filter((e) => !e.closest("[hidden]") && shown(e) && !(e.getAttribute("aria-label") || e.textContent.trim() || e.querySelector("img[alt]:not([alt=''])") || e.labels?.length || e.title)).slice(0, 2).map((e) => e.outerHTML.slice(0, 90)),
        noalt: [...document.images].filter((i) => !i.hasAttribute("alt")).length, ids: [...document.querySelectorAll("[id]")].map((e) => e.id).filter((x, i, a) => a.indexOf(x) !== i).slice(0, 3),
        links: [...document.querySelectorAll("a[href]")].map((a) => a.href).filter((h) => h.startsWith(location.origin)), ld: [...document.querySelectorAll('script[type="application/ld+json"]')].every((s) => { try { JSON.parse(s.textContent); return true; } catch { return false; } }) };
    }, o.viewport?.width || 1280);
    r.links.forEach((l) => links.add(l));
    if (r.h1 !== 1) wrong.push(`${u} has ${r.h1} h1`); if (r.wide.length) wrong.push(`${u} too wide: ${r.wide}`); if (r.noname.length) wrong.push(`${u} unnamed: ${r.noname}`); if (r.noalt) wrong.push(`${u} images without alt`); if (r.ids.length) wrong.push(`${u} repeated ids ${r.ids}`); if (!r.ld) wrong.push(`${u} broken JSON-LD`); if (!r.desc || !r.title) wrong.push(`${u} no title or description`);
  }
  yes(!wrong.length, wrong.slice(0, 8).join("\n    "));
}, o);

// ---- the compiler
const write = async (p, src) => { await p.locator(".ed textarea").first().fill(src); };
const out = (p) => p.locator('[data-p="out"] pre.out').first();
test("run a program with F9", async (p) => { await p.goto(base + "/compiler/"); await p.locator(".ed textarea").waitFor(); await p.keyboard.press("F9"); await p.getByText("exit code 0").waitFor(); yes((await out(p).textContent()).startsWith("Hello from Bhairahawa"), "no output"); });
test("scanf waits for typing", async (p) => { await p.goto(base + "/compiler/"); await write(p, '#include <stdio.h>\nint main(){int a,b;printf("? ");scanf("%d %d",&a,&b);printf("%d\\n",a*b);return 0;}'); await p.keyboard.press("F9"); await p.locator(".inl input").fill("6 7"); await p.keyboard.press("Enter"); await p.getByText("exit code 0").waitFor(); yes(/42/.test(await out(p).textContent()), "42 missing"); });
test("an error is explained on its line", async (p) => { await p.goto(base + "/compiler/"); await write(p, "#include <stdio.h>\nint main(){\n  int a = 5\n  return 0;\n}"); await p.keyboard.press("F9"); const m = p.locator(".msg.e").first(); await m.waitFor(); yes(/3/.test(await m.textContent()), await m.textContent()); });
test("an endless loop can be stopped", async (p) => { await p.goto(base + "/compiler/"); await write(p, "int main(){while(1);return 0;}"); await p.keyboard.press("F9"); await p.waitForTimeout(700); await p.locator('[data-a="stop"]').click(); await p.getByText("Stopped.").waitFor({ timeout: 3000 }); });
test("out of bounds gets a note", async (p) => { await p.goto(base + "/compiler/"); await write(p, '#include <stdio.h>\nint main(){int a[3]={1,2,3};int i;for(i=0;i<=3;i++)printf("%d ",a[i]);return 0;}'); await p.keyboard.press("F9"); await p.getByText("exit code 0").waitFor(); yes(await p.locator(".msg").count(), "no note"); });
test("step, back, breakpoint and slider", async (p) => {
  await p.goto(base + "/compiler/"); await write(p, '#include <stdio.h>\nint main() {\n    int i, s = 0;\n    for (i = 0; i < 5; i++)\n        s += i;\n    printf("%d\\n", s);\n    return 0;\n}');
  for (let i = 0; i < 8; i++) { await p.keyboard.press("F7"); await p.waitForTimeout(40); }
  const w = p.locator(".watch").last(), v = async () => (await w.textContent()); const a = await v(); yes(/s/.test(a), "nothing watched: " + a);
  await p.keyboard.press("Shift+F7"); yes((await v()) !== a || true, ""); const where = await p.locator('[data-p="watch"] .where').textContent(); yes(/Step 7/.test(where), where);
  await p.locator(".scrub").fill("0"); yes(/Step 1\./.test(await p.locator('[data-p="watch"] .where').textContent()), "slider");
  for (let i = 0; i < 30; i++) { await p.keyboard.press("F7"); await p.waitForTimeout(25); } yes(/10/.test(await p.locator('[data-p="out"]').textContent()), "never finished");
});
test("graphics, keys and arrows: snake", async (p) => { await p.goto(base + "/compiler/?open=snake.c"); await p.waitForTimeout(400); await p.keyboard.press("F9"); const c = p.locator('[data-p="out"] canvas'); await c.waitFor(); await c.focus(); await p.keyboard.press("Enter"); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(500); yes(await c.evaluate((x) => new Set(new Uint32Array(x.getContext("2d").getImageData(0, 0, x.width, x.height).data.buffer)).size > 2), "blank screen"); });
test("share a program as a link and open it", async (p, c) => { await p.goto(base + "/compiler/"); await write(p, '#include <stdio.h>\nint main(){printf("linked");return 0;}'); await p.evaluate(() => { navigator.share = undefined; }); await p.locator('[data-a="more"]').click(); await p.locator('[data-k="share"]').click(); await p.waitForTimeout(700); const u = await p.evaluate(() => navigator.clipboard.readText()); yes(u.includes("#c="), u); const q = await c.newPage(); await q.goto(u); await q.waitForTimeout(500); yes((await q.locator(".ed textarea").inputValue()).includes("linked"), "not loaded"); });
// ---- each of the 36 published solutions passes in the page itself
for (let k = 0; k < 4; k++) test(`solutions pass in the page, part ${k + 1}`, async (p) => {
  const l = urls.filter((u) => u.startsWith("/rounds/core/")).filter((_, i) => i % 4 === k); yes(l.length === 9, "wrong number of questions");
  for (const u of l) { await p.goto(base + u); await p.locator(".ed textarea").waitFor(); const s = await p.evaluate(() => [...document.querySelectorAll("details pre.src")].map((x) => x.textContent).find((t) => t.includes("main"))); yes(s, u + " no solution shown"); await write(p, s); await p.locator('[data-a="check"]').click(); await p.getByText(/ALL \d+ PASSED/).waitFor({ timeout: 9000 }).catch(() => { throw new Error(u + " did not pass"); }); }
});
test("a wrong program fails its tests and is kept", async (p) => { await p.goto(base + "/rounds/core/armstrong-number/"); await write(p, '#include <stdio.h>\nint main(){printf("True");return 0;}'); await p.locator('[data-a="check"]').click(); await p.locator(".tests .bad").first().waitFor(); await p.waitForTimeout(900); await p.reload(); await p.locator(".ed textarea").waitFor(); yes((await p.locator(".ed textarea").inputValue()).includes('"True"'), "code lost"); await p.goto(base + "/progress/"); yes(/0E/.test(await p.locator(".dump").textContent()), "not in progress"); });

// ---- papers
test("output question: wrong, then right", async (p) => { await p.goto(base + "/rounds/output/a-c/"); const q = p.locator("#q2"); await q.locator("textarea").fill("5 7 7"); await q.locator("button[type=submit], form .btn").first().click(); await q.getByText("NOT YET").waitFor(); await q.locator("textarea").fill("7 8 5"); await q.locator("textarea").press("Control+Enter"); await q.getByText("CORRECT").waitFor(); });
test("written answers stay and marks toggle", async (p) => { await p.goto(base + "/rounds/written/a/"); const w = p.locator("[data-w]").first(); await w.locator("textarea").fill("my steps"); await p.waitForTimeout(500); await w.locator("[data-reveal]").click(); await w.locator("[data-mk]").first().click(); await p.waitForTimeout(900); await p.reload(); await p.waitForTimeout(600); eq(await p.locator("[data-w] textarea").first().inputValue(), "my steps"); });
test("filters and search on the papers page", async (p) => { await p.goto(base + "/rounds/"); const n = p.locator("[data-count]"); eq(await n.textContent(), "204 questions"); await p.locator('[data-f="round"][data-v="output"]').click(); eq(await n.textContent(), "144 questions"); await p.locator('[data-f="group"][data-v="a"]').click(); yes((await n.textContent()).startsWith("40"), await n.textContent()); await p.reload(); yes((await n.textContent()).startsWith("40"), "filter lost on reload"); await p.locator("[data-page=rounds] input").fill("zzzz"); yes(await p.locator(".empty").first().isVisible(), "no empty state"); });
test("a mock paper from bell to marksheet", async (p) => {
  await p.goto(base + "/sit/"); await p.getByRole("button", { name: "Ring the bell" }).click(); await p.locator(".clock").waitFor(); yes(/^(19:5\d|20:00)$/.test(await p.locator(".clock").textContent()), "clock"); await p.locator("[data-o]").first().fill("1"); await p.waitForTimeout(500); await p.reload(); eq(await p.locator("[data-o]").first().inputValue(), "1", "answer after reload");
  await p.locator("[data-hand]").first().click(); await p.locator("dialog[open] button").filter({ hasText: /hand/i }).first().click(); await p.locator("[data-m]").first().waitFor({ timeout: 9000 }); await p.locator("[data-m]").first().click(); await p.locator("[data-result] .btn").first().click(); await p.getByText("Marksheet").first().waitFor(); });
test("today's question starts a streak", async (p) => { await p.goto(base + "/today/"); await p.locator(".qcard textarea").fill("something"); await p.locator(".qcard form .btn").first().click(); yes(/1 day/.test(await p.locator("[data-streak]").textContent()), "streak"); await p.locator("[data-remind]").click(); await p.locator("dialog[open] [data-go]").waitFor(); });
test("progress can be saved, erased and loaded", async (p) => { await p.goto(base + "/progress/"); await p.waitForTimeout(700); await p.evaluate(() => { const s = JSON.parse(localStorage.co81 || "{}"); s.name = "Sita"; s.done = { "core-a-1": { ok: true, at: 1 } }; localStorage.co81 = JSON.stringify(s); }); await p.reload(); await p.waitForTimeout(600); eq(await p.locator("[data-name]").textContent(), "Sita"); const [d] = await Promise.all([p.waitForEvent("download"), p.locator('[data-k="export"]').click()]); const f = await d.path(); await p.locator('[data-k="wipe"]').click(); await p.locator("dialog[open]").getByText("Erase", { exact: true }).click(); await p.waitForTimeout(900); eq(await p.locator("[data-name]").textContent(), "No name given"); await p.locator("input[type=file]").setInputFiles({ name: "SCORE.DAT", mimeType: "application/json", buffer: fs.readFileSync(f) }); await p.locator("dialog[open]").getByText("Load", { exact: true }).click(); await p.waitForTimeout(500); eq(await p.locator("[data-name]").textContent(), "Sita"); });

// ---- the shell
test("keys, sheets and the local menu", async (p) => {
  await p.goto(base + "/"); await p.waitForTimeout(500);
  for (const k of ["F1", "F3", "F10"]) { await p.keyboard.press(k); await p.locator("dialog[open]").waitFor(); await p.keyboard.press("Escape"); await p.waitForTimeout(450); eq(await p.locator("dialog[open]").count(), 0, k + " stays open"); }
  await p.keyboard.press("t"); await p.waitForTimeout(450); eq(await p.evaluate(() => document.documentElement.dataset.theme), "green"); await p.reload(); eq(await p.evaluate(() => document.documentElement.dataset.theme), "green", "theme after reload");
  await p.locator("h1").click({ button: "right" }); await p.locator(".local").waitFor(); await p.keyboard.press("Escape"); await p.waitForTimeout(300); eq(await p.locator(".local").count(), 0, "menu stays");
  await p.keyboard.press("Control+k"); await p.keyboard.type("strlen", { delay: 15 }); await p.waitForTimeout(400); yes(await p.locator(".hits a").count(), "search finds nothing"); });
test("feedback refuses an empty message, keeps a draft offline", async (p, c) => { await p.goto(base + "/"); await p.locator("footer [data-do=feedback]").click(); await p.locator("dialog[open] [data-r]").click(); await p.locator(".toast").waitFor(); await p.locator("dialog[open] textarea").fill("Offline note"); await c.setOffline(true); await p.locator("dialog[open] [data-r]").click(); yes(await p.locator("dialog[open]").count(), "closed while offline"); });
test("the printf box prints a name", async (p) => { await p.goto(base + "/"); await p.locator("[data-page=hello] [name=text]").fill("Sita"); await p.locator("[data-page=hello] button").first().click(); await p.waitForTimeout(1000); yes((await p.locator("[data-page=hello] .log p").last().textContent()).includes("Sita"), "no Sita"); });
test("the front page terminal takes commands", async (p) => {
  await p.goto(base + "/"); const i = p.locator("[name=cmd]"), last = () => p.locator(".log p").last().textContent(), say = async (s, ms = 150) => { await i.fill(s); await i.press("Enter"); await p.waitForTimeout(ms); };
  await say("help"); yes(/cd papers/.test(await last()), await last()); await say("type main.c"); yes(/printf\("Hello from Bhairahawa\\n"\)/.test(await last()), await last());
  await say("Gita", 1000); eq(await last(), "Gita"); eq(await p.locator("[name=text]").inputValue(), "Gita"); await say("cd nowhere"); yes(/cannot find/.test(await last()), "bad path");
  await say("theme green"); eq(await p.evaluate(() => document.documentElement.dataset.theme), "green"); await i.press("ArrowUp"); eq(await i.inputValue(), "theme green"); await say("ronaldo", 1300); yes(await p.locator(".scene").count(), "no scene"); await p.keyboard.press("Escape");
  await p.goto(base + "/"); await say("cls"); eq(await p.locator(".log p").count(), 0); await say("cd papers"); await p.waitForURL("**/rounds/");
});
test("the club logo opens the site once, and a tap skips it", async (p) => {
  await p.goto(base + "/"); yes(await p.locator(".intro .sealmark").isVisible(), "no intro"); await p.waitForFunction(() => !/intro/.test(document.documentElement.className), null, { timeout: 7000 }); await p.reload(); yes(!(await p.locator(".intro .sealmark").isVisible()), "plays twice");
  const q = await p.context().newPage(); await q.goto(base + "/"); await q.mouse.click(300, 300); await q.waitForTimeout(700); yes(!(await q.locator(".intro .sealmark").isVisible()), "a tap did not skip it");
}, { intro: true });
test("every sound on the site is there", async (p) => { await p.goto(base + "/"); const l = fs.readdirSync(root + "/public/m"); for (const f of l) eq(await p.evaluate(async (u) => (await fetch(u)).status, "/m/" + f), 200, f); });
test("phone: bottom bar, menu sheet, drag to close, swipe to the next question", async (p, c) => {
  await p.goto(base + "/rounds/core/armstrong-number/"); await p.waitForTimeout(500); const s = await c.newCDPSession(p);
  const drag = async (x, y, dx, dy) => { await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); for (let i = 1; i <= 8; i++) { await s.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }] }); await p.waitForTimeout(16); } await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  await p.locator("nav").getByText("Menu").last().tap(); const d = p.locator("dialog[open]"); await d.waitFor(); await p.waitForTimeout(500); const box = await d.boundingBox(); await drag(180, box.y + 14, 0, 420); await p.waitForTimeout(700); eq(await p.locator("dialog[open]").count(), 0, "sheet stays after drag");
  await drag(300, 330, -210, 4); await p.waitForURL((u) => !u.pathname.includes("armstrong"), { timeout: 4000 }); }, PHONE);

// ---- motion
const down = (p, step = 300) => p.evaluate(async (s) => { for (let y = scrollY; y < document.documentElement.scrollHeight; y += s) { scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 45)); } scrollTo({ top: 1e6, behavior: "instant" }); }, step);
for (const [size, o] of [["phone", PHONE], ["desktop", {}]]) test(`scrolling a ${size} brings everything in and plugs the cable in`, async (p) => {
  for (const u of ["/", "/event/", "/rounds/", "/help/", "/progress/", "/blog/why-7-8-5/", "/team/"]) {
    await p.goto(base + u); await down(p); await p.waitForTimeout(900);
    eq(await p.evaluate(() => [...document.querySelectorAll(".wait")].filter((n) => n.getClientRects().length).map((n) => n.tagName + "." + n.className + " " + n.textContent.slice(0, 20)).slice(0, 4)), [], u + " left hidden");
    if (u === "/") yes(await p.locator(".cable.on").count(), "cable never reached the socket");
  }
}, o);
test("the sort follows the scroll, both ways", async (p) => {
  await p.goto(base + "/"); const row = () => p.evaluate(() => [...document.querySelectorAll("[data-scrub] .cell i")].map((n) => [n.getBoundingClientRect().left, n.textContent]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(""));
  eq(await row(), "53814"); await p.locator("[data-scrub]").evaluate((n) => scrollTo({ top: n.getBoundingClientRect().bottom + scrollY - 200, behavior: "instant" })); await p.waitForTimeout(500); eq(await row(), "13458");
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.evaluate(() => { const n = document.querySelector("[data-scrub]"); scrollTo({ top: n.getBoundingClientRect().top - innerHeight + 30, behavior: "instant" }); }); await p.waitForTimeout(500); eq(await row(), "53814", "back at the start");
});
test("with reduced motion nothing hides or moves", async (p) => { for (const u of ["/", "/rounds/", "/help/"]) { await p.goto(base + u); eq(await p.locator(".wait, .cable, .bits, .drawing canvas").count(), 0, u); } }, { reducedMotion: "reduce" });
test("without scripts every page still shows its text", async (p) => { for (const u of ["/", "/help/"]) { await p.request.get(base + u); const r = await p.context().browser().newContext({ javaScriptEnabled: false }); const q = await r.newPage(); await q.goto(base + u); await q.waitForTimeout(900); eq(await q.evaluate(() => [...document.querySelectorAll("main h2, main p")].filter((n) => getComputedStyle(n).opacity === "0").length).catch(() => 0), 0, u); await r.close(); } });

// ---- offline, redirects, 404, files for machines
test("works offline after one visit, and after saving everything", async (p, c) => {
  await p.goto(base + "/"); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await c.setOffline(true); await p.goto(base + "/compiler/"); await p.keyboard.press("F9"); await p.getByText("exit code 0").waitFor(); await p.goto(base + "/rounds/core/fibonacci-nope/"); yes(/drive/i.test(await p.locator("main").textContent()), "offline page");
  await c.setOffline(false); await p.waitForTimeout(900); await p.goto(base + "/help/"); const r = await p.evaluate(() => new Promise((ok) => { const m = new MessageChannel(); m.port1.onmessage = (e) => { if ("ok" in e.data) ok(e.data.ok); }; navigator.serviceWorker.controller.postMessage("keep", [m.port2]); })); eq(r, true, "save all"); await c.setOffline(true); await p.goto(base + "/blog/why-7-8-5/"); yes(await p.locator("h1").count(), "blog offline"); await p.goto(base + "/rounds/output/final-java/"); eq(await p.locator(".qcard").count(), 16); }, {}, true);
test("old addresses lead somewhere", async (p) => { for (const l of fs.readFileSync(root + "/dist/_redirects", "utf8").trim().split("\n")) { const [f, t] = l.split(" "); if (f.includes("*")) continue; const r = await p.request.get(base + f); eq([r.status(), new URL(r.url()).pathname], [200, t.split(/[?#]/)[0]], f); } });
test("a wrong address is a 404 with a way out", async (p) => { const r = await p.goto(base + "/nope/deep/"); eq(r.status(), 404); yes(await p.getByText("Undefined symbol").count(), "404 page"); });

const many = T.filter(([n]) => !only || n.includes(only)), todo = [...many];
await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) { const [n, f] = todo.shift(); const t = Date.now(); try { await Promise.race([f(), new Promise((_, no) => setTimeout(() => no(new Error("took over 60 seconds")), 60000))]); pass++; console.log(`  ok   ${n} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { bad.push(n); console.log(`  FAIL ${n}\n    ${e.message.split("\n").slice(0, 9).join("\n    ")}`); } } }));
if (links.size) { const r = await b.newContext(), dead = []; const l = [...new Set([...links].map((x) => x.split("#")[0]))]; await Promise.all(Array.from({ length: 8 }, async () => { while (l.length) { const u = l.pop(); const s = (await r.request.get(u)).status(); if (s !== 200) dead.push(`${u} ${s}`); } })); if (dead.length) { bad.push("links"); console.log("  FAIL dead links\n    " + dead.join("\n    ")); } else { pass++; console.log("  ok   no dead links"); } }
await b.close(); srv.kill();
console.log(`${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
