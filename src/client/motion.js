// Everything that moves as you scroll, point or answer. With reduced motion on, none of this runs and the page simply sits there finished.
import { $, $$ } from "./ui.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const EGA = ["#5555ff", "#55ff55", "#55ffff", "#ff5555", "#ff55ff", "#ffff55", "#ffffff"];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---- pixels: a few for a press, a screenful for a solved question
let cv, bits = [], last = 0;
function frame(t) {
  if (!bits.length) { cv.remove(); cv = null; return; }
  requestAnimationFrame(frame);
  if (t - last < 32) return; // thirty a second, like the rest of the place
  last = t;
  const g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height);
  bits = bits.filter((b) => b.life-- > 0 && b.y < cv.height + 20);
  for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += b.g; b.vx *= 0.97; g.fillStyle = b.c; g.fillRect(Math.round(b.x / 4) * 4, Math.round(b.y / 4) * 4, b.s, b.s); }
}
function throwBits(list) {
  if (calm.matches) return;
  bits.push(...list);
  if (cv) return;
  cv = document.createElement("canvas"); cv.className = "bits"; cv.width = innerWidth; cv.height = innerHeight; cv.setAttribute("aria-hidden", "true");
  (document.querySelector("dialog[open]") || document.body).append(cv); requestAnimationFrame(frame);
}
export const burst = (x, y, n = 9) => throwBits(Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28 + Math.random(), v = 3 + Math.random() * 4; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 0.5, s: 4, c: EGA[i % 7], life: 11 }; }));
export const cheer = () => throwBits(Array.from({ length: 130 }, (_, i) => { const left = i % 2; return { x: left ? 0 : innerWidth, y: innerHeight * 0.72, vx: (left ? 1 : -1) * (5 + Math.random() * 20), vy: -10 - Math.random() * 17, g: 0.75, s: i % 3 ? 8 : 12, c: EGA[i % 7], life: 90 }; }));

/** Counts the number inside an element up from nothing. */
export function count(n, ms = 700) {
  const end = n.textContent, m = /\d[\d,]*/.exec(end);
  if (calm.matches || !m || n.children.length) return;
  const to = +m[0].replace(/,/g, ""), t0 = performance.now();
  const go = () => { const k = clamp((performance.now() - t0) / ms), v = Math.round(to * (1 - (1 - k) ** 3)); if (k === 1 || !n.isConnected) { n.textContent = end; return; } n.textContent = end.replace(m[0], v.toLocaleString("en-US")); setTimeout(go, 50); };
  go();
}
/** Bytes in the memory dump flicker before they settle. */
function scramble(n) { const end = n.textContent; let k = 4 + Math.floor(Math.random() * 10); const go = () => { if (!k--) { n.textContent = end; return; } n.textContent = Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, "0"); setTimeout(go, 55); }; go(); }

// ---- each kind of thing arrives in its own way, once
const KINDS = [
  ["open", ".win, .board td a"], ["print", ".paper"], ["scan", ".photo img, .people img, main section img"], ["lines", "pre.src"], ["type", "h2, h3"],
  ["row", ".files li, .posts li, .foot li, .people li, main tr, .prose li, .pips a, .cal span, .dump div, .facts li, .prize li > *"], ["rise", "main p, .btn, details.fold, .verdict, .io, .foot p, .ticket"], ["rule", "hr"],
];
const SKIP = ".ide, div.intro, .bench, [data-hall], [data-result], dialog, .drawing, .look, .seal, .wt, .hero h1, [data-desk]";
export function arrive() {
  const line = innerHeight * 0.96, kind = new Map();
  for (const [k, s] of KINDS) for (const n of $$(s)) if (!kind.has(n) && !n.closest(SKIP) && !(k === "rise" && n.closest("li, td"))) kind.set(n, k);
  const show = (n, d = 0) => {
    if (!n.classList.contains("wait")) return;
    const k = kind.get(n); eye.unobserve(n);
    n.style.setProperty("--d", d + "ms");
    if (k === "type") n.style.setProperty("--n", Math.min(26, Math.max(4, n.textContent.length)));
    if (k === "lines") n.style.setProperty("--n", Math.min(24, n.textContent.split("\n").length));
    n.classList.remove("wait"); n.classList.add("go-" + k);
    const end = (e) => { if (e && e.target !== n) return; n.classList.remove("go-" + k); n.removeEventListener("animationend", end); };
    n.addEventListener("animationend", end); setTimeout(end, d + 1600);
    if (n.matches(".prize .n")) setTimeout(() => count(n), d);
    if (n.matches(".dump div")) setTimeout(() => $$("a", n).forEach(scramble), d);
  };
  const eye = new IntersectionObserver((list) => {
    const seen = new Map();
    for (const e of list) if (e.isIntersecting) { const p = e.target.closest("ul, table, .cal, .pips, .dump") || e.target.parentNode, i = seen.get(p) || 0; seen.set(p, i + 1); show(e.target, Math.min(i, 14) * 45); }
  }, { rootMargin: "0px 0px -5% 0px" });
  for (const n of kind.keys()) if (n.getBoundingClientRect().top > line || n.closest("[hidden]")) { n.classList.add("wait"); eye.observe(n); }
  const all = () => { for (const n of $$(".wait")) { eye.unobserve(n); n.classList.remove("wait"); } };
  addEventListener("beforeprint", all);
  addEventListener("focusin", (e) => { for (let n = e.target; n?.classList; n = n.parentNode) show(n); });
  addEventListener("co81-show", all);
  // a flick can carry something past the observer between two looks, so check again once the page settles
  let t; addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => { for (const n of $$(".wait")) { const r = n.getBoundingClientRect(); if (!r.height) continue; if (r.bottom < 0) { eye.unobserve(n); n.classList.remove("wait"); } else if (r.top < innerHeight) show(n); } }, 160); }, { passive: true });
}

