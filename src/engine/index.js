// Public API of the compiler.
import { parse } from "./parser.js";
import { generate } from "./codegen.js";
import { Machine, Fault } from "./runtime.js";
import { CError } from "./lexer.js";

export { CError, Fault, Machine };

/** Compiles C source. Never throws: problems come back in `errors`. */
export function compile(src, opts = {}) {
  const lines = src.split("\n").length;
  try {
    const unit = generate(parse(src), opts);
    return { ok: true, unit, errors: [], warnings: unit.warnings, lines };
  } catch (e) {
    if (e instanceof CError) return { ok: false, errors: [{ message: e.message, line: e.line || 1, hint: e.hint }], warnings: [], lines };
    return { ok: false, errors: [{ message: "Compiler error: " + e.message, line: 1, hint: "This is a fault in the site's compiler, not in your program. Please report it from the Help page." }], warnings: [], lines, bug: e };
  }
}

/**
 * Runs a program to the end without a screen or keyboard. Used for checking answers.
 * Hands control back to the page every few milliseconds.
 */
export async function judge(src, input = "", { ms = 4000, max = 200000, unit, sync = false } = {}) {
  const c = unit ? { ok: true, unit } : compile(src);
  if (!c.ok) return { ok: false, errors: c.errors, out: "" };
  let out = "";
  let over = false;
  const m = new Machine(c.unit, { out: (s) => { if (s === "\f") { out = ""; return; } out += s; if (out.length > max) over = true; }, seed: 1 });
  m.input = input; m.eof = true;
  const it = m.main();
  const t0 = performance.now();
  let slice = t0;
  try {
    for (;;) {
      const r = it.next();
      if (r.done) return { ok: true, out, code: r.value, notes: m.notes, ms: performance.now() - t0 };
      m.fuel = 20000;
      const now = performance.now();
      if (over) return { ok: false, out: out.slice(0, 2000), fault: { message: "Output limit exceeded", line: m.n, hint: "The program printed without stopping. Look for a loop that never ends." } };
      if (now - t0 > ms) return { ok: false, out, fault: { message: "Time limit exceeded", line: m.n, hint: `Still running after ${ms / 1000} seconds. Look for a loop that never ends.` } };
      if (!sync && now - slice > 12) { await new Promise((k) => setTimeout(k)); slice = performance.now(); }
    }
  } catch (e) {
    if (e instanceof Fault) return { ok: false, out, fault: { message: e.message, line: e.line, hint: e.hint } };
    if (e instanceof RangeError) return { ok: false, out, fault: { message: "Stack overflow", line: m.n, hint: "A function called itself too many times. Check the condition that should stop the recursion." } };
    throw e;
  }
}

/** Answers match when they agree after ignoring spaces at line ends and blank lines at the end. */
export const normal = (s) => s.replace(/\r/g, "").split("\n").map((l) => l.trim().replace(/\s+/g, " ")).filter((l, i, a) => l || i < a.length - 1).join("\n").trim();
