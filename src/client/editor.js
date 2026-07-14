// A text area with a coloured copy underneath. Small, and it keeps the phone's own keyboard and selection.
import { hl } from "../site/hl.mjs";
import { $, el } from "./ui.js";
const PAIR = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
const SYMS = ["Tab", "{", "}", "(", ")", "[", "]", ";", '"', "%", "&", "*", "=", "<", ">", "+", "-", "!", "|", "\\", "#"];
export class Editor {
  constructor(host, { value = "", lang = "c", label = "Code editor", onchange, onbreak }) {
    this.lang = lang; this.onchange = onchange; this.breaks = new Set(); this.marks = new Map();
    this.root = el(`<div class="ed" data-menu="editor"><div class="gut" aria-hidden="true"></div><div class="pad"><div class="lnbar" hidden></div><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${label}. Press Escape, then Tab, to leave."></textarea></div></div>`);
    this.syms = el(`<div class="syms" aria-hidden="true">${SYMS.map((s) => `<button type="button" tabindex="-1">${s.replace("&", "&amp;").replace("<", "&lt;")}</button>`).join("")}</div>`);
    host.append(this.root, this.syms);
    this.ta = $("textarea", this.root); this.pre = $("pre", this.root); this.gut = $(".gut", this.root); this.bar = $(".lnbar", this.root);
    this.ta.value = value.replace(/\r/g, "");
    this.draw();
    this.ta.addEventListener("input", () => { this.changed(); });
    this.ta.addEventListener("keydown", (e) => this.key(e));
    this.syms.addEventListener("pointerdown", (e) => { const b = e.target.closest("button"); if (!b) return; e.preventDefault(); this.sx = e.clientX; });
    this.syms.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const s = b.textContent; this.ta.focus(); if (s === "Tab") this.type("    "); else if (PAIR[s]) { const a = this.ta.selectionStart; this.type(s + PAIR[s]); this.ta.setSelectionRange(a + 1, a + 1); } else this.type(s); });
    this.gut.addEventListener("click", (e) => { const i = [...this.gut.children].indexOf(e.target.closest("i")); if (i < 0) return; this.toggle(i + 1); onbreak?.(); });
  }
  get value() { return this.ta.value; }
  set value(v) { this.ta.value = v.replace(/\r/g, ""); this.changed(); }
  /** Goes through the browser's own typing so undo still works. */
  type(s) { this.ta.focus(); if (!document.execCommand("insertText", false, s)) { this.ta.setRangeText(s, this.ta.selectionStart, this.ta.selectionEnd, "end"); this.changed(); } }
  changed() { this.marks.clear(); this.bar.hidden = true; this.draw(); this.onchange?.(this.value); }
  toggle(n) { if (this.breaks.has(n)) this.breaks.delete(n); else this.breaks.add(n); this.gutter(); }
  draw() { cancelAnimationFrame(this.raf); this.pre.innerHTML = hl(this.value, this.lang) + "\n"; this.gutter(); }
  gutter() {
    const n = this.value.split("\n").length;
    for (const b of this.breaks) if (b > n) this.breaks.delete(b);
    this.gut.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${this.marks.get(i + 1) || ""}${this.breaks.has(i + 1) ? " bp" : ""}">${i + 1}</i>`).join("");
  }
  mark(list) { this.marks = new Map(list); this.gutter(); }
  line(n, bad = false) {
    this.bar.hidden = !n; if (!n) return;
    const y = 12 + (n - 1) * 24, r = this.root;
    this.bar.style.top = y + "px"; this.bar.classList.toggle("er", bad);
    if (y < r.scrollTop + 20 || y > r.scrollTop + r.clientHeight - 60) r.scrollTo({ top: Math.max(0, y - r.clientHeight / 2), behavior: "instant" });
  }
  goto(n) { const at = this.value.split("\n").slice(0, n - 1).join("\n").length + (n > 1 ? 1 : 0); this.ta.focus({ preventScroll: true }); this.ta.setSelectionRange(at, at); this.line(n, true); }
  get row() { return this.value.slice(0, this.ta.selectionStart).split("\n").length; }
  key(e) {
    const t = this.ta, a = t.selectionStart, b = t.selectionEnd, v = t.value;
    if (e.isComposing) return;
    if (e.key === "Escape") { this.free = true; return; }
    if (e.key === "Tab") {
      if (this.free) { this.free = false; return; }
      e.preventDefault();
      if (a !== b || e.shiftKey) this.rows((l) => (e.shiftKey ? l.replace(/^( {1,4}|\t)/, "") : l && "    " + l));
      else this.type(" ".repeat(4 - ((a - v.lastIndexOf("\n", a - 1) - 1) % 4)));
      return;
    }
    if (e.key !== "Shift") this.free = false;
    if ((e.ctrlKey || e.metaKey) && e.key === "/") { e.preventDefault(); const c = this.lang === "python" ? "#" : "//"; const all = this.sel().every((l) => !l.trim() || l.trim().startsWith(c)); this.rows((l) => (!l.trim() ? l : all ? l.replace(c === "#" ? /# ?/ : /\/\/ ?/, "") : l.replace(/^(\s*)/, `$1${c} `))); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter" && a === b) {
      e.preventDefault();
      const ind = /^[ \t]*/.exec(v.slice(v.lastIndexOf("\n", a - 1) + 1, a))[0], open = /[{([:]\s*$/.test(v.slice(0, a)) && (v[a - 1] !== ":" || this.lang === "python" || /\b(case|default)\b/.test(v.slice(v.lastIndexOf("\n", a - 1) + 1, a))), shutter = open && v[a] === "}";
      this.type("\n" + ind + (open ? "    " : "") + (shutter ? "\n" + ind : ""));
      if (shutter) { const p = a + 1 + ind.length + 4; t.setSelectionRange(p, p); }
      return;
    }
    if (e.key === "}" && a === b && /^[ \t]+$/.test(v.slice(v.lastIndexOf("\n", a - 1) + 1, a)) && v[a] !== "}") { e.preventDefault(); const s = v.lastIndexOf("\n", a - 1) + 1; t.setSelectionRange(Math.max(s, a - 4), a); this.type("}"); return; }
    if (a === b && v[a] === e.key && ")]}\"'".includes(e.key)) { e.preventDefault(); t.setSelectionRange(a + 1, a + 1); return; }
    if (PAIR[e.key] && (a !== b || !/[\w"']/.test(v[a] || " ")) && !("\"'".includes(e.key) && a === b && /[\w\\]/.test(v[a - 1] || " "))) { e.preventDefault(); const s = v.slice(a, b); this.type(e.key + s + PAIR[e.key]); t.setSelectionRange(a + 1, a + 1 + s.length); return; }
    if (e.key === "Backspace" && a === b && PAIR[v[a - 1]] && PAIR[v[a - 1]] === v[a]) { e.preventDefault(); t.setSelectionRange(a - 1, a + 1); document.execCommand("delete"); }
  }
  span() { const t = this.ta, v = t.value, s = v.lastIndexOf("\n", t.selectionStart - 1) + 1; let e = v.indexOf("\n", Math.max(t.selectionEnd - (t.selectionEnd > t.selectionStart ? 1 : 0), t.selectionStart)); if (e < 0) e = v.length; return [s, e]; }
  sel() { const [s, e] = this.span(); return this.value.slice(s, e).split("\n"); }
  rows(fn) { const [s, e] = this.span(); const next = this.sel().map(fn).join("\n"); this.ta.setSelectionRange(s, e); this.type(next); this.ta.setSelectionRange(s, s + next.length); }
}