// ---- things tied to the scroll position
const tied = [];
function tie(f) { tied.push(f); f(); }
let due = false;
const onscroll = () => { if (due) return; due = true; requestAnimationFrame(() => { due = false; for (const f of tied) f(); }); };

/** A network cable, pulled down the page as you read. It runs between the sections and ends in a socket. */
function cable(stack) {
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "cable"); svg.setAttribute("aria-hidden", "true"); stack.prepend(svg);
  let pts = [], map = [], total = 0, parts, was = -1;
  const build = () => {
    const box = stack.getBoundingClientRect(), W = box.width, H = box.height, small = innerWidth < 760, out = small ? 7 : Math.min(26, box.left - 12);
    const kids = [...stack.children].filter((n) => n !== svg).map((n) => { const r = n.getBoundingClientRect(); return [r.top - box.top, r.bottom - box.top]; });
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    let side = 0; const first = (kids[0][1] + kids[1][0]) / 2;
    pts = [[W * 0.76, kids[0][1] + 2], [W * 0.76, first]];
    for (let i = 1; i < kids.length; i++) { const x = side ? W + out : -out, y = i + 1 < kids.length ? (kids[i][1] + kids[i + 1][0]) / 2 : H + 46; pts.push([x, pts.at(-1)[1]], [x, y]); side ^= 1; }
    pts.push([W / 2 + (side ? -34 : 34), H + 46]);
    map = []; total = 0; let at = pts[0][1];
    pts.forEach((p, i) => { const q = pts[i - 1]; if (q) { const len = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]), flat = p[1] === q[1]; total += len; at = flat ? at + 150 : Math.max(at + 40, p[1] + 75); } map.push([at, total]); });
    const d = "M" + pts.map((p) => p.map(Math.round).join(" ")).join("L"), ex = W / 2, ey = H + 46;
    svg.innerHTML = `<defs><clipPath id="cb"><rect x="-60" y="-20" width="${W + 120}" height="0"/></clipPath></defs><path class="tr" d="${d}"/><path class="bk" d="${d}"/><path class="fr" d="${d}"/><g clip-path="url(#cb)"><path class="pu" d="${d}"/></g><g class="so" transform="translate(${ex} ${ey})"><rect x="-26" y="-20" width="52" height="40"/><rect class="ho" x="-14" y="-9" width="28" height="18"/><rect class="led" x="14" y="-16" width="7" height="5"/></g><g class="pl"><rect x="-16" y="-9" width="22" height="18"/><path d="M6-6h10v4H6zM6 2h10v4H6z"/></g>`;
    parts = { b: $(".bk", svg), f: $(".fr", svg), p: $(".pl", svg), c: $("#cb rect", svg) };
    for (const n of [parts.b, parts.f]) { n.style.strokeDasharray = total; }
    was = -1;
  };
  const draw = () => {
    const y = innerHeight * 0.74 - stack.getBoundingClientRect().top; if (!map.length) return;
    let k = 0; while (k < map.length - 1 && map[k + 1][0] < y) k++;
    const a = map[k], b = map[k + 1] || a, bottom = scrollY + innerHeight > document.documentElement.scrollHeight - 30;
    let len = bottom ? total : b === a ? total : clamp(a[1] + ((y - a[0]) / (b[0] - a[0] || 1)) * (b[1] - a[1]), 0, total); len = Math.round(len / 6) * 6; if (total - len < 6) len = total;
    if (len === was) return; was = len;
    for (const n of [parts.b, parts.f]) n.style.strokeDashoffset = total - len;
    let i = 1, left = len; for (; i < pts.length - 1; i++) { const s = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); if (left <= s) break; left -= s; }
    const p = pts[i - 1], q = pts[i], dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]), x = p[0] + dx * left, yy = p[1] + dy * left;
    parts.p.setAttribute("transform", `translate(${x} ${yy}) rotate(${dy ? 90 : dx < 0 ? 180 : 0}) scale(${innerWidth < 760 ? 0.6 : 1})`);
    parts.c.setAttribute("height", Math.max(0, yy + (dx ? -4 : 16)));
    const on = len >= total; if (on !== svg.classList.contains("on")) { svg.classList.toggle("on", on); if (on) { const r = $(".so", svg).getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 10, 14); } }
  };
  new ResizeObserver(() => { build(); draw(); }).observe(stack);
  tie(draw);
}

