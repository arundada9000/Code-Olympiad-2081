// Plays a drawing program in place, and shows the line it is on.
import { compile } from "../engine/index.js";
import { Runner, Canvas, codes } from "./run.js";
import { $, el } from "./ui.js";

const still = matchMedia("(prefers-reduced-motion: reduce)");
export async function mount(box) {
  const src = await (await fetch(`/c/${box.dataset.draw}.c`)).text();
  const c = compile(src);
  if (!c.ok || still.matches) return;
  const poster = $("img", box), now = $(".now", box), lines = src.split("\n");
  const canvas = el('<canvas width="640" height="480" tabindex="-1" aria-hidden="true"></canvas>');
  const view = new Canvas(canvas);
  let run, seen = false, last = 0;
  const begin = () => {
    run?.stop();
    run = new Runner(c.unit, { sound: false, paint(s) { view.paint(s); if (canvas !== poster && poster.isConnected) poster.replaceWith(canvas); }, screen() {}, done() {} }, { seed: 7 });
    run.start(); if (!seen) run.pause();
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!run) { if (seen) begin(); } else if (seen) run.resume(); else run.pause(); }, { threshold: 0.15 }).observe(box);
  document.addEventListener("visibilitychange", () => { if (!run) return; if (document.hidden) run.pause(); else if (seen) run.resume(); });
  if (now) setInterval(() => { if (!run || run.state !== "run" || !seen) return; const n = run.m.n; if (n !== last) { last = n; now.replaceChildren(el(`<b>${String(n).padStart(3, " ")}</b>`), document.createTextNode((lines[n - 1] || "").trim())); } }, 160);
  box.addEventListener("dblclick", begin);
  if (box.dataset.keys) { box.addEventListener("pointerdown", () => run?.press(32)); addEventListener("keydown", (e) => { if (seen && !e.ctrlKey && !e.metaKey && e.key === " " && e.target === document.body) { e.preventDefault(); run?.press(...codes(e)); } }); }
  box.replay = begin; box.ring = () => run?.press(32);
}
