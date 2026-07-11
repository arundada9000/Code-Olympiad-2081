// Prepares pictures, icons, cursors and sounds in public/ from the archive.   node scripts/make-assets.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { chromium } from "playwright-core";
import { TEAM } from "../src/site/facts.mjs";
const root = path.resolve(import.meta.dirname, ".."), pub = root + "/public", old = root + "/archive/site-2025/assets";
for (const d of ["i", "m", "cur"]) fs.mkdirSync(`${pub}/${d}`, { recursive: true });

// ---- the mark: a trophy whose handles are the braces of a C program
const MARK = `
..yy.wwwwww.yy..
..y..wwwwww..y..
..y..wwwwww..y..
..y..wwwwww..y..
.yy..wwwwww..yy.
.y...wwwwww...y.
.yy..wwwwww..yy.
..y...wwww...y..
..y...wwww...y..
..y....ww....y..
..y....ww....y..
..yy.gggggg.yy..`.trim().split("\n");
const C = { y: "#ffff55", w: "#ffffff", g: "#55ff55" };
const mark = (pad) => { const n = 16 + pad * 2, oy = (n - MARK.length) / 2; let r = ""; MARK.forEach((l, y) => { for (const m of l.matchAll(/([a-z])\1*/g)) r += `<path fill="${C[m[1]]}" d="M${m.index + pad} ${y + oy}h${m[0].length}v1h-${m[0].length}z"/>`; }); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#0000aa" d="M0 0h${n}v${n}H0z"/>${r}</svg>`; };
fs.writeFileSync(pub + "/icon.svg", mark(1));
const png = (svg, s) => sharp(Buffer.from(svg), { density: 2400 }).resize(s, s, { kernel: "nearest" }).png({ palette: true }).toBuffer();
for (const [f, s, p] of [["icon-192", 192, 1], ["icon-512", 512, 1], ["icon-maskable", 512, 5], ["apple-touch-icon", 180, 3]]) fs.writeFileSync(`${pub}/${f}.png`, await png(mark(p), s));
const ico = await png(mark(0), 32), h = Buffer.alloc(22); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = h[7] = 32; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(ico.length, 14); h.writeUInt32LE(22, 18);
fs.writeFileSync(pub + "/favicon.ico", Buffer.concat([h, ico]));

// ---- pointers, as text-mode mouse drivers drew them
const cur = (rows, s = 2) => { const w = Math.max(...rows.map((r) => r.length)); let r = ""; rows.forEach((l, y) => { for (const m of l.matchAll(/([#o])\1*/g)) r += `<path fill="${m[1] === "#" ? "#000" : "#fff"}" d="M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z"/>`; }); return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * s}" height="${rows.length * s}" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges">${r}</svg>`; };
fs.writeFileSync(pub + "/cur/arrow.svg", cur(["#", "##", "#o#", "#oo#", "#ooo#", "#oooo#", "#ooooo#", "#oooooo#", "#ooo####", "#o#oo#", "## #oo#", "#   ##"]));
fs.writeFileSync(pub + "/cur/hand.svg", cur(["   ##", "  #oo#", "  #oo#", "  #oo###", "  #oo#oo##", "## #oo#oo#o#", "#o##oooooo#o#", "#oo#ooooooooo#", " #oooooooooo#", "  #ooooooooo#", "  #oooooooo#", "   ##########"]));
fs.writeFileSync(pub + "/cur/beam.svg", cur(["### ###", "#oo#oo#", "###o###", "  #o#", "  #o#", "  #o#", "  #o#", "  #o#", "###o###", "#oo#oo#", "### ###"]));

// ---- photographs
for (const f of ["first", "second", "third"]) await sharp(`${old}/images/${f}.jpg`).resize(1200, 800).jpeg({ quality: 72, mozjpeg: true }).toFile(`${pub}/i/${f}.jpg`);
await Promise.all(TEAM.map(async ([, , f], i) => sharp(`${old}/member-images/${f}`).rotate().resize(320, 320, { fit: "cover", position: sharp.strategy.attention }).webp({ quality: 74 }).toFile(`${pub}/i/team-${i + 1}.webp`)));
await sharp(`${old}/member-images/ArunDada-min.jpeg`).rotate().resize(560, 560, { fit: "cover", position: sharp.strategy.attention }).webp({ quality: 80 }).toFile(pub + "/i/arun.webp");
await sharp(`${old}/html/q8.jpg`).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 82 }).toFile(pub + "/i/digraph.webp");
await sharp(`${old}/html/groupBq8.jpg`).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 82 }).toFile(pub + "/i/weighted.webp");

// ---- design round targets, 1280 wide
const Q = root + "/Complete questions and answers/Questions";
for (const [id, f] of [["design-a", Q + "/Group A/Design/Group A.png"], ["design-b", Q + "/Group B/Design/Group B.png"], ["design-form", old + "/Design/Form-min.png"], ["design-modal", old + "/Design/Modal-min.png"]]) await sharp(f).resize(1280, 567, { fit: "fill" }).webp({ quality: 88 }).toFile(`${pub}/i/${id}.webp`);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 567 } });
await p.goto("file:///" + Q.replace(/ /g, "%20") + "/Final%20Day/Design/finalDaydesign.html");
await sharp(await p.screenshot()).webp({ quality: 88 }).toFile(pub + "/i/design-final.webp"); await b.close();

// ---- sounds
for (const [a, c] of [["you are all i want", "you-are-all-i-want"], ["shashidey", "shashidey"], ["yowaimo", "yowaimo"], ["yareyaredes", "yareyaredes"], ["speech", "speech"], ["siu", "siu"], ["honored-one", "honored-one"], ["sakhiyaan song", "sakhiyaan"], ["snowstorm", "snowstorm"]]) fs.copyFileSync(`${old}/music/${a}.m4a`, `${pub}/m/${c}.m4a`);
console.log("done");