/** Bubble sort, run by the scroll wheel. Every frame is a real step of the loop printed above it. */
function sorter(n) {
  const a = JSON.parse(n.dataset.scrub), slots = $$(".cell", n), vals = $$(".cell i", n), bar = $(".at", n), low = $(".cells", n), steps = [];
  const order = a.map((_, i) => i), snap = (line, i, j, hot) => steps.push({ line, i, j, hot, at: order.slice() });
  for (let i = 0; i < a.length - 1; i++) for (let j = 0; j < a.length - 1 - i; j++) { snap(2, i, j, true); if (a[order[j]] > a[order[j + 1]]) { [order[j], order[j + 1]] = [order[j + 1], order[j]]; snap(4, i, j, true); } }
  snap(7, a.length - 1, null, false);
  let was = -1;
  tie(() => {
    const r = n.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const k = Math.round(clamp((innerHeight * 0.88 - low.getBoundingClientRect().top) / (innerHeight * 0.62)) * (steps.length - 1)); if (k === was) return; was = k;
    const s = steps[k], w = slots[0].offsetWidth - 1;
    bar.style.transform = `translateY(${s.line * 100}%)`;
    s.at.forEach((v, p) => { vals[v].style.transform = `translateX(${(p - v) * w}px)`; vals[v].classList.toggle("hot", s.hot && (p === s.j || p === s.j + 1)); });
    slots.forEach((c, p) => { $(".mk", c).textContent = p === s.j ? "j" : p === s.j + 1 && s.hot ? "j+1" : ""; });
    $("[data-i-now]", n).textContent = s.i; $("[data-j-now]", n).textContent = s.j ?? "-"; n.classList.toggle("sorted", k === steps.length - 1);
  });
}

// ---- next and previous slide in from their own side, and a picked row grows into the page title
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (a.matches("[data-next], [data-prev]")) way(a.matches("[data-next]") ? "fwd" : "back");
  const name = $(".nm, .posts b", a) || (a.closest(".posts") && $("b", a)), h = $("h1"); if (name && h) { h.style.viewTransitionName = "none"; name.style.viewTransitionName = "title"; }
});
export function way(d) { try { sessionStorage.setItem("co81-way", d); } catch { /* it just fades */ } }
addEventListener("pageshow", (e) => { if (e.persisted) { for (const n of $$("[style*=view-transition-name]")) n.style.viewTransitionName = ""; } });

export function start() {
  if (calm.matches) return;
  arrive();
  const stack = $(".stack"); if (stack && stack.children.length > 3) cable(stack);
  $$("[data-scrub]").forEach(sorter);
  // the status bar says where you are while you move, then goes back to the time
  const w = $(".where"); let t, time;
  if (w) { let y0 = scrollY; tied.push(() => { if (Math.abs(scrollY - y0) < 8) return; y0 = scrollY; if (!t) time = w.textContent; clearTimeout(t); const h = document.documentElement.scrollHeight - innerHeight; w.textContent = `Ln ${Math.round(scrollY / 27) + 1}  ${Math.round((scrollY / Math.max(1, h)) * 100)}%`; t = setTimeout(() => { t = 0; w.textContent = time; }, 1100); }); }
  addEventListener("scroll", onscroll, { passive: true }); addEventListener("resize", onscroll);
  document.addEventListener("click", (e) => { const b = e.target.closest(".btn, .pips a, [data-f], .fkeys .mid, .tools .go"); if (!b) return; const r = b.getBoundingClientRect(); burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2); });
}
