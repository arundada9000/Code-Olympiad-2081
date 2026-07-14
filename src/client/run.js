// Runs a compiled program against the clock: output, typed input, keys, delay(), graphics and sound.
import { Machine, Fault } from "../engine/index.js";
import { speaker, quiet } from "./sound.js";

export class Runner {
  /** h: { out(text, attr), input(), key(), screen(screen|null), paint(), done(result), at(point) } */
  constructor(unit, h, { seed = Date.now() | 0, fast = false } = {}) {
    this.h = h; this.fast = fast; this.unit = unit;
    this.m = new Machine(unit, { out: (s, a) => h.out?.(s, a), seed });
    this.m.onscreen = (s) => h.screen?.(s);
    this.m.onsound = h.sound === false ? () => {} : speaker;
    this.it = this.m.main();
    this.state = "ready"; this.due = 0; this.hold = null;
  }
  start() { this.state = "run"; this.due = performance.now(); this.loop(); return this; }
  loop() { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame((t) => this.pump(t)); }
  pump() {
    if (this.state !== "run") return;
    const now = performance.now(), end = now + 11;
    if (this.due > now + 2) return this.loop();
    if (now - this.due > 120) this.due = now; // came back from another tab
    try {
      for (;;) {
        this.m.fuel = 12000;
        const r = this.it.next();
        if (r.done) return this.stop({ ok: true, code: r.value });
        const v = r.value;
        if (v === 0) { if (performance.now() > end) break; continue; }
        if (typeof v === "number") { if (this.point(v)) return; if (performance.now() > end) break; continue; }
        if (v.w === "ms") { if (!this.fast) this.due += v.ms; if (this.due > performance.now() + 2) break; continue; }
        if (v.w === "in") { this.state = "input"; this.h.flush?.(); this.paint(); this.h.input?.(); return; }
        if (v.w === "key") { this.state = "key"; this.h.flush?.(); this.paint(); this.h.key?.(); return; }
      }
    } catch (e) { return this.crash(e); }
    this.h.flush?.(); this.paint();
    this.loop();
  }
  crash(e) {
    if (e instanceof Fault) return this.stop({ ok: false, fault: e });
    if (e instanceof RangeError) return this.stop({ ok: false, fault: { message: "Stack overflow", line: this.m.n, hint: "A function called itself too many times. Check the condition that should stop the recursion." } });
    console.error(e);
    this.stop({ ok: false, fault: { message: "The site's compiler failed", line: this.m.n, hint: "This one is not your fault. Please report it from the Help page." } });
  }
  paint() { const s = this.m.screen; if (s?.dirty && !this.m.closed) this.h.paint?.(s); }
  point(id) {
    const p = this.unit.points[id], f = this.m.fs.at(-1);
    f.vars = p.vars; f.line = p.line;
    this.m.frames = this.m.fs;
    if (!this.h.at?.(p, f, this.m.fs.length)) return false;
    this.state = "paused"; this.h.flush?.(); this.paint();
    return true;
  }
  resume() { if (this.state === "paused" || this.state === "wait") { this.state = "run"; this.due = performance.now(); this.pump(); } }
  feed(text) { this.m.feed(text); if (this.state === "input") { this.state = "run"; this.due = performance.now(); this.pump(); } }
  eof() { this.m.eof = true; this.feed(""); }
  press(...codes) { if (this.m.keys.length < 20) this.m.keys.push(...codes); if (this.state === "key") { this.state = "run"; this.due = performance.now(); this.pump(); } }
  pause() { if (this.state === "run") { this.state = "wait"; quiet(); } }
  stop(result = { ok: false, stopped: true }) {
    if (this.state === "end") return;
    this.state = "end"; cancelAnimationFrame(this.raf); if (this.h.sound !== false) quiet();
    this.h.flush?.(); this.paint();
    this.h.done?.({ ...result, notes: this.m.notes, line: this.m.n });
  }
}
/** Arrow keys arrive as two codes, 0 and then the scan code, like conio. */
export const scan = { ArrowUp: [0, 72], ArrowDown: [0, 80], ArrowLeft: [0, 75], ArrowRight: [0, 77], Enter: [13], Escape: [27], Backspace: [8], Tab: [9], " ": [32] };
export const codes = (e) => scan[e.key] || (e.key.length === 1 ? [e.key.charCodeAt(0) & 255] : null);
export class Canvas {
  constructor(c) { this.c = c; this.x = c.getContext("2d", { alpha: false }); }
  paint(s) { if (this.c.width !== s.w || this.c.height !== s.h || !this.img) { this.c.width = s.w; this.c.height = s.h; this.img = this.x.createImageData(s.w, s.h); } s.paint(this.img.data); this.x.putImageData(this.img, 0, 0); }
}
