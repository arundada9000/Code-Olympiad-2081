// AST -> JavaScript. Every C function becomes a JS generator over one byte-addressed
// memory, so the host can pause it (input, delay, stepping, time slices) at any point.
import { CError } from "./lexer.js";
import { T, ptr, arr, isInt, isFloat, isNum, isBig, isPtr, isScalar, isStruct, typeName, common, promote } from "./types.js";
import { BUILTINS } from "./builtins.js";

const align = (n, a) => Math.ceil(n / a) * a;
const voidp = ptr(T.void);
const charp = ptr(T.i8);

export const GLOBAL_BASE = 4096;

export function generate({ unit, headers }, { debug = false } = {}) {
  const warnings = [];
  const warn = (msg, line, hint) => { if (!warnings.some((w) => w.message === msg && w.line === line)) warnings.push({ message: msg, line, hint }); };
  const fail = (msg, line, hint) => { throw new CError(msg, line, hint); };

  let dataTop = GLOBAL_BASE;
  const strings = []; // {addr, bytes}
  const strCache = new Map();
  const globals = new Map();
  const funcs = new Map(); // name -> {type, idx, def, line}
  const fnTable = [];
  const globalVars = []; // for the watch window
  const points = [null]; // debug points
  const initCode = [];
  const needHeader = new Set();

  const allocData = (size, al) => { dataTop = align(dataTop, Math.max(al, 1)); const a = dataTop; dataTop += Math.max(size, 1); return a; };
  const strAddr = (bytes) => {
    const key = bytes.join(",");
    if (!strCache.has(key)) { const addr = allocData(bytes.length + 1, 1); strings.push({ addr, bytes }); strCache.set(key, addr); }
    return strCache.get(key);
  };
  const fnIndex = (name) => { const f = funcs.get(name); if (f.idx == null) { f.idx = 16 + fnTable.length; fnTable.push(name); } return f.idx; };

  // ---- current function state
  let fn = null, scopes = [globals], temps = 0, frame = 0, curLine = 0;
  const tmp = () => { const n = `t${temps++}`; fn.temps.push(n); return n; };
  const alloc = (size, al) => { frame = align(frame, Math.max(al, 1)); const o = frame; frame += Math.max(size, 1); return o; };
  const find = (name) => { for (let i = scopes.length - 1; i >= 0; i--) { const v = scopes[i].get(name); if (v) return v; } };

  // ---- loads, stores, conversions
  const HEAP = { i8: ["H8", 0], u8: ["U8", 0], i16: ["H16", 1], u16: ["U16", 1], i32: ["H32", 2], u32: ["U32", 2], i64: ["H64", 3], u64: ["U64", 3], f32: ["F32", 2], f64: ["F64", 3], ptr: ["U32", 2] };
  const cell = (k, a) => { const [h, s] = HEAP[k]; return s ? `${h}[(${a})>>${s}]` : `${h}[${a}]`; };
  const load = (t, lv) => {
    if (t.k === "void") fail("Not an allowed type", curLine, "A void * has to be cast to a real type, like *(int *)p, before you can read it.");
    return lv.direct ? cell(t.k, lv.addr) : `l_${t.k}(${lv.addr})`;
  };
  const store = (t, lv, v) => (lv.direct ? `(${cell(t.k, lv.addr)}=${v})` : `s_${t.k}(${lv.addr},${v})`);

  function conv(js, from, to, line = curLine) {
    if (from.k === to.k && from.k !== "ptr") return js;
    if (to.k === "void") return js;
    if (isPtr(to)) {
      if (isPtr(from)) return js;
      if (isInt(from)) return isBig(from) ? `Number(BigInt.asUintN(32,${js}))` : `((${js})>>>0)`;
      fail("Cannot convert '" + typeName(from) + "' to '" + typeName(to) + "'", line);
    }
    if (isPtr(from)) { if (isFloat(to)) fail("Illegal use of pointer", line); return conv(js, T.u32, to); }
    if (!isNum(from) || !isNum(to)) fail(`Type mismatch: '${typeName(from)}' where '${typeName(to)}' is needed`, line);
    if (isBig(to)) {
      const w = to.k === "i64" ? "asIntN" : "asUintN";
      if (isBig(from)) return `BigInt.${w}(64,${js})`;
      if (isFloat(from)) return `f2b(${js},${to.k === "u64"})`;
      return to.k === "u64" && from.k[0] === "i" ? `BigInt.asUintN(64,BigInt(${js}))` : `BigInt(${js})`;
    }
    if (isFloat(to)) {
      const n = isBig(from) ? `Number(${js})` : js;
      return to.k === "f32" ? `Math.fround(${n})` : n;
    }
    let n = isBig(from) ? `Number(BigInt.asIntN(32,${js}))` : isFloat(from) ? `f2i(${js})` : js;
    const small = { i8: 1, u8: 1, i16: 2, u16: 2 }[from.k];
    switch (to.k) {
      case "i8": return `((${n})<<24>>24)`;
      case "u8": return `((${n})&255)`;
      case "i16": return small === 1 ? n : `((${n})<<16>>16)`;
      case "u16": return `((${n})&65535)`;
      case "i32": return small && !isFloat(from) ? n : `((${n})|0)`;
      case "u32": return `((${n})>>>0)`;
    }
    return n;
  }
  const truth = (e) => (isBig(e.t) ? `(${e.js})!==0n` : `(${e.js})!==0`);

  function checkAssign(from, to, line, isZero) {
    if (isPtr(to) && isNum(from) && !isZero) warn("Nonportable pointer conversion", line, `A ${typeName(from)} value is being stored in a pointer. Did you leave out & ?`);
    else if (isInt(to) && isPtr(from)) warn("Nonportable pointer conversion", line, `An address is being stored in '${typeName(to)}'. Did you mean to use * to read the value?`);
    else if (isPtr(to) && isPtr(from) && to.to.k !== "void" && from.to.k !== "void" && to.to.k !== from.to.k && !(to.to.size === 1 && from.to.size === 1)) warn("Suspicious pointer conversion", line, `'${typeName(from)}' and '${typeName(to)}' point at different kinds of data.`);
  }

  // ---- side effect analysis, used to copy gcc's order of evaluation
  const kids = (e) => (e ? [e.a, e.b, e.c, e.i, e.f, ...(e.args || [])].filter(Boolean) : []);
  const hasSide = (e) => ["pre", "post", "assign", "call"].includes(e.k) || kids(e).some(hasSide);
  const touches = (e, name) => ((e.k === "pre" || e.k === "post" || e.k === "assign") && e.a.k === "id" && e.a.name === name) || kids(e).some((x) => touches(x, name));
  const reads = (e, name) => (e.k === "id" && e.name === name) || kids(e).some((x) => reads(x, name));
  // gcc keeps a plain local in a register, so it is read at the last moment. Globals, statics and
  // anything whose address is taken live in memory and are read in turn.
  const inRegister = (name) => { const v = find(name); return !!v && !v.global && isScalar(v.type) && !fn.taken?.has(name); };
  const lateName = (e) => (e.k === "pre" && e.a.k === "id" && inRegister(e.a.name) ? e.a.name : null);
  function addressTaken(n, set = new Set()) {
    if (!n || typeof n !== "object") return set;
    if (Array.isArray(n)) { for (const x of n) addressTaken(x, set); return set; }
    if (n.k === "un" && n.op === "&" && n.a.k === "id") set.add(n.a.name);
    for (const key in n) if (key !== "type" && typeof n[key] === "object") addressTaken(n[key], set);
    return set;
  }

  // ---- lvalues: { t, addr, direct }
  function lval(e) {
    switch (e.k) {
      case "id": {
        const v = find(e.name);
        if (!v) return undefinedSym(e);
        if (v.vla) return { t: v.type, addr: `U32[(b+${v.off})>>2]`, direct: true, name: e.name };
        return { t: v.type, addr: v.global ? String(v.addr) : `b+${v.off}`, direct: true, name: e.name, konst: v.konst };
      }
      case "un": if (e.op === "*") {
        const a = rv(e.a);
        if (!isPtr(a.t)) fail("Invalid indirection", e.line, `* needs a pointer, but this is '${typeName(a.t)}'.`);
        return { t: a.t.to, addr: a.js, direct: false };
      } break;
      case "idx": {
        let A = e.a, I = e.i;
        let base = ex(A), i;
        if (isNum(base.t) && !isPtr(base.t)) { [A, I] = [I, A]; i = base; base = ex(A); } else i = rv(I);
        if (base.t.k !== "arr" && !isPtr(base.t)) fail("Invalid indirection", e.line, `[ ] needs an array or pointer, but this is '${typeName(base.t)}'.`);
        if (!isInt(i.t)) fail("Array index must be a whole number", e.line);
        const ix = conv(i.js, i.t, T.i32);
        if (base.t.k === "arr") {
          const of = base.t.of;
          const sz = of.k === "arr" && of.n == null && of.vlaSize ? of.vlaSize : of.size;
          const constIn = I.k === "num" && base.t.n != null && I.val >= 0 && I.val < base.t.n;
          const lim = base.t.n ?? base.t.nVar;
          let root = A;
          while (root.k === "idx") root = root.a;
          const name = root.name || "array";
          const idx = constIn || lim == null ? ix : `bx(${ix},${lim},${JSON.stringify(name)})`;
          return { t: of, addr: constIn ? `${base.lv.addr}+${I.val * of.size}` : `${base.lv.addr}+Math.imul(${idx},${sz})`, direct: constIn && base.lv.direct };
        }
        needSize(base.t.to, e.line);
        return { t: base.t.to, addr: `${base.js}+Math.imul(${ix},${base.t.to.size})`, direct: false };
      }
      case "mem": {
        let st, addr, direct = false;
        if (e.arrow) {
          const a = rv(e.a);
          if (!isPtr(a.t) || !isStruct(a.t.to)) fail("Pointer to structure required on left side of ->", e.line, isStruct(a.t) ? "This is the structure itself, so use a dot." : undefined);
          st = a.t.to; addr = a.js;
        } else {
          const a = ex(e.a);
          if (!isStruct(a.t)) fail("Structure required on left side of .", e.line, isPtr(a.t) ? "This is a pointer, so use -> instead of a dot." : undefined);
          st = a.t; addr = a.lv ? a.lv.addr : a.js; direct = !!a.lv?.direct;
        }
        const f = (st.fields || []).find((x) => x.name === e.name);
        if (!f) fail(`'${e.name}' is not a member of '${typeName(st)}'`, e.line, st.fields ? `It has: ${st.fields.map((x) => x.name).join(", ")}.` : "This structure is declared but never defined.");
        return { t: f.type, addr: `${addr}+${f.off}`, direct };
      }
      case "clit": {
        const off = alloc(e.type.size, 8);
        const code = [];
        initInto(e.type, `b+${off}`, e.init, code, e.line);
        return { t: e.type, addr: `(${code.join(",")},b+${off})`, direct: true };
      }
    }
    const r = ex(e);
    if (r.lv) return r.lv;
    if (isStruct(r.t)) return { t: r.t, addr: r.js, direct: false };
    fail("Lvalue required", e.line, "The left side of this must be something that can hold a value, like a variable or array element.");
  }
  function needSize(t, line) { if ((t.k === "struct" && !t.done)) fail(`Undefined structure '${t.tag}'`, line); }
  function undefinedSym(e) {
    const names = [...scopes.flatMap((s) => [...s.keys()]), ...funcs.keys()];
    const near = nearest(e.name, names);
    fail(`Undefined symbol '${e.name}'`, e.line, near ? `Did you mean '${near}'?` : `Declare it first, for example: int ${e.name};`);
  }

  // ---- rvalues. ex() keeps arrays and functions as they are, rv() decays them.
  function rv(e) {
    const r = ex(e);
    if (r.t.k === "arr") return { t: ptr(r.t.of), js: `(${r.lv.addr})` };
    if (r.t.k === "func") return { t: ptr(r.t), js: r.js };
    return r;
  }
  function fromLv(lv) {
    if (lv.t.k === "arr" || lv.t.k === "struct") return { t: lv.t, js: lv.addr, lv };
    return { t: lv.t, js: load(lv.t, lv), lv };
  }

  function ex(e) {
    curLine = e.line;
    switch (e.k) {
      case "num": return { t: e.type, js: isBig(e.type) ? `${BigInt(e.val)}n` : Object.is(e.val, -0) ? "0" : e.val < 0 ? `(${e.val})` : String(e.val), num: e.val };
      case "str": { const a = strAddr(e.bytes); return { t: arr(T.i8, e.bytes.length + 1), js: String(a), lv: { t: arr(T.i8, e.bytes.length + 1), addr: String(a), direct: true } }; }
      case "id": {
        if (!find(e.name)) {
          if (funcs.has(e.name)) return { t: funcs.get(e.name).type, js: String(fnIndex(e.name)), fname: e.name };
          if (e.name in BUILTINS) fail(`'${e.name}' is a function`, e.line, `Call it with brackets: ${e.name}(...).`);
          undefinedSym(e);
        }
        return fromLv(lval(e));
      }
      case "idx": case "mem": case "clit": return fromLv(lval(e));
      case "comma": {
        const a = ex(e.a), b = rv(e.b);
        return { t: b.t, js: `(${a.js},${b.js})` };
      }
      case "sizeof": {
        let t = e.type;
        if (!t) {
          const save = [frame, fn?.temps.length];
          const r = ex(e.a); t = r.t;
          if (e.a.k === "id" && t.wasArr) warn("sizeof on an array parameter", e.line, `Inside a function '${e.a.name}' is a pointer, so this gives 8. Pass the length as another parameter.`);
          frame = save[0];
          if (t.k === "arr" && t.n == null && t.nVar) return { t: T.u32, js: `((${t.nVar}*${t.of.size})>>>0)` };
        }
        needSize(t, e.line);
        return { t: T.u32, js: String(t.size), num: t.size };
      }
      case "cast": {
        const a = rv(e.a);
        if (e.type.k === "void") return { t: T.void, js: a.js };
        if (isStruct(e.type) || isStruct(a.t)) { if (isStruct(a.t) && a.t === e.type) return a; fail("Cast syntax error", e.line, "A structure can't be cast to another type."); }
        return { t: e.type, js: conv(a.js, a.t, e.type) };
      }
      case "un": return unary(e);
      case "pre": return incdec(e, false);
      case "post": return incdec(e, true);
      case "assign": return assign(e);
      case "cond": {
        const c = cond(e.c);
        let a = rv(e.a), b = rv(e.b);
        if (isNum(a.t) && isNum(b.t)) { const t = common(a.t, b.t); return { t, js: `(${c}?${conv(a.js, a.t, t)}:${conv(b.js, b.t, t)})` }; }
        const t = isPtr(a.t) ? a.t : b.t;
        if (isStruct(t) || t.k === "void") return { t, js: `(${c}?${a.js}:${b.js})` };
        return { t, js: `(${c}?${conv(a.js, a.t, t)}:${conv(b.js, b.t, t)})` };
      }
      case "bin": return binary(e);
      case "call": return call(e);
      case "init": fail("Expression syntax", e.line, "A { } list only works when the variable is declared.");
    }
    fail("Expression syntax", e.line);
  }

  /** Compiles to a JS boolean. */
  function cond(e) {
    if (e.k === "assign" && e.op === "=" && !e.paren) warn("Possibly incorrect assignment", e.line, "This is =, which stores a value. To compare, use ==.");
    if (e.k === "bin" && (e.op === "&&" || e.op === "||")) return `(${cond(e.a)}${e.op}${cond(e.b)})`;
    if (e.k === "un" && e.op === "!") return `!(${cond(e.a)})`;
    const r = rv(e);
    if (r.bool) return r.bool;
    if (!isScalar(r.t)) fail("Expression syntax", e.line, r.t.k === "void" ? "This function returns nothing, so it can't be tested." : undefined);
    return `(${truth(r)})`;
  }

  function unary(e) {
    const { op } = e;
    if (op === "*") { const d = fixFuncDeref(e); return d.fnp ? { t: d.t, js: d.addr } : fromLv(d); }
    if (op === "&") {
      const x = ex(e.a);
      if (x.t.k === "func") return { t: ptr(x.t), js: x.js };
      if (!x.lv) fail("Must take address of a memory location", e.line, "& only works on variables and array elements.");
      return { t: ptr(x.t), js: `(${x.lv.addr})` };
    }
    if (op === "!") { const b = `!(${cond(e.a)})`; return { t: T.i32, js: `(${b}?1:0)`, bool: b }; }
    const a = rv(e.a);
    if (!isNum(a.t) || (op === "~" && isFloat(a.t))) fail("Illegal use of " + (isPtr(a.t) ? "pointer" : typeName(a.t)), e.line);
    const t = promote(a.t), v = conv(a.js, a.t, t);
    if (op === "+") return { t, js: v };
    if (isFloat(t)) return { t, js: `(-${v})` };
    if (isBig(t)) return { t, js: `BigInt.${t.k === "i64" ? "asIntN" : "asUintN"}(64,${op}${v})` };
    return { t, js: op === "-" ? (t.k === "u32" ? `((-${v})>>>0)` : `((-${v})|0)`) : t.k === "u32" ? `((~${v})>>>0)` : `(~${v})` };
  }
  function fixFuncDeref(e) {
    const a = rv(e.a);
    if (isPtr(a.t) && a.t.to.k === "func") return { t: a.t, addr: a.js, direct: true, fnp: true };
    if (!isPtr(a.t)) fail("Invalid indirection", e.line, `* needs a pointer, but this is '${typeName(a.t)}'.`);
    needSize(a.t.to, e.line);
    return { t: a.t.to, addr: a.js, direct: false };
  }

  function arith(op, a, b, line) {
    // a, b: {t, js}
    if (isPtr(a.t) || isPtr(b.t)) {
      if (op === "+" || op === "-") {
        if (isPtr(a.t) && isPtr(b.t)) { if (op === "+") fail("Invalid pointer addition", line, "Two addresses can be subtracted but not added."); return { t: T.i32, js: `(((${a.js})-(${b.js}))/${a.t.to.size}|0)` }; }
        if (op === "-" && isPtr(b.t)) fail("Invalid pointer subtraction", line);
        const [p, i] = isPtr(a.t) ? [a, b] : [b, a];
        if (!isInt(i.t)) fail("Illegal use of floating point", line);
        return { t: p.t, js: `((${p.js}${op}Math.imul(${conv(i.js, i.t, T.i32)},${p.t.to.size}))>>>0)` };
      }
      fail("Illegal use of pointer", line, `'${op}' doesn't work on addresses. Use * to get the value first.`);
    }
    if (!isNum(a.t) || !isNum(b.t)) fail(a.t.k === "void" || b.t.k === "void" ? "Not an allowed type" : "Illegal structure operation", line, a.t.k === "void" || b.t.k === "void" ? "One side is a void function, which gives back no value." : undefined);
    if (op === "<<" || op === ">>") {
      if (isFloat(a.t) || isFloat(b.t)) fail("Illegal use of floating point", line);
      const t = promote(a.t), x = conv(a.js, a.t, t);
      if (isBig(t)) return { t, js: `BigInt.${t.k === "i64" ? "asIntN" : "asUintN"}(64,(${x})${op}(${conv(b.js, b.t, T.i64)}&63n))` };
      const s = conv(b.js, b.t, T.i32);
      if (t.k === "u32") return { t, js: op === ">>" ? `((${x})>>>(${s}))` : `(((${x})<<(${s}))>>>0)` };
      return { t, js: `((${x})${op}(${s}))` };
    }
    const t = common(a.t, b.t), x = conv(a.js, a.t, t), y = conv(b.js, b.t, t);
    if (isFloat(t)) {
      if ("%&|^".includes(op)) fail("Illegal use of floating point", line, op === "%" ? "% only works on whole numbers. For decimals use fmod(a, b)." : undefined);
      const r = `(${x}${op}${y})`;
      return { t, js: t.k === "f32" ? `Math.fround${r}` : r };
    }
    if (isBig(t)) {
      const w = t.k === "i64" ? "asIntN" : "asUintN";
      if (op === "/" || op === "%") return { t, js: `BigInt.${w}(64,(${x})${op}nz(${y}))` };
      return { t, js: `BigInt.${w}(64,(${x})${op}(${y}))` };
    }
    const u = t.k === "u32" ? ">>>0" : "|0";
    if (op === "*") return { t, js: t.k === "u32" ? `(Math.imul(${x},${y})>>>0)` : `Math.imul(${x},${y})` };
    if (op === "/" || op === "%") return { t, js: `(((${x})${op}nz(${y}))${u})` };
    if ("&|^".includes(op)) return { t, js: t.k === "u32" ? `(((${x})${op}(${y}))>>>0)` : `((${x})${op}(${y}))` };
    return { t, js: `((${x}${op}${y.startsWith("-") ? `(${y})` : y})${u})` };
  }

  function binary(e) {
    const { op } = e;
    if (op === "&&" || op === "||") { const b = cond(e); return { t: T.i32, js: `(${b}?1:0)`, bool: b }; }
    let a, b, pre = "";
    const ln = lateName(e.a);
    if (ln && touches(e.b, ln)) {
      // gcc reads ++x only after the right-hand side has run
      warn("Order of evaluation is not defined here", e.line, `'${ln}' changes twice in one expression. Different compilers can give different answers.`);
      const p = ex(e.a), t2 = tmp();
      b = rv(e.b);
      pre = `${p.js},${t2}=${b.js},`;
      b = { t: b.t, js: t2 };
      a = fromLv(lval(e.a.a));
    } else {
      a = rv(e.a); b = rv(e.b);
      const sb = e.b.k === "post" || e.b.k === "pre" ? e.b.a : null;
      if (sb?.k === "id" && reads(e.a, sb.name)) warn("Order of evaluation is not defined here", e.line, `'${sb.name}' is read and changed in one expression. Different compilers can give different answers.`);
    }
    if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
      const J = op === "==" ? "===" : op === "!=" ? "!==" : op;
      let x, y;
      if (isNum(a.t) && isNum(b.t)) {
        const t = common(a.t, b.t);
        if (t.k === "u32" && (a.t.k === "i32" || b.t.k === "i32") && a.num == null && b.num == null && "<><=>=".includes(op)) warn("Comparing signed and unsigned values", e.line, "A negative number turns into a huge positive one here.");
        x = conv(a.js, a.t, t); y = conv(b.js, b.t, t);
      } else if (isPtr(a.t) || isPtr(b.t)) { x = conv(a.js, a.t, voidp); y = conv(b.js, b.t, voidp); if ((isNum(a.t) && a.num !== 0) || (isNum(b.t) && b.num !== 0)) warn("Nonportable pointer comparison", e.line, "An address is being compared with a number."); if (isPtr(a.t) && isPtr(b.t) && a.t.to.k === "i8" && (e.a.k === "str" || e.b.k === "str")) warn("Comparing addresses, not text", e.line, "To compare strings use strcmp(a, b) == 0."); }
      else fail("Illegal structure operation", e.line, "Structures can't be compared directly. Compare their members.");
      const r = `(${x}${J}${y})`;
      return { t: T.i32, js: `(${pre}${r}?1:0)`, bool: pre ? `(${pre}${r})` : r };
    }
    if ((op === "/" || op === "%") && b.num === 0 && !isFloat(a.t) && !isFloat(b.t)) warn("Division by zero", e.line);
    const r = arith(op, a, b, e.line);
    return pre ? { t: r.t, js: `(${pre}${r.js})` } : r;
  }

  function incdec(e, post) {
    const lv = lval(e.a);
    if (!isScalar(lv.t)) fail("Lvalue required", e.line, lv.t.k === "arr" ? "An array name can't move. Copy it into a pointer first." : undefined);
    if (lv.konst) fail("Cannot modify a const object", e.line);
    const op = e.op[0];
    let set = "", l2 = lv;
    if (!lv.direct) { const t = tmp(); set = `${t}=${lv.addr},`; l2 = { ...lv, addr: t }; }
    const one = { t: T.i32, js: "1", num: 1 };
    const next = (src) => { const r = arith(op, { t: lv.t, js: src }, one, e.line); return conv(r.js, r.t, lv.t); };
    if (!post || e.void) { const s = store(lv.t, l2, next(load(lv.t, l2))); return { t: lv.t, js: `(${set}${s})` }; }
    const o = tmp();
    return { t: lv.t, js: `(${set}${o}=${load(lv.t, l2)},${store(lv.t, l2, next(o))},${o})` };
  }

  function assign(e) {
    const lv = lval(e.a);
    if (lv.t.k === "arr") fail("Lvalue required", e.line, isText(e.b) ? `Text can't be assigned to an array with =. Use strcpy(${lv.name || "name"}, "...").` : "An array can't be assigned as a whole. Copy it element by element.");
    if (lv.konst) fail("Cannot modify a const object", e.line, `'${lv.name}' was declared const.`);
    if (e.op === "=") {
      const r = rv(e.b);
      if (isStruct(lv.t)) {
        if (!isStruct(r.t) || (r.t !== lv.t && r.t.tag !== lv.t.tag)) fail("Type mismatch in assignment", e.line);
        return { t: lv.t, js: `mcpy(${lv.addr},${r.js},${lv.t.size})` };
      }
      if (r.t.k === "void") fail("Not an allowed type", e.line, "This function is void, so it gives back no value to store.");
      if (isStruct(r.t)) fail("Type mismatch in assignment", e.line);
      checkAssign(r.t, lv.t, e.line, r.num === 0);
      return { t: lv.t, js: store(lv.t, lv, conv(r.js, r.t, lv.t)) };
    }
    if (!isScalar(lv.t)) fail("Illegal structure operation", e.line);
    let set = "", l2 = lv;
    if (!lv.direct) { const t = tmp(); set = `${t}=${lv.addr},`; l2 = { ...lv, addr: t }; }
    const r = rv(e.b);
    const v = arith(e.op.slice(0, -1), { t: lv.t, js: load(lv.t, l2) }, r, e.line);
    return { t: lv.t, js: `(${set}${store(lv.t, l2, conv(v.js, v.t, lv.t))})` };
  }
  const isText = (e) => e.k === "str";

  // ---- calls
  function call(e) {
    const name = e.f.k === "id" && !find(e.f.name) ? e.f.name : null;
    if (name && !funcs.has(name) && name in BUILTINS) return builtin(name, e);
    let ft, target;
    if (name) {
      const f = funcs.get(name);
      if (!f) {
        const near = nearest(name, [...funcs.keys(), ...Object.keys(BUILTINS)]);
        fail(`Call to undefined function '${name}'`, e.line, near ? `Did you mean '${near}'? C treats capital and small letters as different.` : "No function with this name exists in your program or the standard library here.");
      }
      if (!f.def) fail(`Linker Error: Undefined symbol _${name}`, e.line, "This function is declared but its body { } was never written.");
      if (f.def.line > e.line && !(f.protoLine <= e.line)) warn(`Call to function '${name}' with no prototype`, e.line, `'${name}' is written further down. Put it above main, or add its first line with a ; at the top.`);
      ft = f.type; target = `f_${name}`;
    } else {
      const r = rv(e.f);
      if (!isPtr(r.t) || r.t.to.k !== "func") fail("Call of nonfunction", e.line, "Only functions can be followed by (...).");
      ft = r.t.to; target = `fp(${r.js})`;
    }
    const want = ft.params.length, got = e.args.length;
    if (!ft.old && got < want) fail(`Too few parameters in call to '${name || "function"}'`, e.line, `It takes ${want} and was given ${got}.`);
    if (!ft.old && got > want && !ft.variadic) fail(`Extra parameter in call to '${name || "function"}'`, e.line, `It takes ${want} and was given ${got}.`);
    const { pre, vals } = args(e, (r, i) => {
      const t = ft.params[i];
      if (!t) return r.js;
      if (isStruct(t)) { if (!isStruct(r.t)) fail(`Type mismatch in parameter ${i + 1} in call to '${name}'`, e.line); return r.js; }
      if (isStruct(r.t) || r.t.k === "void") fail(`Type mismatch in parameter ${i + 1} in call to '${name}'`, e.line, `It needs '${typeName(t)}' but this is '${typeName(r.t)}'.`);
      checkAssign(r.t, t, e.line, r.num === 0);
      return conv(r.js, r.t, t);
    });
    let js = `(${pre}yield*${target}(${vals.join(",")}))`;
    if (isStruct(ft.ret)) { const o = alloc(ft.ret.size, 8); js = `mcpy(b+${o},${js},${ft.ret.size})`; }
    return { t: ft.ret, js };
  }

  /** Arguments with side effects run right to left, the way gcc and Turbo C do it. */
  function args(e, fit) {
    const list = e.args;
    const side = list.map(hasSide);
    if (side.filter(Boolean).length === 0 || list.length < 2 || (side.filter(Boolean).length === 1 && !clash(list, side.indexOf(true)))) {
      return { pre: "", vals: list.map((a, i) => fit(rv(a), i)) };
    }
    const names = new Set();
    list.forEach((a) => { const walk = (x) => { if (["pre", "post", "assign"].includes(x.k) && x.a.k === "id") { if (names.has(x.a.name)) warn("Order of evaluation is not defined here", e.line, `'${x.a.name}' changes more than once in one call. gcc works from the last value back to the first.`); names.add(x.a.name); } kids(x).forEach(walk); }; walk(a); });
    const pre = [], vals = [];
    for (let i = list.length - 1; i >= 0; i--) {
      const a = list[i];
      const late = a.k === "pre" ? a.a : a.k === "assign" ? a.a : a;
      if (late.k === "id" && inRegister(late.name)) {
        if (a !== late) pre.push(ex(a).js);
        vals[i] = fit(rv(late), i); // plain variables are read last
      } else { const v = fit(rv(a), i); if (/^-?\d+$/.test(v)) vals[i] = v; else { const t = tmp(); pre.push(`${t}=${v}`); vals[i] = t; } }
    }
    return { pre: pre.length ? pre.join(",") + "," : "", vals };
  }
  const clash = (list, k) => { const ns = []; const walk = (x) => { if (["pre", "post", "assign"].includes(x.k) && x.a.k === "id") ns.push(x.a.name); kids(x).forEach(walk); }; walk(list[k]); return list.some((a, i) => i !== k && ns.some((n) => reads(a, n))); };

  function builtin(name, e) {
    const B = BUILTINS[name];
    if (B.h && !headers.has(B.h) && !(B.alt && headers.has(B.alt))) needHeader.add(`${name}|${B.h}|${e.line}`);
    const fixed = B.args.length, got = e.args.length;
    if (got < fixed) fail(`Too few parameters in call to '${name}'`, e.line, `It takes ${fixed}${B.va ? " or more" : ""} and was given ${got}.`);
    if (got > fixed && !B.va) fail(`Extra parameter in call to '${name}'`, e.line, `It takes ${fixed} and was given ${got}.`);
    let tags = "";
    const { pre, vals } = args(e, (r, i) => {
      if (r.t.k === "void") fail("Not an allowed type", e.line, "This function returns nothing, so its result can't be passed on.");
      if (i < fixed) {
        const t = B.args[i];
        if (t === "any") return r.js;
        if (isStruct(r.t)) fail(`Type mismatch in parameter ${i + 1} in call to '${name}'`, e.line);
        if (t.k === "ptr" && t.to.k === "i8" && isNum(r.t) && r.num !== 0) fail(`Type mismatch in parameter ${i + 1} in call to '${name}'`, e.line, `${name} needs text here${r.num != null ? ", so use double quotes" : ", not a single character or number"}.`);
        checkAssign(r.t, t, e.line, r.num === 0);
        return conv(r.js, r.t, t);
      }
      if (isStruct(r.t)) fail(`Type mismatch in parameter ${i + 1} in call to '${name}'`, e.line, "Pass the structure's members one by one.");
      tags = (isFloat(r.t) ? "f" : isBig(r.t) ? "l" : isPtr(r.t) ? (r.t.to.k === "i8" || r.t.to.k === "u8" ? "s" : "p") : r.t.k[0] === "u" ? "u" : "i") + tags;
      return r.js;
    });
    if (B.va) {
      // tags arrive in evaluation order, so recompute them by position
      tags = e.args.slice(fixed).map((a) => tagOf(a)).join("");
      if (e.args[fixed - 1]?.k === "str") checkFormat(name, e, String.fromCharCode(...e.args[fixed - 1].bytes), tags, fixed);
    }
    const a = vals.slice(0, fixed);
    if (B.va) a.push(`[${vals.slice(fixed).join(",")}]`, JSON.stringify(tags));
    const inner = B.gen ? `(yield*$.${name}(${a.join(",")}))` : `$.${name}(${a.join(",")})`;
    return { t: B.ret, js: pre ? `(${pre}${inner})` : inner };
  }
  function tagOf(a) {
    const save = [frame, temps, warnings.length];
    const t = rv(a).t;
    frame = save[0]; warnings.length = save[2];
    return isFloat(t) ? "f" : isBig(t) ? "l" : isPtr(t) ? (t.to.size === 1 && t.to.k !== "void" ? "s" : "p") : t.k[0] === "u" ? "u" : "i";
  }
  function checkFormat(name, e, fmt, tags, fixed) {
    const scan = name.includes("scanf");
    const specs = [...fmt.matchAll(/%(?:%|[-+ #0]*(\*|\d+)?(?:\.(\*|\d+))?(hh|h|ll|l|L|z|I64)?([a-zA-Z]|\[\^?\]?[^\]]*\]))/g)].filter((m) => m[0] !== "%%");
    let i = 0;
    for (const m of specs) {
      if (scan && m[1] === "*") continue;
      if (!scan && m[1] === "*") i++;
      const c = m[4][0], t = tags[i], arg = e.args[fixed + i];
      i++;
      if (!t) continue;
      if (scan) {
        if (t !== "p" && t !== "s") warn(`'${m[0]}' needs an address`, e.line, `Write & before the variable: &${arg.k === "id" ? arg.name : "x"}.`);
        continue;
      }
      if ("dioxXuc".includes(c) && t === "f") warn(`'${m[0]}' was given a decimal value`, e.line, "Use %f for float and double.");
      else if ("fFeEgG".includes(c) && t !== "f") warn(`'${m[0]}' was given a whole number`, e.line, "Use %d for int, or make the value a double.");
      else if (c === "s" && t !== "s" && t !== "p") warn("'%s' was given a number", e.line, "%s prints text. Use %d for int or %c for one character.");
      else if ("di".includes(c) && t === "s") warn(`'${m[0]}' was given text`, e.line, "Use %s for strings.");
    }
    if (i > tags.length) warn(`${name} has more % codes than values`, e.line, `The format asks for ${i} and ${tags.length} ${tags.length === 1 ? "was" : "were"} given.`);
    else if (i < tags.length) warn(`${name} has more values than % codes`, e.line, `The format uses ${i} and ${tags.length} were given.`);
  }

  // ---- initialisers
  function initInto(t, addr, init, code, line) {
    if (t.k === "arr") {
      if (init.k === "str" && t.of.size === 1) {
        if (t.n != null && init.bytes.length > t.n) fail("Too many initializers", line, `The text is ${init.bytes.length} characters and the array holds ${t.n}.`);
        code.push(`zero(${addr},${t.size})`, `mcpy(${addr},${strAddr(init.bytes)},${Math.min(init.bytes.length + 1, t.n)})`);
        return;
      }
      if (init.k !== "init") fail("Declaration needs { } around array values", line, "Write it like int a[3] = {1, 2, 3};");
      code.push(`zero(${addr},${t.size})`);
      fill(t, addr, { items: init.items, i: 0 }, code, true);
      return;
    }
    if (isStruct(t)) {
      if (init.k === "init") { code.push(`zero(${addr},${t.size})`); fill(t, addr, { items: init.items, i: 0 }, code, true); return; }
      const r = rv(init);
      if (!isStruct(r.t)) fail("Type mismatch in assignment", line, "Give a structure its values in { }.");
      code.push(`mcpy(${addr},${r.js},${t.size})`);
      return;
    }
    if (init.k === "init") { if (init.items.length > 1) fail("Too many initializers", line); if (!init.items.length) { code.push(store(t, { addr, direct: true }, conv("0", T.i32, t))); return; } init = init.items[0].v; }
    const r = rv(init);
    if (r.t.k === "void") fail("Not an allowed type", line, "This function is void, so it gives back no value to store.");
    if (isStruct(r.t)) fail("Type mismatch in assignment", line);
    checkAssign(r.t, t, line, r.num === 0);
    code.push(store(t, { addr, direct: true }, conv(r.js, r.t, t)));
  }
  function fill(t, addr, cur, code, top) {
    const n = t.k === "arr" ? t.n : t.union ? 1 : t.fields.length;
    let pos = 0;
    while (cur.i < cur.items.length) {
      const it = cur.items[cur.i];
      if (it.path && top) {
        const s = it.path[0];
        pos = s.field ? t.fields.findIndex((f) => f.name === s.field) : s.index;
        if (pos < 0) fail(`'${s.field}' is not a member of '${typeName(t)}'`, it.line);
      } else if (it.path) return;
      if (pos >= n) { if (top) fail("Too many initializers", it.line, `There is room for ${n}.`); return; }
      const et = t.k === "arr" ? t.of : t.fields[pos].type;
      const ea = `${addr}+${t.k === "arr" ? pos * et.size : t.fields[pos].off}`;
      const agg = et.k === "arr" || isStruct(et);
      if (agg && it.v.k !== "init" && !(it.v.k === "str" && et.k === "arr" && et.of.size === 1) && !(isStruct(et) && isStructExpr(it.v))) fill(et, ea, cur, code, false);
      else { cur.i++; if (it.v.k === "init" && agg) fill(et, ea, { items: it.v.items, i: 0 }, code, true); else { const c = []; initInto(et, ea, it.v, c, it.line); code.push(...c); } }
      pos++;
    }
  }
  const isStructExpr = (e) => { if (e.k === "num" || e.k === "str") return false; const s = [frame, warnings.length]; const t = ex(e).t; frame = s[0]; warnings.length = s[1]; return isStruct(t); };
  function countInit(t, init) {
    // size of an array declared with []
    if (init.k === "str") return init.bytes.length + 1;
    if (init.k !== "init") return null;
    let max = 0, pos = 0;
    const flat = t.of.k === "arr" || isStruct(t.of) ? leafs(t.of) : 1;
    let loose = 0;
    for (const it of init.items) {
      if (it.path) pos = it.path[0].index;
      if (it.v.k === "init" || it.v.k === "str" || flat === 1) { pos++; } else if (++loose % flat === 1 || flat === 1) pos++;
      max = Math.max(max, pos);
    }
    return max;
  }
  const leafs = (t) => (t.k === "arr" ? t.n * leafs(t.of) : isStruct(t) ? t.fields.reduce((s, f) => s + leafs(f.type), 0) : 1);

  // ---- statements
  const ind = () => "  ".repeat(depth);
  let depth = 0;
  const point = (line, extra) => {
    if (!debug) return "";
    const vars = [];
    const seen = new Set();
    for (let i = scopes.length - 1; i > 0; i--) for (const [n, v] of [...scopes[i]].reverse()) { if (seen.has(n)) continue; seen.add(n); if (v.type) vars.push(v); }
    points.push({ line, fn: fn.name, vars: vars.reverse(), ...extra });
    return `yield ${points.length - 1};`;
  };
  const mark = (line) => `$.n=${line};`;

  function stmt(s) {
    curLine = s.line;
    switch (s.k) {
      case "block": {
        scopes.push(new Map());
        depth++;
        const outerVla = fn.vla; fn.vla = false;
        const body = s.body.map(stmt).join("");
        const vla = fn.vla; fn.vla = outerVla;
        depth--;
        scopes.pop();
        if (!vla) return `${ind()}{\n${body}${ind()}}\n`;
        const k = tmp();
        return `${ind()}{${k}=$.sp;\n${body}${ind()}$.sp=${k};}\n`;
      }
      case "empty": return `${ind()};\n`;
      case "decl": return declare(s);
      case "expr": {
        if (s.e.k === "post") s.e.void = true;
        const d = `${mark(s.line)}${point(s.line)}`;
        if (["bin", "id", "num"].includes(s.e.k) && !hasSide(s.e)) warn("Code has no effect", s.line, s.e.k === "bin" && s.e.op === "==" ? "This is ==, which compares. To store a value, use =." : s.e.k === "id" && funcs.has(s.e.name) ? `To run it, write ${s.e.name}();` : "The result of this line is thrown away.");
        return `${ind()}${d}${ex(s.e).js};\n`;
      }
      case "if": {
        const d = `${mark(s.line)}${point(s.line)}`;
        if (s.a.k === "empty") warn("Empty if body", s.line, "There is a ; right after if (...), so the if controls nothing.");
        return `${ind()}${d}if(${cond(s.c)}){\n${body(s.a)}${ind()}}${s.b ? `else{\n${body(s.b)}${ind()}}` : ""}\n`;
      }
      case "while": {
        const d = `${mark(s.line)}`;
        const p = debug ? `(${point(s.line).replace(";", "")},true)&&` : "";
        if (s.body.k === "empty" && !hasSide(s.c)) warn("Empty loop body", s.line, "There is a ; right after while (...). The loop will spin forever or do nothing.");
        return `${ind()}${d}while(${p}${cond(s.c)}){if(--$.fuel<0)yield 0;\n${body(s.body, true)}${ind()}${mark(s.line)}}\n`;
      }
      case "do": {
        const b = body(s.body, true);
        const c = debug ? `(${mark(s.cl).slice(0, -1)},${point(s.cl).replace(";", "")},true)&&` : "";
        return `${ind()}do{if(--$.fuel<0)yield 0;\n${b}${ind()}}while(${c}${cond(s.c)});\n`;
      }
      case "for": {
        scopes.push(new Map());
        const init = s.init ? stmt(s.init) : "";
        const pt = debug ? `(${mark(s.line).slice(0, -1)},${point(s.line).replace(";", "")},true)&&` : "";
        const c = s.c ? cond(s.c) : "true";
        if (s.u?.k === "post") s.u.void = true;
        if (s.body.k === "empty" && s.c && !hasSide(s.c) && s.u && !["assign", "comma"].includes(s.u.k)) warn("Empty loop body", s.line, "There is a ; right after for (...), so the loop repeats nothing.");
        const b = body(s.body, true);
        const u = s.u ? ex(s.u).js : "";
        scopes.pop();
        return `${ind()}${mark(s.line)}\n${init}${ind()}for(;${pt}${c};${u}){if(--$.fuel<0)yield 0;\n${b}${ind()}}\n`;
      }
      case "switch": {
        const d = `${mark(s.line)}${point(s.line)}`;
        const v = rv(s.c);
        if (!isInt(v.t)) fail("Switch selection expression must be of integral type", s.line, "switch works on int and char. Use if / else if for text or decimals.");
        fn.switches.push(new Set());
        const list = s.body.k === "block" ? s.body.body : [s.body];
        scopes.push(new Map()); depth++;
        // anything before the first case can declare names but never runs
        let live = false;
        const b = list.map((x) => { live ||= x.k === "case" || x.k === "default"; const js = stmt(x); return live ? js : ""; }).join("");
        depth--; scopes.pop(); fn.switches.pop();
        return `${ind()}${d}switch(${conv(v.js, v.t, T.i32)}){\n${b}${ind()}}\n`;
      }
      case "case": {
        const set = fn.switches.at(-1);
        if (!set) fail("Case outside of switch", s.line);
        if (set.has(s.v)) fail("Duplicate case", s.line, `case ${s.v} appears twice.`);
        set.add(s.v);
        return `${ind()}case ${s.v | 0}:\n`;
      }
      case "default": if (!fn.switches.length) fail("Default outside of switch", s.line); return `${ind()}default:\n`;
      case "break": if (!fn.loops && !fn.switches.length) fail("Misplaced break", s.line, "break only works inside a loop or switch."); return `${ind()}${mark(s.line)}${point(s.line)}break;\n`;
      case "continue": if (!fn.loops) fail("Misplaced continue", s.line, "continue only works inside a loop."); return `${ind()}${mark(s.line)}${point(s.line)}continue;\n`;
      case "return": {
        const d = `${mark(s.line)}${point(s.line)}`;
        const rt = fn.type.ret;
        fn.returns = true;
        if (!s.e) { if (rt.k !== "void" && fn.name !== "main") warn("Return value missing", s.line, `'${fn.name}' promises to return ${typeName(rt)}.`); return `${ind()}${d}{$.sp=b+FRAME;${debug ? "$.fs.pop();" : ""}return 0;}\n`; }
        const r = rv(s.e);
        if (rt.k === "void") { if (r.t.k !== "void") fail(`'${fn.name}' must not return a value`, s.line, "It is declared void. Change void to the type you want to return."); return `${ind()}${d}${r.js};$.sp=b+FRAME;${debug ? "$.fs.pop();" : ""}return 0;\n`; }
        if (r.t.k === "void") fail("Not an allowed type", s.line);
        if (isPtr(rt) && s.e.k === "id" && find(s.e.name)?.type.k === "arr" && !find(s.e.name).global) warn("Returning the address of a local array", s.line, `'${s.e.name}' disappears when '${fn.name}' ends. Make it static, or pass an array in.`);
        const js = isStruct(rt) ? r.js : (checkAssign(r.t, rt, s.line, r.num === 0), conv(r.js, r.t, rt));
        return `${ind()}${d}{const r=${js};$.sp=b+FRAME;${debug ? "$.fs.pop();" : ""}return r;}\n`;
      }
    }
    fail("Statement syntax", s.line);
  }
  function body(s, loop) {
    if (loop) fn.loops++;
    depth++;
    const r = stmt(s);
    depth--;
    if (loop) fn.loops--;
    return r;
  }

  function declare(s) {
    let out = `${ind()}${mark(s.line)}`;
    const code = [];
    for (const d of s.decls) {
      if (d.type.k === "func") { registerFn(d.name, d.type, null, d.line, d.params); continue; }
      if (scopes.at(-1).has(d.name)) fail(`Multiple declaration for '${d.name}'`, d.line, `'${d.name}' already exists in this block. Drop the type to reuse it.`);
      let t = d.type;
      if (t.k === "arr" && t.vla) {
        if (d.init) fail("A variable-length array can't have initial values", d.line);
        const n = rv(t.vla);
        const nv = `v${temps++}`; fn.temps.push(nv);
        const off = alloc(8, 8);
        t = { ...t, nVar: nv };
        fn.vla = true;
        scopes.at(-1).set(d.name, { name: d.name, type: t, off, vla: true, line: d.line });
        code.push(`${nv}=${conv(n.js, n.t, T.i32)}`, `U32[(b+${off})>>2]=valloc(${nv},${t.of.size})`);
        continue;
      }
      if (t.k === "arr" && t.n == null) {
        const n = d.init ? countInit(t, d.init) : null;
        if (n == null) fail(`Size of '${d.name}' is unknown or zero`, d.line, "Give the array a size, like a[10], or a list of values.");
        t = arr(t.of, n);
      }
      needSize(t, d.line);
      if (d.storage === "static") {
        const v = { name: d.name, type: t, addr: allocData(t.size, t.align), global: true, static: true, line: d.line };
        scopes.at(-1).set(d.name, v);
        if (d.init) { const c = []; const keep = fn; initInto(t, String(v.addr), d.init, c, d.line); fn = keep; initCode.push(...c.map((x) => ({ js: x, line: d.line }))); }
        continue;
      }
      if (d.storage === "extern") { scopes.at(-1).set(d.name, globals.get(d.name) || fail(`Undefined symbol '${d.name}'`, d.line)); continue; }
      const off = alloc(t.size, t.align);
      const v = { name: d.name, type: t, off, line: d.line, konst: d.konst && !isPtr(t) };
      if (d.init) {
        const c = [];
        scopes.at(-1).set(d.name, v);
        initInto(t, `b+${off}`, d.init, c, d.line);
        code.push(...c);
      } else scopes.at(-1).set(d.name, v);
    }
    if (!code.length) return out + "\n";
    return `${out}${point(s.line)}${code.join(";")};\n`;
  }

  function registerFn(name, type, def, line, params) {
    const f = funcs.get(name);
    if (!f) { funcs.set(name, { type, def, line, protoLine: line, params }); return; }
    if (def) {
      if (f.def) fail(`Body already defined for function '${name}'`, line, "Two functions can't share a name.");
      if (f.type.ret.k !== type.ret.k || (!f.type.old && !type.old && f.type.params.length !== type.params.length)) fail(`Type mismatch in redeclaration of '${name}'`, line, "The declaration at the top and the function itself must match.");
      f.def = def; f.type = type; f.line = line;
    }
  }

  // ---- pass 1: names
  for (const u of unit) {
    if (u.k === "func") { registerFn(u.name, u.type, u, u.line); }
    else for (const d of u.decls) {
      if (d.type.k === "func") { registerFn(d.name, d.type, null, d.line); continue; }
      let t = d.type;
      if (t.k === "arr" && t.vla) fail("Constant expression required", d.line, "An array outside main needs a fixed size.");
      if (t.k === "arr" && t.n == null && d.init) t = arr(t.of, countInit(t, d.init));
      if (t.k === "arr" && t.n == null) fail(`Size of '${d.name}' is unknown or zero`, d.line);
      needSize(t, d.line);
      const old = globals.get(d.name);
      if (old && d.init && old.init) fail(`Multiple declaration for '${d.name}'`, d.line);
      if (old && !d.init) continue;
      const v = old || { name: d.name, type: t, addr: allocData(t.size, t.align), global: true, line: d.line, init: !!d.init, konst: d.konst && !isPtr(t) };
      globals.set(d.name, v);
      globalVars.push(v);
      d.v = v;
    }
  }
  if (!funcs.get("main")?.def) fail("Linker Error: Undefined symbol _main", unit.at(-1)?.line || 1, funcs.has("Main") || funcs.has("mian") ? "The name must be exactly main, in small letters." : "Every C program starts at a function called main.");

  // ---- pass 2: code
  const initFn = { name: "<globals>", type: { ret: T.void }, temps: [], switches: [], loops: 0 };
  fn = initFn;
  for (const u of unit) if (u.k === "decl") for (const d of u.decls) if (d.v && d.init) {
    const c = []; curLine = d.line;
    initInto(d.v.type, String(d.v.addr), d.init, c, d.line);
    initCode.push(...c.map((x) => ({ js: x, line: d.line })));
  }
  const initFrame0 = frame;

  const out = [];
  for (const u of unit) {
    if (u.k !== "func") continue;
    fn = { name: u.name, type: u.type, temps: [], switches: [], loops: 0, taken: addressTaken(u.body) };
    temps = 0; frame = 0;
    const top = new Map();
    scopes = [globals, top];
    const names = [], setup = [];
    u.params.forEach((p, i) => {
      if (!p.name) fail("Argument name missing", u.line);
      if (top.has(p.name)) fail(`Multiple declaration for '${p.name}'`, u.line);
      needSize(p.type, u.line);
      const off = alloc(p.type.size, p.type.align);
      top.set(p.name, { name: p.name, type: p.type, off, param: true, line: u.line });
      names.push(`p${i}`);
      setup.push(isStruct(p.type) ? `mcpy(b+${off},p${i},${p.type.size})` : `${cell(p.type.k, `b+${off}`)}=p${i}${u.name === "main" ? "||0" : ""}`);
    });
    // C puts parameters and the body's own variables in one scope
    let code = `$.n=${u.line};\n`;
    depth = 1;
    for (const s of u.body.body) code += stmt(s);
    if (u.type.ret.k !== "void" && !fn.returns && u.name !== "main") warn("Function should return a value", u.body.end, `'${u.name}' promises ${typeName(u.type.ret)}. Add a return, or make it void.`);
    const F = align(frame, 16);
    const endPt = debug ? point(u.body.end, { end: true }) : "";
    out.push(
      `function* f_${u.name}(${names.join(",")}){\n  const FRAME=${F},b=$.sp-=FRAME;if(b<LIMIT)$.overflow(${JSON.stringify(u.name)});if(--$.fuel<0)yield 0;${debug ? `$.fs.push({fn:${JSON.stringify(u.name)},b,call:$.n});` : ""}\n` +
        (fn.temps.length ? `  let ${[...new Set(fn.temps)].join(",")};\n` : "") +
        (setup.length ? `  ${setup.join(";")};\n` : "") +
        code +
        `  $.n=${u.body.end};${endPt}$.sp=b+FRAME;${debug ? "$.fs.pop();" : ""}return 0;\n}\n`,
    );
  }
  for (const s of needHeader) {
    const [name, h, line] = s.split("|");
    warn(`Call to function '${name}' with no prototype`, +line, `Add #include <${h}> at the top.`);
  }

  const js =
    `"use strict";const {H8,U8,H16,U16,H32,U32,H64,U64,F32,F64,LIMIT}=$.heap;` +
    `const {l_i8,l_u8,l_i16,l_u16,l_i32,l_u32,l_i64,l_u64,l_f32,l_f64,l_ptr,s_i8,s_u8,s_i16,s_u16,s_i32,s_u32,s_i64,s_u64,s_f32,s_f64,s_ptr,nz,bx,f2i,f2b,mcpy,zero,valloc}=$.ops;\n` +
    `const fp=(i)=>{const f=$.ft[i-16];if(!f)$.fault("Call through a bad function pointer");return f;};\n` +
    out.join("") +
    `function* init(){const b=$.sp-=${align(initFrame0, 16) + 16};${initFn.temps.length ? `let ${initFn.temps.join(",")};` : ""}\n${initCode.map((c) => `$.n=${c.line};${c.js};`).join("\n")}\n$.sp=b+${align(initFrame0, 16) + 16};}\n` +
    `$.ft=[${fnTable.map((n) => `f_${n}`).join(",")}];return {main:f_main,init};`;
  warnings.sort((a, b) => a.line - b.line);
  return { js, strings, dataEnd: align(dataTop, 16), warnings, points, globals: globalVars, usesGraphics: headers.has("graphics.h"), argc: funcs.get("main").type.params.length };
}

export function nearest(name, list) {
  let best = null, score = name.length <= 3 ? 1.5 : 2.5;
  for (const c of new Set(list)) {
    if (c === name) continue;
    const d = c.toLowerCase() === name.toLowerCase() ? 0.5 : dist(name, c);
    if (d < score) { score = d; best = c; }
  }
  return best;
}
function dist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
export { arr, charp, voidp };
