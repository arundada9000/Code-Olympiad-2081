// C types and their layout. Sizes match 64-bit gcc on Windows, which is what the
// contest answers were produced with: int 4, long 4, pointer 8.

const prim = (k, size, name) => ({ k, size, align: size, name });
export const T = {
  void: { k: "void", size: 1, align: 1, name: "void" },
  i8: prim("i8", 1, "char"), u8: prim("u8", 1, "unsigned char"),
  i16: prim("i16", 2, "short"), u16: prim("u16", 2, "unsigned short"),
  i32: prim("i32", 4, "int"), u32: prim("u32", 4, "unsigned int"),
  i64: prim("i64", 8, "long long"), u64: prim("u64", 8, "unsigned long long"),
  f32: prim("f32", 4, "float"), f64: prim("f64", 8, "double"),
};
export const ptr = (to) => ({ k: "ptr", to, size: 8, align: 8 });
export const arr = (of, n) => ({ k: "arr", of, n, size: n == null ? 0 : of.size * n, align: of.align });
export const func = (ret, params, variadic = false, old = false) => ({ k: "func", ret, params, variadic, old, size: 1, align: 1 });

export const isInt = (t) => /^[iu]\d/.test(t.k);
export const isFloat = (t) => t.k === "f32" || t.k === "f64";
export const isNum = (t) => isInt(t) || isFloat(t);
export const isBig = (t) => t.k === "i64" || t.k === "u64";
export const isPtr = (t) => t.k === "ptr";
export const isScalar = (t) => isNum(t) || isPtr(t);
export const isStruct = (t) => t.k === "struct";

export function typeName(t) {
  if (t.k === "ptr") {
    if (t.to.k === "func") return `${typeName(t.to.ret)} (*)()`;
    return typeName(t.to) + (t.to.k === "ptr" ? "*" : " *");
  }
  if (t.k === "arr") {
    let dims = "", b = t;
    while (b.k === "arr") { dims += `[${b.n ?? ""}]`; b = b.of; }
    return typeName(b) + dims;
  }
  if (t.k === "struct") return `${t.union ? "union" : "struct"} ${t.tag || ""}`.trim();
  if (t.k === "func") return `${typeName(t.ret)}()`;
  return t.name;
}

export function layout(st, fields, union) {
  let off = 0, al = 1;
  for (const f of fields) {
    al = Math.max(al, f.type.align);
    if (union) { f.off = 0; off = Math.max(off, f.type.size); continue; }
    off = Math.ceil(off / f.type.align) * f.type.align;
    f.off = off;
    off += f.type.size;
  }
  st.fields = fields; st.align = al; st.size = Math.ceil(off / al) * al; st.union = union; st.done = true;
  return st;
}

/** Usual arithmetic conversions. */
export function common(a, b) {
  const order = ["f64", "f32", "u64", "i64", "u32"];
  for (const k of order) if (a.k === k || b.k === k) return T[k];
  return T.i32;
}
export const promote = (t) => (isInt(t) && t.size < 4 ? T.i32 : t);
