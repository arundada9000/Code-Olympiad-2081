// The workbench: editor, output, messages, debugger with a Watch window, and tests.
import { compile, judge, normal } from "../engine/index.js";
import { Runner, Canvas, codes } from "./run.js";
import { Editor } from "./editor.js";
import { $, $$, el, esc, icon, sheet, toast, copy, share, save, ask } from "./ui.js";
import { play, buzz, tune } from "./sound.js";
import { store } from "./store.js";
import { cheer } from "./motion.js";
import { heard } from "./commands.js";

const EGA = ["#000", "#00a", "#0a0", "#0aa", "#a00", "#a0a", "#a50", "#aaa", "#555", "#55f", "#5f5", "#5ff", "#f55", "#f5f", "#ff5", "#fff"];
const INDEX = /^(i|j|k|l|r|m|lo|hi|low|high|mid|left|right|start|end|front|rear|top|min|max|pos|index|idx|pivot|write|slow|fast|p|q)$/i;
let count = 0;
export class Bench {
  /** o: { id, file, src, input, tests:[{in,out,sheet}], sample, ondone } */
  constructor(host, o) {
    this.o = o; this.n = ++count; host.classList.add("bench"); host.classList.toggle("wide", !!o.full); host.bench = this; this.host = host;
    const T = o.tests;
    host.innerHTML = `<div class="tools" role="toolbar" aria-label="Program">
<button type="button" class="go" data-a="run">${icon("run")}<span>Run</span><b class="long">F9</b></button>
${T ? `<button type="button" data-a="check">${icon("ok")}<span>Check</span></button>` : ""}
<button type="button" data-a="step">${icon("step")}<span>Step</span><b class="long">F7</b></button>
<button type="button" data-a="stop" disabled>${icon("stop")}<span class="long">Stop</span></button>
<button type="button" class="sp" data-a="more" aria-label="More">${icon("more")}</button></div>
<div class="edhost"></div>
<div class="tabs" role="tablist">${[["out", "Output"], ...(T ? [["tests", "Tests"]] : []), ["msg", "Messages"], ["watch", "Watch"], ["in", "Input"]].map(([k, v]) => `<button type="button" role="tab" id="t${this.n}${k}" aria-controls="p${this.n}${k}" data-t="${k}">${v}</button>`).join("")}</div>
${["out", ...(T ? ["tests"] : []), "msg", "watch", "in"].map((k) => `<div class="pane${k === "out" ? "" : " blue"}" role="tabpanel" id="p${this.n}${k}" aria-labelledby="t${this.n}${k}" data-p="${k}" tabindex="0"></div>`).join("")}`;
    this.ed = new Editor($(".edhost", host), {
      value: (o.id && store.get("code")[o.id]) ?? o.src, label: o.file || "Program",
      onchange: (v) => { clearTimeout(this.sv); if (o.id) this.sv = setTimeout(() => store.code(o.id, v === o.src ? null : v), 400); this.clean = null; if (this.dbg) this.stop(); },
    });
    this.pane("in").innerHTML = `<p>Anything typed here is handed to the program before it asks. Leave it empty to answer as it runs.</p><textarea class="field" aria-label="Program input" spellcheck="false">${esc(o.input || "")}</textarea>`;
    this.input = $("textarea", this.pane("in"));
    this.pane("out").innerHTML = '<p class="sys">Press Run. The output appears here.</p>';
    this.pane("msg").innerHTML = "<p>No messages yet. Errors and warnings land here, with the line they came from.</p>";
    this.pane("watch").innerHTML = "<p>Press Step to run one line at a time and watch the variables change. Click a line number to set a breakpoint.</p>";
    if (T) this.testList();
    host.addEventListener("click", (e) => { const a = e.target.closest("[data-a]"), t = e.target.closest("[data-t]"); if (a) { play("tick"); this[a.dataset.a]?.(); } else if (t) this.tab(t.dataset.t); });
    $(".tabs", host).addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const b = $$("[data-t]", host), i = (b.indexOf(document.activeElement) + d + b.length) % b.length; b[i].focus(); this.tab(b[i].dataset.t); });
    host.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); if (T && e.shiftKey) this.check(); else this.run(); } });
    this.keysOn(this.pane("out"));
    this.tab(T ? "tests" : "out");
    Bench.last = this;
    host.addEventListener("focusin", () => { Bench.last = this; });
  }
  pane(k) { return $(`[data-p="${k}"]`, this.host); }
  tab(k) { for (const b of $$("[data-t]", this.host)) { const on = b.dataset.t === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; this.pane(b.dataset.t).hidden = !on; } this.open = k; }
  load(src, file) { this.stop(); this.o.src = src; this.o.file = file; this.ed.breaks.clear(); this.ed.value = src; this.ed.root.scrollTo(0, 0); this.pane("out").innerHTML = '<p class="sys">Press Run. The output appears here.</p>'; this.tab("out"); }
  busy(on) { $('[data-a="stop"]', this.host).disabled = !on; this.host.classList.toggle("busy", on); }

  build(debug) {
    const c = compile(this.ed.value, { debug });
    this.messages(c.errors, c.warnings);
    if (!c.ok) { this.ed.line(c.errors[0].line, true); this.tab("msg"); play("bad"); buzz([20, 40, 20]); if (this.ed.root.getBoundingClientRect().top > innerHeight * 0.7) this.ed.root.scrollIntoView({ block: "center" }); return null; }
    this.ed.line(0);
    return c.unit;
  }
  messages(errors, warnings = []) {
    const p = this.pane("msg");
    this.ed.mark([...warnings.map((w) => [w.line, "wa"]), ...errors.map((w) => [w.line, "er"])]);
    const row = (m, k) => `<button type="button" class="msg ${k}" data-line="${m.line}"><b>${k === "e" ? (m.run ? "Stopped" : "Error") : m.run ? "Note" : "Warning"} ${esc(this.o.file || "MAIN.C")} ${m.line}:</b> ${esc(m.message)}${m.hint ? `<small>${esc(m.hint)}</small>` : ""}</button>`;
    p.innerHTML = errors.length + warnings.length ? errors.map((m) => row(m, "e")).join("") + warnings.map((m) => row(m, "w")).join("") : "<p>No errors. No warnings.</p>";
    p.onclick = (e) => { const b = e.target.closest("[data-line]"); if (b) this.ed.goto(+b.dataset.line); };
    const t = $('[data-t="msg"]', this.host); t.innerHTML = `Messages${errors.length + warnings.length ? ` <span class="${errors.length ? "bad" : "dot"}">${errors.length + warnings.length}</span>` : ""}`;
  }

  // ---- screen
  console() {
    const p = this.pane("out"); p.innerHTML = '<pre class="out"></pre>';
    this.pre = $("pre", p); this.buf = []; this.size = 0; this.text = "";
  }
  hooks() {
    let view, cv;
    return {
      out: (s, a) => { if (s === "\f") { this.buf = []; this.pre.textContent = ""; this.size = 0; this.text = ""; return; } this.buf.push([s, a]); if (this.text.length < 500) this.text += s; },
      flush: () => this.flush(),
      screen: (s) => { const p = this.pane("out"); $("canvas", p)?.remove(); $(".arrows", p)?.remove(); view = null; if (s) { cv = el('<canvas tabindex="0" aria-label="Graphics output"></canvas>'); view = new Canvas(cv); p.prepend(cv); this.swipes(cv); this.tab("out"); p.style.maxHeight = "none"; if (document.activeElement?.tagName !== "TEXTAREA" || true) cv.focus({ preventScroll: true }); cv.scrollIntoView({ block: "nearest", behavior: "smooth" }); } },
      paint: (s) => view?.paint(s),
      input: () => this.prompt(),
      key: () => { if (!$("canvas", this.pane("out"))) this.pane("out").focus({ preventScroll: true }); this.flag("waiting for a key"); },
      done: (r) => this.ended(r),
    };
  }
  flush() {
    if (!this.buf.length) return;
    const p = this.pane("out"), f = document.createDocumentFragment();
    let run = "", at;
    const put = () => { if (!run) return; if (at?.fg != null || at?.bg) { const s = document.createElement("span"); if (at.fg != null) s.style.color = EGA[at.fg]; if (at.bg) s.style.background = EGA[at.bg]; s.textContent = run; f.append(s); } else f.append(run); run = ""; };
    for (const [s, a] of this.buf) { if (a !== at) { put(); at = a; } run += s.replace(/\x07/g, () => { play("bad"); return ""; }).replace(/\0/g, " "); this.size += s.length; }
    put(); this.buf = [];
    this.pre.append(f);
    while (this.size > 60000 && this.pre.childNodes.length > 1) { this.size -= this.pre.firstChild.textContent.length; this.pre.firstChild.remove(); }
    p.scrollTop = p.scrollHeight;
  }
  prompt() {
    this.tab("out");
    const s = el('<span class="inl"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="The program is waiting for input" enterkeyhint="send"></span>'), i = $("input", s);
    this.pre.append(s); i.focus({ preventScroll: true });
    this.pane("out").scrollTop = 1e6;
    i.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { const v = i.value; s.remove(); this.pre.append(el(`<span style="color:#ffff66">${esc(v)}\n</span>`)); play("key"); this.r.feed(v + "\n"); } else if (e.key === "d" && e.ctrlKey) { e.preventDefault(); s.remove(); this.r.eof(); } else if (e.key === "Escape") this.stop(); });
  }
  flag(t) { this.pane("out").dataset.state = t; }
  keysOn(p) { p.addEventListener("keydown", (e) => { if (!this.r || this.r.state === "end" || e.ctrlKey || e.metaKey || e.target.tagName === "INPUT") return; if (/^F\d/.test(e.key)) return; const c = codes(e); if (c && !(e.key === "Tab")) { e.preventDefault(); e.stopPropagation(); this.r.press(...c); } }); }
  swipes(cv) {
    let x, y;
    cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", (e) => { x = e.clientX; y = e.clientY; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => { if (x == null) return; const dx = e.clientX - x, dy = e.clientY - y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; this.r?.press(0, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 77 : 75) : dy > 0 ? 80 : 72); buzz(5); x = e.clientX; y = e.clientY; this.moved = true; });
    cv.addEventListener("pointerup", () => { if (!this.moved) this.r?.press(13); this.moved = false; x = null; });
  }

  // ---- running
  run() {
    this.stop(true);
    const unit = this.build(false); if (!unit) return;
    this.console(); this.tab("out"); this.busy(true); play("key");
    this.t0 = performance.now();
    this.r = new Runner(unit, this.hooks());
    if (this.input.value) this.r.m.feed(this.input.value.replace(/\n?$/, "\n"));
    this.r.start();
    const p = this.pane("out").getBoundingClientRect(); if (p.top > innerHeight - 120) this.pane("out").scrollIntoView({ block: "center", behavior: "smooth" });
  }
  ended(r) {
    this.busy(false); this.flag("");
    $(".inl", this.pre)?.remove();
    const say = (t, bad) => { this.pre.append(el(`<span class="sys"${bad ? ' style="color:#ff8a80"' : ""}>${this.pre.textContent && !this.pre.textContent.endsWith("\n") ? "\n" : ""}${esc(t)}\n</span>`)); this.pane("out").scrollTop = 1e6; };
    if (r.stopped) { if (!this.silent) say("Stopped."); }
    else if (r.ok) { say(`\nProgram ended with exit code ${r.code}.`); if (!heard(this.text)) { play("ok"); buzz(10); } store.get("seen").ran = 1; }
    else { say(`\n${r.fault.message}, line ${r.fault.line}. ${r.fault.hint || ""}`, true); this.messages([{ ...r.fault, run: true }], r.notes); this.ed.line(r.fault.line, true); play("bad"); buzz([20, 40, 20]); return; }
    if (r.notes?.length) { const c = compile(this.ed.value); this.messages([], [...c.warnings, ...r.notes]); }
  }
  stop(silent = false) { this.silent = silent; clearInterval(this.auto); this.auto = 0; if (this.r) this.r.stop(); this.silent = false; this.r = null; if (this.dbg) { this.dbg = null; this.ed.line(0); } this.busy(false); }

  // ---- stepping
  step() {
    if (!this.dbg) {
      this.stop(true);
      const unit = this.build(true); if (!unit) return;
      this.console(); this.busy(true); this.tab("watch");
      this.dbg = { past: [], pos: -1, want: "line", depth: 0 };
      const h = this.hooks();
      h.at = (p, f, depth) => this.stopHere(p, f, depth);
      const done = h.done;
      h.done = (r) => { const d = this.dbg; clearInterval(this.auto); this.auto = 0; done(r); if (d) { d.over = true; this.ed.line(r.fault?.line || 0, !!r.fault); this.dbg = d; this.bars(); if (r.ok) toast("The program has finished. Drag the slider to look back."); } };
      this.r = new Runner(unit, h, { seed: 1, fast: true });
      if (this.input.value) this.r.m.feed(this.input.value.replace(/\n?$/, "\n"));
      this.watchPane();
      this.r.start();
      return;
    }
    this.forward("line");
  }
  over() { this.forward("over"); }
  go() { this.forward("break"); }
  back() { const d = this.dbg; if (d && d.pos > 0) { d.pos--; this.show(); play("step"); } }
  play() { if (this.auto) { clearInterval(this.auto); this.auto = 0; } else { if (!this.dbg) this.step(); this.auto = setInterval(() => { if (!this.dbg || this.dbg.over && this.dbg.pos >= this.dbg.past.length - 1) { clearInterval(this.auto); this.auto = 0; this.bars(); return; } if (this.r?.state === "paused" || this.dbg.pos < this.dbg.past.length - 1) this.forward("line"); }, 420); } this.bars(); }
  forward(want) {
    const d = this.dbg; if (!d) return this.step();
    if (d.pos < d.past.length - 1) { d.pos++; this.show(); play("step"); return; }
    if (d.over) { toast("The program has finished. Press Run or Stop to start again."); return; }
    if (this.r.state !== "paused") return;
    d.want = want; d.depth = d.past[d.pos].depth; play("step");
    this.r.resume();
  }
  stopHere(p, f, depth) {
    const d = this.dbg;
    const brk = this.ed.breaks.has(p.line);
    if (!(d.want === "line" || brk || (d.want === "over" && depth <= d.depth))) return false;
    const m = this.r.m;
    const globals = this.r.unit.globals.map((g) => ({ ...g, global: true }));
    d.past.push({ line: p.line, fn: p.fn, depth, calls: m.fs.map((x) => x.fn), vars: m.watch(p.vars, f.b), globals: m.watch(globals, 0) });
    if (d.past.length > 1500) d.past.shift();
    d.pos = d.past.length - 1;
    this.show();
    return true;
  }
  watchPane() {
    const p = this.pane("watch");
    p.innerHTML = `<div class="row" style="gap:8px;margin-bottom:14px"><button type="button" class="btn sm alt" data-a="back" aria-label="Back one line">${icon("prev")}</button><button type="button" class="btn sm" data-a="step">${icon("next")}Next line</button><button type="button" class="btn sm alt" data-a="over">Step over</button><button type="button" class="btn sm alt" data-a="go">To breakpoint</button><button type="button" class="btn sm alt" data-a="play"></button></div><input type="range" class="scrub" min="0" max="0" value="0" aria-label="Move back and forward through the lines already run"><p class="muted where"></p><div class="watch"></div>`;
    $(".scrub", p).addEventListener("input", (e) => { this.dbg.pos = +e.target.value; this.show(); });
    this.bars();
  }
  bars() { const b = $('[data-a="play"]', this.pane("watch")); if (b) b.innerHTML = this.auto ? "Pause" : "Play"; }
  show() {
    const d = this.dbg, s = d.past[d.pos], old = d.past[d.pos - 1], p = this.pane("watch");
    if (!s) return;
    this.ed.line(s.line);
    const r = $(".scrub", p); r.max = d.past.length - 1; r.value = d.pos; r.style.setProperty("--at", d.past.length > 1 ? d.pos / (d.past.length - 1) : 1);
    $(".where", p).textContent = `Line ${s.line}, in ${s.calls.join(" > ")}. Step ${d.pos + 1}.`;
    const marks = s.vars.filter((v) => v.value != null && /^(int|char|short|long|unsigned)/.test(v.type) && INDEX.test(v.name)).map((v) => [v.name, parseInt(v.value, 10)]);
    const was = (name, pick) => { const o = old && old.fn === s.fn ? [...old.vars, ...old.globals].find((v) => v.name === name) : null; return o ? pick(o) : undefined; };
    const cells = (v, list, prev) => `<div class="cells${marks.length ? " marked" : ""}">${list.map((c, i) => { const from = prev && prev[i] !== c ? prev.indexOf(c) : -1; const here = marks.filter(([, n]) => n === i).map(([n]) => n); return `<span class="cell${prev && prev[i] !== c ? " ch" : ""}${here.length ? " on" : ""}" data-i="${i}">${here.length ? `<span class="mk">${here.join(",")}</span>` : ""}${esc(c)}${from >= 0 ? `<span class="fly" aria-hidden="true" data-from="${from}">${esc(c)}</span>` : ""}</span>`; }).join("")}${v.more ? `<span class="muted">+${v.more}</span>` : ""}</div>`;
    const one = (v, prev) => {
      let h;
      if (v.text != null && v.cells) h = `<span class="val${prev && prev.text !== v.text ? " ch" : ""}">"${esc(v.text)}"</span>${v.cells.length <= 24 ? cells(v, v.cells, prev?.cells) : ""}`;
      else if (v.cells) h = cells(v, v.cells, prev?.cells);
      else if (v.rows) h = v.rows.map((row, i) => `<div class="cells" style="margin-bottom:${i === v.rows.length - 1 ? 14 : 0}px">${(row || []).map((c, j) => `<span class="cell${prev && prev.rows?.[i]?.[j] !== c ? " ch" : ""}"${i === v.rows.length - 1 ? ` data-i="${j}"` : ""}>${esc(c)}</span>`).join("")}</div>`).join("");
      else if (v.kids) h = `<div>${v.kids.map((k, i) => `<div class="v"><b>${esc(k.name)}</b><div>${one(k, prev?.kids?.[i])}</div></div>`).join("")}</div>`;
      else h = `<span class="val${prev && prev.value !== v.value ? " ch" : ""}">${esc(v.value)}</span>`;
      return h;
    };
    const row = (v) => `<div class="v"><b title="${esc(v.type)}">${esc(v.name)}</b><div>${one(v, was(v.name, (o) => o))}</div></div>`;
    $(".watch", p).innerHTML = [...s.vars, ...s.globals].map(row).join("") || "<p>No variables here yet.</p>";
    for (const f of $$(".fly", p)) { const to = f.parentNode, at = to.parentNode.children[f.dataset.from]; if (at) f.style.setProperty("--from", at.offsetLeft - to.offsetLeft + "px"); f.onanimationend = () => f.remove(); } // a copied value travels from the box it came from
  }

  // ---- checking answers
  testList(res) {
    const T = this.o.tests, p = this.pane("tests");
    const lines = (s) => esc(s || "(nothing)");
    p.innerHTML = `<ul class="tests">${T.map((t, i) => { const r = res?.[i]; return `<li class="${r ? (r.ok ? "ok" : "bad") : "muted"}">${icon(r ? (r.ok ? "ok" : "no") : "more")}<div><b>Test ${i + 1}</b>${t.sheet ? " from the question sheet" : ""}${r?.why ? `. ${esc(r.why)}` : ""}${r && !r.ok && res.findIndex((x) => x && !x.ok) === i ? `<div class="io"><div><span>Input</span><pre>${lines(t.in)}</pre></div><div><span>Expected</span><pre>${lines(t.out)}</pre></div><div><span>Your program printed</span><pre>${lines(r.got)}</pre></div></div>` : ""}</div></li>`; }).join("")}</ul>`;
  }
  async check() {
    if (this.checking) return;
    this.stop(true);
    const unit = this.build(false); if (!unit) return;
    this.checking = true; this.tab("tests"); this.busy(true);
    const T = this.o.tests, res = [];
    for (const t of T) {
      const r = await judge(this.ed.value, t.in + "\n", { unit, ms: 3000 });
      const got = normal(r.out || ""), same = r.ok && got === normal(t.out);
      const loose = !same && r.ok && got.replace(/\s/g, "").toLowerCase() === normal(t.out).replace(/\s/g, "").toLowerCase();
      res.push({ ok: same, got: got.slice(0, 600), why: r.fault ? `${r.fault.message}, line ${r.fault.line}. ${r.fault.hint || ""}` : loose ? "Right answer, but the spacing or capitals differ." : "" });
      this.testList(res);
    }
    this.checking = false; this.busy(false);
    const good = res.filter((r) => r.ok).length, all = good === T.length;
    const first = this.o.id && !store.get("done")[this.o.id]?.ok;
    if (all) cheer();
    if (this.o.id) store.mark(this.o.id, all);
    this.pane("tests").prepend(el(all ? `<p class="ok" style="text-align:center"><span class="stamp">ALL ${T.length} PASSED</span></p>` : `<p class="bad">${good} of ${T.length} passed. The first one that failed is open below.</p>`));
    this.pane("tests").scrollTop = 0;
    play(all ? (first ? "win" : "ok") : "bad"); buzz(all ? [20, 50, 20, 50, 60] : [30, 40, 30]);
    this.o.ondone?.(all, first);
  }

  more() {
    const d = sheet({ title: esc(this.o.file || "MAIN.C"), right: "Done", html: `<div class="glist"><button type="button" data-k="copy">${icon("copy")}Copy the code</button><button type="button" data-k="share">${icon("share")}Share a link to this program</button><button type="button" data-k="down">${icon("save")}Download the .c file</button><button type="button" data-k="input">${icon("pen")}Set the input</button></div><div class="glist">${this.o.sample !== false ? `<button type="button" data-k="open">${icon("rounds")}Open a sample program</button>` : ""}<button type="button" data-k="reset" class="danger">${icon("reset")}Start again from the original</button></div><p>F9 runs, F7 steps, Ctrl + / turns lines into comments. Click a line number to set a breakpoint.</p>` });
    d.addEventListener("click", async (e) => {
      const k = e.target.closest("[data-k]")?.dataset.k; if (!k) return;
      d.shut();
      if (k === "copy") copy(this.ed.value, "Code copied");
      if (k === "down") save((this.o.file || "MAIN.C").toLowerCase(), this.ed.value, "text/x-c");
      if (k === "input") { this.tab("in"); this.input.focus(); }
      if (k === "open") setTimeout(() => samples((s, n) => this.load(s, n)), 280);
      if (k === "share") { const u = await pack(this.ed.value); if (u.length > 7000) toast("Too long for a link. Download it instead.", { bad: true }); else share(this.o.file || "A C program", u); }
      if (k === "reset") setTimeout(async () => { if (await ask({ title: "Start again?", text: "Your version of this program will be removed from this device.", ok: "Start again", cancel: "Keep mine", danger: true })) { const mine = this.ed.value; if (this.o.id) store.code(this.o.id, null); this.ed.value = this.o.src; toast("Back to the original", { act: "Undo", run: () => { this.ed.value = mine; } }); } }, 280);
    });
  }
}
const b64 = { on: (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), off: (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) };
async function pipe(bytes, S) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer()); }
export async function pack(src) { const b = new TextEncoder().encode(src); return `${location.origin}/compiler/#c=${window.CompressionStream ? "z" + b64.on(await pipe(b, new CompressionStream("deflate-raw"))) : "r" + b64.on(b)}`; }
export async function unpack(s) { const b = b64.off(s.slice(1)); return new TextDecoder().decode(s[0] === "z" ? await pipe(b, new DecompressionStream("deflate-raw")) : b); }
export async function samples(pick) {
  const list = await (await fetch("/samples.json")).json();
  const d = sheet({ title: "Open", left: "Cancel", right: "", html: list.map((g) => `<p class="glabel">${g.name}</p><div class="glist">${g.files.map((f) => `<button type="button" data-f="${f.path}" data-n="${f.name}"><span>${f.name}<small>${f.about}</small></span></button>`).join("")}</div>`).join("") });
  d.addEventListener("click", async (e) => { const b = e.target.closest("[data-f]"); if (!b) return; const src = await (await fetch(b.dataset.f)).text(); d.shut(); pick(src, b.dataset.n); });
}
export { tune };
