// Draws the pictures shown when a page is shared.   node scripts/make-images.mjs [name ...]
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { chromium } from "playwright-core";
import { pages } from "../src/site/pages.mjs";
import { core, output, writtenQ, GROUP, LANG } from "../src/site/content.mjs";
import { posts } from "../src/site/blog.mjs";
import { hl } from "../src/site/hl.mjs";
import { esc } from "../src/site/layout.mjs";
const root = path.resolve(import.meta.dirname, ".."), out = root + "/public/og"; fs.mkdirSync(out, { recursive: true });
const b64 = (f, t) => `data:${t};base64,${fs.readFileSync(root + f).toString("base64")}`;
const font = (n, f, w = 400) => `@font-face{font-family:${n};font-weight:${w};src:url(${b64("/node_modules/@fontsource/" + f, "font/woff2")})}`;
const code = (s, l, n = 13) => `<pre>${hl(s.trim().split("\n").slice(0, n).join("\n"), l)}</pre>`;
const pic = (n) => `<img class="d" src="${b64(`/public/d/${n}.png`, "image/png")}">`, photo = (n) => `<img class="ph" src="${b64(`/public/i/${n}`, n.endsWith("jpg") ? "image/jpeg" : "image/webp")}">`;
const C = new Map(), add = (n, title, sub, file, right) => C.set(n, { title, sub, file, right });
const at = (t) => pages.find((p) => p.og === t);
add("home", "Code\nOlympiad\n2081", "204 contest questions and a C compiler", "LAB.C", pic("lab"));
add("rounds", "The papers", "204 questions. Four rounds, three groups", "PRINTF.C", code(output[1].code, "c"));
add("design", "Design round", "Build the page in the picture", "INDEX.HTM", photo("design-a.webp"));
add("warm", "Warm-up", "Start here if C is new", "HELLO.C", code(fs.readFileSync(root + "/src/samples/hello.c", "utf8"), "c"));
add("compiler", "C compiler", "In your browser. Step through it, or draw with graphics.h", "NEPAL.C", pic("nepal"));
add("sit", "Sit the contest", "A mock paper with a clock and a marksheet", "BELL.C", pic("bell"));
add("today", "Today's question", "One program. What does it print?", "TODAY.C", code(output[2].code, "c"));
add("event", "3 Magh 2081", "Results, teams and syllabus", "CUP.C", pic("cup"));
add("team", "The team", "Seventeen students of Bhairahawa Multiple Campus", "FIRST.JPG", photo("first.jpg"));
add("developer", "Arun\nNeupane", "Frontend developer and UI/UX designer", "ARUN.JPG", photo("arun.webp"));
add("help", "Help", "Keys, gestures and how things work", "FLOPPY.C", pic("floppy"));
add("blog", "Blog", "Output traps, contest notes, how the site works", "HIMAL.C", pic("himal"));
for (const q of core) add("core-" + q.slug, q.title, `${GROUP[q.group]}, question ${q.no}. Solve it in the page`, q.file, `<p>${esc(q.text.length > 250 ? q.text.slice(0, q.text.lastIndexOf(" ", 240)) + " ..." : q.text)}</p>`);
for (const g of Object.keys(GROUP)) { for (const l of Object.keys(LANG).filter((x) => output.some((q) => q.lang === x))) { const s = output.filter((q) => q.group === g && q.lang === l); if (s.length) add(`output-${g}-${l}`, `${GROUP[g]}\n${LANG[l]}`, `${s.length} programs. What do they print?`, "QUESTION 1", code(s[0].code, l)); } const w = writtenQ.filter((q) => q.group === g); add(`written-${g}`, `Written\n${GROUP[g]}`, `${w.length} questions with worked answers`, "PAPER", `<p>${w.slice(0, 5).map((q) => `${q.no}. ${esc(q.title)}`).join("<br>")}</p>`); }
for (const p of posts) { const m = /!draw (\w+)/.exec(p.md), c = /```(c|java|python|javascript)\n([\s\S]*?)\n```/.exec(p.md), a = { "first-campus-contest": "bell", "using-this-site": "lab", "wrong-answers-in-our-own-key": "floppy" }[p.slug]; add("blog-" + p.slug, p.title, "Blog, by Arun Neupane", m || a ? ((m?.[1] || a) + ".C").toUpperCase() : "SAMPLE", m || a ? pic(m?.[1] || a) : c ? code(c[2], c[1]) : pic("night")); }
for (const p of pages) if (!C.has(p.og)) throw new Error(`no picture called ${p.og} for ${p.path}`);
const css = `${font("VT", "vt323/files/vt323-latin-400-normal.woff2")}${font("Plex", "ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2")}${font("Mono", "ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2")}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#0b0b5c;color:#fff;font-family:Plex;position:relative;overflow:hidden}
.bar{height:56px;background:#c8c8c8;color:#000;font:34px/56px VT;padding:0 28px;display:flex;gap:16px;align-items:center}.bar img{width:36px}.bar span{margin-left:auto}
main{display:grid;grid-template-columns:minmax(0,1fr) 560px;gap:44px;padding:0 48px;height:524px;align-items:center}
h1{font:400 var(--s)/.84 VT;color:#ff5;text-shadow:6px 6px 0 #04042e;white-space:pre-line}.sub{font-size:30px;line-height:1.35;margin-top:30px;color:#dfe2ff}
.win{background:#1212a0;border:6px double #e6e8ff;position:relative;box-shadow:14px 14px 0 #04042e;padding:30px 0 0;height:440px}.win b{position:absolute;top:-22px;left:50%;transform:translateX(-50%);background:#1212a0;font:400 32px/38px VT;padding:0 16px;white-space:nowrap}
.in{height:100%;overflow:hidden}.d{width:100%;height:100%;object-fit:cover;image-rendering:pixelated;display:block}.ph{width:100%;height:100%;object-fit:cover;object-position:50% 25%;display:block}.win p{font-size:29px;line-height:1.42;padding:14px 28px}
pre{font:22px/1.42 Mono;padding:8px 26px;color:#ffff8a}pre .k{color:#fff}pre .s{color:#7fe0ff}pre .n{color:#8dff9d}pre .p{color:#8dff9d}pre .c{color:#b4b6e6}
.foot{height:50px;background:#c8c8c8;color:#000;font:30px/50px VT;padding:0 28px;display:flex;gap:30px}.foot i{font-style:normal;color:#a00000}.foot span{margin-left:auto}`;
const logo = b64("/public/icon-192.png", "image/png"), want = process.argv.slice(2), todo = [...C].filter(([n]) => !want.length || want.includes(n));
const b = await chromium.launch(); let n = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<style>${css}</style><div class="bar"><img src="${logo}">Code Olympiad 2081<span>BMC IT Club</span></div><main><div><h1></h1><div class="sub"></div></div><div class="win"><b></b><div class="in"></div></div></main><div class="foot"><div><i>F9</i> Run</div><div><i>F7</i> Step</div><div><i>F3</i> Search</div><span>codeolympiad2081.netlify.app</span></div>`);
  while (todo.length) {
    const [name, c] = todo.shift();
    await p.evaluate(async (c) => { const q = (s) => document.querySelector(s), h = q("h1"); h.textContent = c.title; q(".sub").textContent = c.sub; q(".win b").textContent = c.file; q(".in").innerHTML = c.right; let s = 150; const fits = () => h.scrollWidth <= h.clientWidth && h.offsetHeight <= 330; do { h.style.setProperty("--s", s + "px"); s -= 6; } while (!fits() && s > 40); const pre = q(".in pre"); if (pre) { let f = 22; while (pre.scrollWidth > q(".in").clientWidth && f > 13) pre.style.fontSize = --f + "px"; } await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, c);
    await sharp(await p.screenshot()).png({ palette: true, colours: /class="ph"/.test(c.right) ? 160 : 48, dither: /class="ph"/.test(c.right) ? 0.6 : 0, effort: 8 }).toFile(`${out}/${name}.png`); n++;
  }
}));
await b.close(); console.log(`${n} pictures`);
