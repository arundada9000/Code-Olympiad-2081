// Recursive descent parser. Produces an AST where every node knows its line.
import { CError, KEYWORDS, preprocess } from "./lexer.js";
import { T, ptr, arr, func, layout, isBig } from "./types.js";

const TYPE_WORDS = new Set("void char short int long float double signed unsigned struct union enum const volatile static extern auto register typedef inline bool _Bool".split(" "));
const BIN = { "||": 1, "&&": 2, "|": 3, "^": 4, "&": 5, "==": 6, "!=": 6, "<": 7, ">": 7, "<=": 7, ">=": 7, "<<": 8, ">>": 8, "+": 9, "-": 9, "*": 10, "/": 10, "%": 10 };
const ASSIGN = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="]);

export function parse(src) {
  const { toks, headers } = preprocess(src);
  let p = 0;
  const scopes = [new Map()]; // typedefs, enum constants, and plain names that hide them
  const tags = [new Map()];
  for (const [n, t] of Object.entries({ size_t: T.u32, time_t: T.i32, clock_t: T.i32, uint8_t: T.u8, int8_t: T.i8, int16_t: T.i16, uint16_t: T.u16, int32_t: T.i32, uint32_t: T.u32, int64_t: T.i64, uint64_t: T.u64, FILE: T.void }))
    scopes[0].set(n, { typedef: t });

  const cur = () => toks[p];
  const peek = (k = 1) => toks[Math.min(p + k, toks.length - 1)];
  const is = (v) => toks[p].v === v && toks[p].k !== "str" && toks[p].k !== "num";
  const accept = (v) => (is(v) ? toks[p++] : null);
  const prevLine = () => toks[Math.max(0, p - 1)].line;
  const fail = (msg, line = cur().line, hint) => { throw new CError(msg, line, hint); };
  const look = (name) => { for (let i = scopes.length - 1; i >= 0; i--) { const v = scopes[i].get(name); if (v) return v; } };
  const push = () => { scopes.push(new Map()); tags.push(new Map()); };
  const pop = () => { scopes.pop(); tags.pop(); };

  function expect(v, where) {
    if (is(v)) return toks[p++];
    if (v === ";") {
      const c = cur();
      if (c.k === "id" && /^(printf|scanf|return|int|if|for|while|char|float|double)$/.test(toks[p - 1]?.v || "") === false && toks[p - 1]?.k === "id" && c.line === toks[p - 1].line && peek().v !== "(")
        fail(`Undefined symbol '${toks[p - 1].v}'`, c.line, `The compiler read '${toks[p - 1].v}' and then '${c.v}', and expected something between them. Check the spelling of '${toks[p - 1].v}'.`);
      fail("Statement missing ;", prevLine(), `Line ${prevLine()} ends after '${toks[p - 1]?.v}'. Put a semicolon there.`);
    }
    if (v === ")") fail(`${where || "Expression"} missing )`, prevLine(), "Count the brackets on this line: every ( needs its ).");
    if (v === "}") fail("Compound statement missing }", prevLine(), "The file ended while a { was still open. Press Format to see where the indentation stops returning.");
    if (v === "(") fail(`${where || "Statement"} missing (`, cur().line);
    if (v === "]") fail("Array bounds missing ]", prevLine());
    fail(`Expected ${v} but found '${cur().v}'`, cur().line);
  }

  const startsType = (t = cur()) => t.k === "id" && (TYPE_WORDS.has(t.v) || !!look(t.v)?.typedef);

  // ---------------------------------------------------------------- types
  function specs() {
    const at = cur().line;
    const s = { storage: null, type: null };
    const count = {};
    for (;;) {
      const t = cur();
      if (t.k !== "id") break;
      if (["static", "extern", "typedef"].includes(t.v)) { s.storage = t.v; p++; continue; }
      if (["const", "volatile", "auto", "register", "inline"].includes(t.v)) { if (t.v === "const") s.konst = true; p++; continue; }
      if (t.v === "struct" || t.v === "union") { p++; s.type = structType(t.v === "union"); continue; }
      if (t.v === "enum") { p++; s.type = enumType(); continue; }
      if (TYPE_WORDS.has(t.v)) { count[t.v] = (count[t.v] || 0) + 1; p++; continue; }
      const td = look(t.v)?.typedef;
      if (td && !s.type && !Object.keys(count).length) { s.type = td; p++; continue; }
      break;
    }
    if (!s.type) {
      const u = count.unsigned;
      if (count.void) s.type = T.void;
      else if (count.bool || count._Bool) s.type = T.u8;
      else if (count.char) s.type = u ? T.u8 : T.i8;
      else if (count.double) s.type = T.f64;
      else if (count.float) s.type = T.f32;
      else if (count.short) s.type = u ? T.u16 : T.i16;
      else if (count.long > 1) s.type = u ? T.u64 : T.i64;
      else if (count.long) s.type = u ? { ...T.u32, name: "unsigned long" } : { ...T.i32, name: "long" };
      else if (u || count.signed || count.int) s.type = u ? T.u32 : T.i32;
      else if (s.storage || s.konst) s.type = T.i32;
      else fail("Declaration syntax error", at);
    }
    return s;
  }

  function findTag(tag) { for (let i = tags.length - 1; i >= 0; i--) if (tags[i].has(tag)) return tags[i].get(tag); }

  function structType(union) {
    const tag = cur().k === "id" ? toks[p++].v : null;
    let st = tag && findTag(tag);
    if (is("{")) {
      if (!st || st.done) { st = { k: "struct", tag, size: 0, align: 1, union }; if (tag) tags.at(-1).set(tag, st); }
      p++;
      const fields = [];
      while (!is("}")) {
        if (cur().k === "eof") expect("}");
        const s = specs();
        do {
          const d = declarator(s.type);
          if (!d.name) fail("Declaration syntax error", cur().line, "A structure member needs a name.");
          if (fields.some((f) => f.name === d.name)) fail(`Duplicate member '${d.name}'`, d.line);
          fields.push({ name: d.name, type: d.type });
        } while (accept(","));
        expect(";");
      }
      p++;
      layout(st, fields, union);
    } else if (!st) { st = { k: "struct", tag, size: 0, align: 1, union }; if (tag) tags.at(-1).set(tag, st); }
    return st;
  }

  function enumType() {
    if (cur().k === "id") p++;
    if (accept("{")) {
      let v = 0;
      while (!is("}")) {
        const id = toks[p++];
        if (id.k !== "id") fail("Expected a name inside enum", id.line);
        if (accept("=")) v = constEval(ternary());
        scopes.at(-1).set(id.v, { enumVal: v++ });
        if (!accept(",")) break;
      }
      expect("}");
    }
    return T.i32;
  }

  /** Parses a declarator and returns { name, type, params, line }. */
  function declarator(base, abstract = false) {
    let t = base;
    while (accept("*")) { t = ptr(t); while (accept("const") || accept("volatile")); }
    const r = { line: cur().line };
    let inner = null;
    if (is("(") && (peek().v === "*" || (!abstract && peek().k === "id" && !startsType(peek())))) {
      p++;
      inner = p; // parse the inside after the suffixes are known
      let depth = 1;
      while (depth) { if (is("(")) depth++; if (is(")")) depth--; if (cur().k === "eof") expect(")"); p++; }
    } else if (cur().k === "id" && !KEYWORDS.has(cur().v)) { r.name = toks[p++].v; }
    t = suffix(t, r);
    if (inner != null) {
      const save = p;
      p = inner;
      const d = declarator(t, abstract);
      r.name = d.name; t = d.type; if (d.params) r.params ||= d.params;
      p = save;
    }
    r.type = t;
    return r;
  }

  function suffix(t, r) {
    if (is("[")) {
      p++;
      let n = null, vla = null;
      if (!is("]")) { const e = assignment(); n = tryConst(e); if (n == null) vla = e; }
      const ln = cur().line;
      expect("]");
      const of = suffix(t, r);
      if (n != null && n < 0) fail("Array size too large", ln, "An array can't have a negative size.");
      const a = arr(of, n);
      if (vla) a.vla = vla;
      return a;
    }
    if (is("(")) {
      p++;
      const params = [];
      let variadic = false, old = false;
      if (is(")")) old = true;
      else if (is("void") && peek().v === ")") p++;
      else {
        do {
          if (accept("...")) { variadic = true; break; }
          if (!startsType()) fail("Declaration syntax error", cur().line, `'${cur().v}' is not a type. Parameters are written like (int a, int b).`);
          const s = specs();
          const d = declarator(s.type, true);
          let pt = d.type;
          if (pt.k === "arr") pt = Object.assign(ptr(pt.of), { wasArr: true });
          if (pt.k === "func") pt = ptr(pt);
          params.push({ name: d.name, type: pt, line: d.line });
        } while (accept(","));
      }
      expect(")", "Function parameter list");
      if (!r.params) r.params = params;
      const ret = suffix(t, {});
      return func(ret, params.map((x) => x.type), variadic, old);
    }
    return t;
  }

  function typeNameNode() {
    const s = specs();
    return declarator(s.type, true).type;
  }

  // ---------------------------------------------------------------- expressions
  const node = (k, line, o) => Object.assign({ k, line }, o);

  function expression() {
    let e = assignment();
    while (is(",")) { const l = toks[p++].line; e = node("comma", l, { a: e, b: assignment() }); }
    return e;
  }
  function assignment() {
    const l = ternary();
    if (cur().k === "p" && ASSIGN.has(cur().v)) {
      const op = toks[p++];
      return node("assign", op.line, { op: op.v, a: l, b: assignment() });
    }
    return l;
  }
  function ternary() {
    const c = binary(0);
    if (is("?")) {
      const l = toks[p++].line;
      const a = expression();
      if (!accept(":")) fail("? operator without matching :", l);
      return node("cond", l, { c, a, b: ternary() });
    }
    return c;
  }
  function binary(min) {
    let l = unary();
    for (;;) {
      const t = cur();
      const pr = t.k === "p" ? BIN[t.v] : 0;
      if (!pr || pr <= min) return l;
      p++;
      l = node("bin", t.line, { op: t.v, a: l, b: binary(pr) });
    }
  }
  function unary() {
    const t = cur();
    if (t.k === "p") {
      if (t.v === "++" || t.v === "--") { p++; return node("pre", t.line, { op: t.v, a: unary() }); }
      if ("+-!~*&".includes(t.v) && t.v.length === 1) { p++; return node("un", t.line, { op: t.v, a: unary() }); }
      if (t.v === "(" && startsType(peek())) {
        p++;
        const ty = typeNameNode();
        expect(")", "Cast");
        if (is("{")) return postfix(node("clit", t.line, { type: ty, init: initializer() }));
        return node("cast", t.line, { type: ty, a: unary() });
      }
    }
    if (t.k === "id" && t.v === "sizeof") {
      p++;
      if (is("(") && startsType(peek())) { p++; const ty = typeNameNode(); expect(")"); return node("sizeof", t.line, { type: ty }); }
      return node("sizeof", t.line, { a: unary() });
    }
    return postfix(primary());
  }
  function postfix(e) {
    for (;;) {
      const t = cur();
      if (t.k !== "p") return e;
      if (t.v === "[") { p++; const i = expression(); expect("]"); e = node("idx", t.line, { a: e, i }); }
      else if (t.v === "(") {
        p++;
        const args = [];
        if (!is(")")) do args.push(assignment()); while (accept(","));
        expect(")", "Function call");
        e = node("call", t.line, { f: e, args });
      } else if (t.v === "." || t.v === "->") {
        p++;
        const id = toks[p++];
        if (id.k !== "id") fail("Structure member name expected", id.line);
        e = node("mem", t.line, { a: e, name: id.v, arrow: t.v === "->" });
      } else if (t.v === "++" || t.v === "--") { p++; e = node("post", t.line, { op: t.v, a: e }); }
      else return e;
    }
  }
  function primary() {
    const t = cur();
    if (t.k === "num") { p++; return node("num", t.line, { val: t.val, type: T[t.nt] }); }
    if (t.k === "str") {
      const bytes = [];
      while (cur().k === "str") bytes.push(...toks[p++].bytes);
      return node("str", t.line, { bytes });
    }
    if (t.k === "id") {
      if (KEYWORDS.has(t.v)) fail("Expression syntax", t.line, t.v === "else" ? "This else has no if directly above it. Check for a stray ; after the if." : `'${t.v}' can't be used here.`);
      p++;
      const s = look(t.v);
      if (s?.enumVal != null) return node("num", t.line, { val: s.enumVal, type: T.i32 });
      return node("id", t.line, { name: t.v });
    }
    if (accept("(")) { const e = expression(); expect(")"); return Object.assign(e, { paren: true }); }
    if (t.k === "eof") fail("Unexpected end of file", prevLine(), "A { or ( opened earlier is still waiting to be closed.");
    fail("Expression syntax", t.line, `The compiler didn't expect '${t.v}' here.`);
  }

  // ---------------------------------------------------------------- constants
  function constEval(e) {
    const v = tryConst(e);
    if (v == null) fail("Constant expression required", e.line, "This value must be known before the program runs.");
    return v;
  }
  function tryConst(e) {
    switch (e.k) {
      case "num": return isBig(e.type) ? Number(e.val) : e.val;
      case "sizeof": return e.type && e.type.size ? e.type.size : null;
      case "cast": { const v = tryConst(e.a); return v == null ? null : /^[iu]/.test(e.type.k) ? Math.trunc(v) : v; }
      case "un": {
        const a = tryConst(e.a);
        if (a == null) return null;
        return e.op === "-" ? -a : e.op === "+" ? a : e.op === "!" ? +!a : e.op === "~" ? ~a : null;
      }
      case "cond": { const c = tryConst(e.c); return c == null ? null : tryConst(c ? e.a : e.b); }
      case "bin": {
        const a = tryConst(e.a), b = tryConst(e.b);
        if (a == null || b == null) return null;
        switch (e.op) {
          case "+": return a + b; case "-": return a - b; case "*": return a * b;
          case "/": return b === 0 ? null : Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b;
          case "%": return b === 0 ? null : a % b;
          case "<<": return a << b; case ">>": return a >> b; case "&": return a & b; case "|": return a | b; case "^": return a ^ b;
          case "==": return +(a === b); case "!=": return +(a !== b); case "<": return +(a < b); case ">": return +(a > b);
          case "<=": return +(a <= b); case ">=": return +(a >= b); case "&&": return +(!!a && !!b); case "||": return +(!!a || !!b);
        }
      }
    }
    return null;
  }

  // ---------------------------------------------------------------- statements
  function initializer() {
    const t = cur();
    if (accept("{")) {
      const items = [];
      while (!is("}")) {
        const it = { line: cur().line };
        while (is(".") || is("[")) {
          it.path ||= [];
          if (accept(".")) it.path.push({ field: toks[p++].v });
          else { p++; it.path.push({ index: constEval(ternary()) }); expect("]"); }
        }
        if (it.path) expect("=");
        it.v = initializer();
        items.push(it);
        if (!accept(",")) break;
      }
      if (!is("}")) fail("Declaration syntax error", cur().line, "Separate the values in { } with commas and close with }.");
      p++;
      return node("init", t.line, { items });
    }
    return assignment();
  }

  function declaration(global) {
    const line = cur().line;
    const s = specs();
    const decls = [];
    if (accept(";")) return node("decl", line, { decls });
    for (;;) {
      const d = declarator(s.type);
      if (!d.name) fail("Declaration syntax error", cur().line, KEYWORDS.has(cur().v) ? `'${cur().v}' is a C keyword, so it can't be a name.` : "A variable or function name was expected here.");
      d.storage = s.storage;
      d.konst = s.konst;
      if (s.storage === "typedef") { scopes.at(-1).set(d.name, { typedef: d.type }); }
      else {
        if (look(d.name)) scopes.at(-1).set(d.name, {});
        if (d.type.k === "func" && is("{") && global) return functionDef(d, line);
        if (accept("=")) d.init = initializer();
        if (d.type.k === "void") fail(`Size of '${d.name}' is unknown or zero`, d.line, "A variable can't have type void.");
        decls.push(d);
      }
      if (!accept(",")) break;
    }
    expect(";");
    return node("decl", line, { decls });
  }

  function functionDef(d, line) {
    push();
    for (const a of d.params || []) if (a.name && look(a.name)) scopes.at(-1).set(a.name, {});
    const body = block();
    pop();
    return node("func", line, { name: d.name, type: d.type, params: d.params || [], body, storage: d.storage });
  }

  function block() {
    const l = expect("{").line;
    push();
    const body = [];
    while (!is("}")) {
      if (cur().k === "eof") expect("}");
      body.push(statement());
    }
    const end = toks[p++].line;
    pop();
    return node("block", l, { body, end });
  }

  function statement() {
    const t = cur();
    if (t.k === "p") {
      if (t.v === "{") return block();
      if (accept(";")) return node("empty", t.line);
    }
    if (t.k === "id") {
      switch (t.v) {
        case "if": {
          p++; expect("(", "If statement"); const c = expression(); expect(")", "If statement");
          const a = statement();
          const b = accept("else") ? statement() : null;
          return node("if", t.line, { c, a, b });
        }
        case "while": { p++; expect("(", "While statement"); const c = expression(); expect(")", "While statement"); return node("while", t.line, { c, body: statement() }); }
        case "do": {
          p++; const body = statement();
          if (!accept("while")) fail("Do statement must have while", prevLine());
          const cl = prevLine(); expect("("); const c = expression(); expect(")"); expect(";");
          return node("do", t.line, { c, body, cl });
        }
        case "for": {
          p++; expect("(", "For statement"); push();
          const init = is(";") ? (p++, null) : startsType() ? declaration() : (() => { const e = expression(); if (!is(";")) fail("For statement missing ;", t.line, "A for loop has two semicolons: for (start; condition; step)."); p++; return node("expr", t.line, { e }); })();
          const c = is(";") ? null : expression();
          if (!accept(";")) fail("For statement missing ;", t.line, "A for loop has two semicolons: for (start; condition; step).");
          const u = is(")") ? null : expression();
          expect(")", "For statement");
          const body = statement(); pop();
          return node("for", t.line, { init, c, u, body });
        }
        case "switch": { p++; expect("("); const c = expression(); expect(")"); return node("switch", t.line, { c, body: statement() }); }
        case "case": { p++; const v = constEval(ternary()); if (!accept(":")) fail("Case statement missing :", t.line); return node("case", t.line, { v }); }
        case "default": p++; if (!accept(":")) fail("Default statement missing :", t.line); return node("default", t.line);
        case "break": p++; expect(";"); return node("break", t.line);
        case "continue": p++; expect(";"); return node("continue", t.line);
        case "return": { p++; const e = is(";") ? null : expression(); expect(";"); return node("return", t.line, { e }); }
        case "goto": fail("goto is not supported here", t.line, "This compiler leaves goto out. A while loop or break does the same job.");
        case "else": fail("Misplaced else", t.line, "An else must follow directly after its if. Look for a ; right after the if (...), or a missing { }.");
      }
      if (peek().v === ":" && peek().k === "p" && !KEYWORDS.has(t.v)) { p += 2; return node("empty", t.line); }
      if (startsType() && !(look(t.v)?.typedef && !TYPE_WORDS.has(t.v) && ["=", "(", "[", ".", "->", "++", "--"].includes(peek().v))) return declaration();
    }
    const e = expression();
    expect(";");
    return node("expr", t.line, { e });
  }

  const unit = [];
  while (cur().k !== "eof") {
    if (accept(";")) continue;
    if (!startsType()) {
      if (is("}")) fail("Unexpected }", cur().line, "There is one } too many above this point.");
      if (cur().k === "id" && peek().v === "(") {
        // "main() { }" without a return type is old but common
        const d = declarator(T.i32);
        if (is("{")) { unit.push(functionDef(d, d.line)); continue; }
        fail("Declaration syntax error", d.line, "Statements like this one must sit inside main() { }.");
      }
      fail("Declaration syntax error", cur().line, `'${cur().v}' can't start a line outside a function. Check the { } above it.`);
    }
    unit.push(declaration(true));
  }
  return { unit, headers };
}
