// Short full-screen scenes, 320 by 180 in the 16 EGA colours.
import { raster } from "../engine/font.js";
import { el, $ } from "./ui.js";
const C = { k: "#000", b: "#0000aa", g: "#00aa00", c: "#00aaaa", r: "#aa0000", m: "#aa00aa", n: "#aa5500", l: "#aaaaaa", d: "#555555", B: "#5555ff", G: "#55ff55", C: "#55ffff", R: "#ff5555", M: "#ff55ff", Y: "#ffff55", W: "#ffffff" };
const W = 320, H = 180;
const rnd = (s) => () => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function pen(x) {
  const g = {
    x, c(k) { x.fillStyle = C[k] || k; return g; }, box(a, b, w, h) { x.fillRect(a | 0, b | 0, Math.ceil(w), Math.ceil(h)); return g; },
    disc(cx, cy, r) { for (let y = -r | 0; y <= r; y++) { const w = Math.sqrt(Math.max(0, r * r - y * y)) | 0; x.fillRect((cx - w) | 0, (cy + y) | 0, w * 2 + 1, 1); } return g; },
    line(x0, y0, x1, y1, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) x.fillRect((x0 + ((x1 - x0) * i) / n) | 0, (y0 + ((y1 - y0) * i) / n) | 0, t, t); return g; },
    text(s, cx, y, k = 1) { const r = raster(s), L = (cx - (r.w * k) / 2) | 0; for (let j = 0; j < 8; j++) for (let i = 0; i < r.w; i++) if (r.bits[j * r.w + i]) x.fillRect(L + i * k, y + j * k, k, k); return g; },
    /** vertical gradient between two colours, dithered */
    sky(y0, y1, list) { const n = list.length - 1; for (let y = y0; y < y1; y++) { const t = ((y - y0) / (y1 - y0)) * n, i = Math.min(n - 1, t | 0), f = t - i; g.c(list[i]); x.fillRect(0, y, W, 1); g.c(list[i + 1]); const step = f < 0.12 ? 0 : f < 0.3 ? 4 : f < 0.62 ? 2 : f < 0.88 ? -4 : 1; if (step === 1) x.fillRect(0, y, W, 1); else if (step === 4 || step === 2) for (let a = (y * 2) % step; a < W; a += step) x.fillRect(a, y, 1, 1); else if (step === -4) for (let a = 0; a < W; a++) if ((a + y * 2) % 4) x.fillRect(a, y, 1, 1); } return g; },
  };
  return g;
}
const hills = (seed, base, amp) => { const r = rnd(seed), a = []; for (let i = 0; i <= 16; i++) a.push(base - r() * amp); return (x) => { const i = (x / 20) | 0, f = (x % 20) / 20; return (a[i] * (1 - f) + a[Math.min(16, i + 1)] * f + Math.sin(x * 1.7 + seed) * 1.5) | 0; }; };
function man(g, x, y, p, back) { // y is the ground under the feet
  const j = p.up || 0, top = y - 34 - j;
  g.c("W").box(x - 5, top + 18, 10, 6);
  g.c("n"); const l = p.legs || [-3, 3]; g.line(x - 2, top + 24, x - 2 + l[0], y - j - 2, 3); g.line(x + 1, top + 24, x + 1 + l[1], y - j - 2, 3);
  g.c("G").box(x - 3 + l[0], y - j - 2, 5, 2).box(x + l[1], y - j - 2, 5, 2);
  g.c("r").box(x - 6, top + 6, 12, 13);
  const a = p.arms || [[-10, 14], [10, 14]]; g.c("r").line(x - 6, top + 7, x - 6 + a[0][0] / 2, top + 7 + a[0][1] / 2, 3).line(x + 4, top + 7, x + 4 + a[1][0] / 2, top + 7 + a[1][1] / 2, 3);
  g.c("n").line(x - 6 + a[0][0] / 2, top + 7 + a[0][1] / 2, x - 6 + a[0][0], top + 7 + a[0][1], 2).line(x + 4 + a[1][0] / 2, top + 7 + a[1][1] / 2, x + 4 + a[1][0], top + 7 + a[1][1], 2);
  g.c(back ? "k" : "n").box(x - 4, top - 4, 8, 9); g.c("k").box(x - 4, top - 5, 8, 3);
  if (back) g.c("W").text("7", x, top + 9); else g.c("k").box(x - 2, top, 1, 1).box(x + 2, top, 1, 1);
}
const S = {
  // Two forces meet.
  gojo: { ms: 6500, draw(g, t) {
    g.c("k").box(0, 0, W, H);
    const r = rnd(5), k = ease((t - 1.8) / 1.5), ax = 70 + k * 88, bx = 250 - k * 88;
    if (t < 3.4) {
      for (let i = 0; i < 70; i++) { const a = r() * 6.28, s = 0.5 + r(), d = (1 - ((t * s + r()) % 1)) * 60; g.c(i % 3 ? "B" : "C").box(ax + Math.cos(a + t) * d, 90 + Math.sin(a + t) * d, 1.5, 1.5); }
      for (let i = 0; i < 70; i++) { const a = r() * 6.28, s = 0.5 + r(), d = ((t * s + r()) % 1) * 60; g.c(i % 3 ? "R" : "Y").box(bx + Math.cos(a) * d, 90 + Math.sin(a) * d, 1.5, 1.5); }
      const q = ease(t / 1.2) * 20 + Math.sin(t * 30);
      g.c("b").disc(ax, 90, q + 4).c("B").disc(ax, 90, q).c("W").disc(ax - 3, 86, q * 0.4);
      g.c("r").disc(bx, 90, q + 4).c("R").disc(bx, 90, q).c("W").disc(bx + 3, 86, q * 0.4);
    } else {
      const u = t - 3.4, q = 22 + u * u * 46;
      for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = q + ((u * (0.6 + r()) + r()) % 1) * 90; g.c(i % 2 ? "M" : "W").line(160 + Math.cos(a) * d, 90 + Math.sin(a) * d, 160 + Math.cos(a) * (d + 9), 90 + Math.sin(a) * (d + 9)); }
      g.c("m").disc(160, 90, q + 5 + Math.sin(t * 40) * 2).c("M").disc(160, 90, q * 0.82).c("W").disc(160, 90, q * 0.42);
      if (u < 0.12) g.c("W").box(0, 0, W, H);
    }
  } },
  // The celebration.
  ronaldo: { ms: 5200, draw(g, t) {
    const r = rnd(9);
    g.c("k").box(0, 0, W, 84);
    for (let y = 0; y < 8; y++) for (let i = 0; i < 64; i++) { const v = r(); g.c("bdrcWl"[(v * 6) | 0]).box(i * 5 + (y % 2) * 2, 12 + y * 9 - (t > 2.4 ? Math.abs(Math.sin(t * 9 + v * 9)) * 4 : 0), 4, 7); }
    for (let i = 0; i < 5; i++) if (Math.sin(t * 17 + i * 31) > 0.9) g.c("W").disc((i * 71 + (t * 13 | 0) * 37) % W, 20 + ((i * 29) % 50), 3);
    for (let i = 0; i < 8; i++) g.c(i % 2 ? "g" : "#008800").box(i * 40, 84, 40, 96);
    g.c("W").box(0, 84, W, 2).line(0, 172, W, 172);
    const run = Math.min(1, t / 1.5), x = -20 + run * 180;
    if (t < 1.5) man(g, x, 158, { legs: Math.sin(t * 20) > 0 ? [-9, 8] : [7, -7], arms: Math.sin(t * 20) > 0 ? [[-7, 6], [7, 9]] : [[-3, 11], [10, 3]] });
    else if (t < 2.4) { const u = (t - 1.5) / 0.9; man(g, 160, 158, { up: Math.sin(u * 3.14) * 52, legs: [-4, 4], arms: [[-7, -12], [7, -12]] }, u > 0.3 && u < 0.85); }
    else {
      man(g, 160, 158, { legs: [-9, 9], arms: [[-13, 15], [13, 15]] }, true);
      const u = t - 2.4, s = u < 0.5 ? (Math.random() * 4 - 2) | 0 : 0;
      g.c("k").text("SIUUU".padEnd(5 + Math.min(4, (u * 5) | 0), "U"), 160 + s + 2, 42, 4).c("Y").text("SIUUU".padEnd(5 + Math.min(4, (u * 5) | 0), "U"), 160 + s, 40, 4);
      if (u < 0.35) g.c("l").line(140 - u * 60, 158, 134 - u * 80, 150 - u * 20).line(180 + u * 60, 158, 186 + u * 80, 150 - u * 20);
    }
  } },
  // Everything he collected, into one hand.
  geto: { ms: 6000, draw(g, t) {
    g.sky(0, H, ["k", "b", "m"]);
    const r = rnd(3), pull = ease((t - 2.5) / 2.2);
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.28 + t * (0.6 + r()) * (1 + pull * 3), d = (30 + r() * 130) * (1 - pull) + 3, q = (2 + r() * 7) * (1 - pull * 0.6), x = 160 + Math.cos(a) * d, y = 82 + Math.sin(a) * d * 0.6;
      g.c("k").disc(x, y, q + 1).c("dmb"[i % 3]).disc(x, y, q);
      if (q > 4) g.c("W").box(x - 2, y - 1, 2, 2).box(x + 2, y - 1, 2, 2);
    }
    g.c("k").disc(160, 82, 5 + pull * 13).c("m").disc(160, 82, pull * 12 + Math.sin(t * 20)).c("M").disc(156, 78, pull * 4);
    g.c("k").box(128, 124, 64, 60).disc(160, 126, 28); for (let i = 0; i < 4; i++) g.box(135 + i * 13, 100 - Math.abs(1.5 - i) * -3, 9, 30);
    if (t > 4.9) g.c("k").box(0, 0, W, ((t - 4.9) / 1.1) * 92).box(0, H - ((t - 4.9) / 1.1) * 92, W, 92);
  } },
  // It was an illusion. The page is mirrored while the glass falls.
  aizen: { ms: 4800, clear: true, start() { document.documentElement.classList.add("mirror"); }, end() { document.documentElement.classList.remove("mirror"); }, draw(g, t) {
    g.x.clearRect(0, 0, W, H);
    const r = rnd(17), cx = 170, cy = 76, n = 15;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + r() * 0.3, d = 220 * ease(t / 0.35), kink = r() * 24 - 12;
      const mx = cx + Math.cos(a) * d * 0.4 + kink, my = cy + Math.sin(a) * d * 0.4 - kink;
      const fall = t > 2.4 ? (t - 2.4 - r() * 0.7) : -1;
      if (fall > 0) { const y = my + fall * fall * 170; g.c("C"); for (let q = 0; q < 16; q++) g.line(mx - q, y + q, mx + q * 0.7, y + q); g.c("W").line(mx, y, mx - 16, y + 16).line(mx, y, mx + 11, y + 16); }
      if (t < 3) g.c("W").line(cx, cy, mx, my).line(mx, my, cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
    if (t < 0.08) g.c("W").box(0, 0, W, H);
    if (t > 0.9 && t < 4.4) g.c("k").box(44, 142, 232, 18).c("G").text("This was never the real page.", 160, 147);
  } },
  honored: { ms: 6500, draw(g, t) {
    g.sky(0, H, ["W", "Y", "C", "B"]);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28 + t * 0.15; if (i % 2) g.c("W").line(160, 74, 160 + Math.cos(a) * 240, 74 + Math.sin(a) * 240, 3); }
    g.c("g").disc(160, 440, 282).c("G").disc(160, 446, 282);
    const y = 92 + Math.sin(t * 1.8) * 5 - ease(t / 2) * 8;
    g.c("W").disc(160, y - 20, 16 + Math.sin(t * 3) * 2);
    g.c("k").box(155, y - 26, 10, 11).box(152, y - 14, 16, 24); g.c("W").box(154, y - 30, 12, 6);
    g.c("k").line(152, y - 12, 126, y - 17, 4).line(166, y - 12, 192, y - 17, 4).line(154, y + 9, 151, y + 34, 5).line(162, y + 9, 166, y + 32, 5);
    const r = rnd(4); for (let i = 0; i < 40; i++) g.c("W").box(r() * W, (H + r() * H - t * (14 + r() * 26)) % H, 1, 2);
  } },
  // Alag hi level.
  dainesh: { ms: 7000, draw(g, t) {
    const lvl = Math.floor(1 + Math.pow(t, 4.6)), up = Math.pow(t, 2.6) * 26;
    g.c("b").box(0, 0, W, H);
    const r = rnd(8); for (let i = 0; i < 60; i++) g.c("W").box(r() * W, (r() * H + up * 0.3) % H, 1, 1);
    const top = Math.max(-40, 1200 - up); // the building runs out
    if (up < 1500) for (let f = -1; f < 9; f++) { const y = f * 24 + (up % 24); if (up > 1200 && y < up - 1200) continue; g.c("d").box(20, y, 110, 22); for (let i = 0; i < 6; i++) g.c((i * 7 + f * 3 + ((up / 24) | 0)) % 4 ? "Y" : "k").box(28 + i * 17, y + 5, 9, 11); }
    g.c("l").box(76, 62, 46, 56).c("Y").box(80, 66, 38, 48).c("l").box(98, 62, 2, 56); g.c("k").box(90, 86, 9, 28).disc(94, 80, 5);
    if (up > 1200) { const q = (t * 30) % 8; g.c("R").box(84, 118, 8, 10 + q).box(106, 118, 8, 10 + q).c("Y").box(86, 118, 4, 6 + q).box(108, 118, 4, 6 + q); }
    g.c("k").box(150, 52, 152, 72).c("R").text("LEVEL", 226, 62, 2).text(t > 6 ? "ALAG" : String(Math.min(lvl, 99999)), 226, 88, 3);
  } },
  // Pawan means wind.
  pawan: { ms: 10000, draw(g, t) {
    g.sky(0, 130, ["b", "B", "C"]);
    const a = hills(3, 92, 58), b = hills(11, 132, 30);
    for (let x = 0; x < W; x++) { const y = a(x), s = b(x); g.c("B").box(x, y, 1, 100).c("W").box(x, y, 1, Math.max(4, 88 - y + Math.sin(x * 0.9) * 4)).c("b").box(x, s, 1, 80); }
    g.c("W"); for (let x = 0; x < W; x++) g.box(x, 158 + Math.sin(x * 0.03) * 5, 1, 30);
    const gust = 0.6 + 0.4 * Math.sin(t * 0.9) + (t > 2 ? 0.4 : 0);
    for (let line = 0; line < 2; line++) { // prayer flags
      const y0 = 30 + line * 34, sag = 20 + line * 6; g.c("d").box(line ? 300 : 12, y0 - 6, 3, 150);
      let px = 0, py = y0;
      for (let i = 0; i <= 15; i++) {
        const x = i * 21.5, y = y0 + Math.sin((i / 15) * 3.14) * sag + Math.sin(t * 5 + i) * gust * 2;
        if (i) g.c("l").line(px, py, x, y); px = x; py = y;
        for (let u = 0; u < 15; u++) { const lift = gust * u * 0.55, w = Math.sin(t * 9 - u * 0.55 + i) * gust * 2.2; g.c("BWRGY"[i % 5]).box(x + u + lift * 0.3, y + 1 + w * (u / 15), 1, 12); }
      }
    }
    g.c("k").box(154, 134, 14, 26).disc(161, 128, 7); // he stands there
    for (let u = 0; u < 34; u++) g.c("R").box(166 + u, 133 + Math.sin(t * 10 - u * 0.4) * (u / 9) * gust, 1, 4);
    g.c("R").box(154, 133, 14, 4);
    const r = rnd(2); for (let i = 0; i < 170; i++) { const s = 60 + r() * 150; g.c("W").box((r() * 400 + t * s * (0.7 + gust)) % 340 - 10, (r() * H + t * s * 0.3) % H, s > 150 ? 3 : 2, 1); }
  } },
  // Arun is the red of the sky before the sun is up.
  arun: { ms: 9500, link: ["/developer/", "Who is Arun?"], draw(g, t) {
    const k = ease(t / 5);
    g.sky(0, 130, k < 0.25 ? ["k", "k", "b"] : k < 0.5 ? ["k", "b", "m"] : k < 0.78 ? ["b", "m", "R"] : ["B", "M", "R", "Y"]);
    const r = rnd(6); if (k < 0.8) for (let i = 0; i < 70 * (1 - k); i++) g.c("W").box(r() * W, r() * 90, 1, 1);
    const sy = 150 - k * 72; g.c("Y").disc(160, sy, 30).c("W").disc(160, sy, 24);
    for (let i = 0; i < 5; i++) g.c(k > 0.7 ? "R" : "m").box(128, sy + 6 + i * 5, 64, i * 0.7 + 1);
    const a = hills(21, 118, 50), b = hills(8, 150, 24), h = rnd(77);
    for (let x = 0; x < W; x++) { g.c(k > 0.6 ? "m" : "b").box(x, a(x), 1, 90); if (k > 0.45 && a(x) < 92) g.c("Y").box(x, a(x), 1, 3); g.c("k").box(x, b(x), 1, 60); }
    for (let i = 0; i < 26; i++) { const x = h() * 310, y = b(x | 0) - 6; g.c("k").box(x, y, 9, 12); if (h() > k * 0.9) g.c("Y").box(x + 3, y + 4, 2, 3); } // the valley turns its lights off
    if (t > 2.6) { const n = "ARUN NEUPANE".slice(0, Math.floor((t - 2.6) * 9)); g.c("k").text(n.padEnd(12), 162, 22, 3).c("W").text(n.padEnd(12), 160, 20, 3); }
    if (t > 4.6) { const s = "I like to code till I don't".slice(0, Math.floor((t - 4.6) * 22)), q = "like to code.".slice(0, Math.max(0, Math.floor((t - 6) * 22))); g.c("k").box(44, 140, 232, 38).c("G").text(s.padEnd(27), 160, 144).text(q.padEnd(27), 160, 155); }
    if (t > 7.2) g.c("Y").text("(It never happens.)".padEnd(27), 160, 166);
  } },
};
let now;
export function scene(name, { audio, lines = [] } = {}) {
  now?.();
  const s = S[name]; if (!s) return;
  const d = el(`<div class="scene${s.clear ? " see" : ""}" role="img" aria-label="${name}"><canvas width="${W}" height="${H}"></canvas>${lines.map((l) => `<p>${l}</p>`).join("")}${s.link ? `<a class="btn" href="${s.link[0]}">${s.link[1]}</a>` : ""}</div>`);
  const g = pen($("canvas", d).getContext("2d")), t0 = performance.now(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const end = () => { if (now !== end) return; now = null; s.end?.(); removeEventListener("keydown", key, true); d.classList.add("gone"); setTimeout(() => d.remove(), 260); audio?.pause(); };
  const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); end(); } };
  now = end;
  document.body.append(d); if (!still) s.start?.();
  addEventListener("keydown", key, true);
  d.addEventListener("click", (e) => { if (!e.target.closest("a")) end(); });
  if (still) { s.draw(g, (s.ms / 1000) * 0.8); setTimeout(end, s.ms); return; }
  (function frame() { if (now !== end) return; const t = performance.now() - t0; if (t > s.ms) return end(); s.draw(g, t / 1000); requestAnimationFrame(frame); })();
}
export const names = Object.keys(S);
