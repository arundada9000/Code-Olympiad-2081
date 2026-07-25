import test from "node:test";
import assert from "node:assert/strict";
import { compile, judge } from "../src/engine/index.js";
import { corpus, golden, clean } from "./corpus.mjs";

const gold = golden();
test("prints what gcc prints for every C file in the archive", async (t) => {
  for (const c of corpus()) await t.test(c.name, async () => {
    assert.equal(gold[c.name]?.hash, c.hash, "golden answer is stale: run node tests/corpus.mjs");
    assert.equal(clean((await judge(c.src, c.input)).out), gold[c.name].out);
  });
});

const main = (b) => `#include <stdio.h>\nint main() {\n${b}\nreturn 0;\n}`;
const err = (src) => { const r = compile(src); assert.equal(r.ok, false, "should not compile"); return `${r.errors[0].line}: ${r.errors[0].message}`; };
test("compile errors name the right line", () => {
  assert.equal(err(main("int a = 5\nprintf(\"%d\", a);")), "3: Statement missing ;");
  assert.equal(err(main("printf(\"%d\", b);")), "3: Undefined symbol 'b'");
  assert.equal(err(main("prinft(\"hi\");")), "3: Call to undefined function 'prinft'");
  assert.match(compile(main("prinft(\"hi\");")).errors[0].hint, /printf/);
  assert.equal(err(main("printf(\"hi);")), "3: Unterminated string or character constant");
  assert.equal(err("#include <stdio.h>\nint main() {\nif (1) {\nreturn 0;\n}"), "5: Compound statement missing }");
  assert.equal(err("#include <iostream>\nint main(){}"), "1: Unable to open include file 'iostream'");
  assert.equal(err(main("int a; int a;")), "3: Multiple declaration for 'a'");
  assert.equal(err(main("5 = 6;")), "3: Lvalue required");
  assert.equal(err(main("break;")), "3: Misplaced break");
  assert.equal(err(main("if (1) break;")), "3: Misplaced break");
  assert.equal(err("int add(int a){return a;}"), "1: Linker Error: Undefined symbol _main");
  assert.equal(err(main("char s[4]; s = \"abc\";")), "3: Lvalue required");
});
const warns = (src) => compile(src).warnings.map((w) => `${w.line}: ${w.message}`);
test("warns about the classic mistakes", () => {
  assert.deepEqual(warns(main("int a = 1;\nif (a = 0) printf(\"x\");")), ["4: Possibly incorrect assignment"]);
  assert.match(warns(main("int a;\nscanf(\"%d\", a);"))[0], /needs an address/);
  assert.match(warns(main("int i;\nfor (i = 0; i < 3; i++);\n{ printf(\"x\"); }"))[0], /Empty loop body/);
  assert.match(warns(main("printf(\"%d\", 2.5);"))[0], /decimal/);
  assert.match(warns(main("char *s = \"a\"; if (s == \"a\") printf(\"x\");"))[0], /addresses, not text/);
  assert.deepEqual(warns(main("int a[3] = {1,2,3}; int *p = a; printf(\"%d %d\\n\", *p, p[1]);")), []);
});
const fault = async (b) => { const r = await judge(main(b), "", { ms: 300 }); assert.equal(r.ok, false); return `${r.fault.line}: ${r.fault.message}`; };
test("runtime faults are caught", async () => {
  assert.equal(await fault("int a = 0;\nprintf(\"%d\", 5 / a);"), "4: Divide error");
  assert.equal(await fault("int *p = 0;\n*p = 4;"), "4: Null pointer assignment");
  assert.match(await fault("while (1) { }"), /Time limit/);
  assert.match(await fault("while (1) printf(\"spam\");"), /limit exceeded/);
  const r = await judge("int f(int n){return f(n+1);}int main(){return f(1);}");
  assert.equal(r.fault.message, "Stack overflow");
});
test("array overruns are noted without stopping the program", async () => {
  const r = await judge(main("int a[5] = {1,2,3,4,5}, s = 0;\nfor (int i = 0; i <= 5; i++) s += a[i];\nprintf(\"done\");"));
  assert.equal(r.out, "done");
  assert.equal(r.notes[0].message, "a[5] is one past the end");
});
test("is fast enough for a million loop steps", async () => {
  const r = await judge(main("long s = 0; int a[1000];\nfor (int k = 0; k < 3000; k++) for (int i = 0; i < 1000; i++) { a[i] = i ^ k; s += a[i] & 1; }\nprintf(\"%ld\", s);"), "", { ms: 5000 });
  assert.equal(r.out, "1500000");
  assert.ok(r.ms < 2500, `took ${r.ms} ms`);
});
test("debug build stops on each line and can read variables", async () => {
  const { Machine } = await import("../src/engine/index.js");
  const c = compile(main("int a[3] = {3,1,2}; int i = 0;\nfor (i = 0; i < 3; i++) a[i] *= 2;\nint *p = &a[1];\nprintf(\"%d\", *p);"), { debug: true });
  assert.ok(c.ok, JSON.stringify(c.errors));
  const m = new Machine(c.unit, {});
  const it = m.main(); const seen = []; let last;
  for (let r = it.next(); !r.done; r = it.next()) if (r.value > 0) { const pt = c.unit.points[r.value]; seen.push(pt.line); m.frames = [{ b: m.fs.at(-1).b, vars: pt.vars }]; last = m.watch(pt.vars, m.fs.at(-1).b); }
  assert.deepEqual(seen.slice(0, 5), [3, 3, 4, 4, 4]);
  assert.deepEqual(last.find((v) => v.name === "a").cells, ["6", "2", "4"]);
  assert.equal(last.find((v) => v.name === "p").value, "→ a[1]");
});
test("getimage and putimage move a piece of the screen", async () => {
  const r = await judge('#include <stdio.h>\n#include <stdlib.h>\n#include <graphics.h>\nint main(){int d=DETECT,m;initgraph(&d,&m,"");putpixel(11,12,RED);putpixel(13,13,WHITE);unsigned n=imagesize(10,10,19,19);void *p=malloc(n);getimage(10,10,19,19,p);putimage(100,100,p,COPY_PUT);printf("%u %d %d ",n,getpixel(101,102),getpixel(103,103));putimage(100,100,p,XOR_PUT);printf("%d",getpixel(103,103));return 0;}');
  assert.equal(r.out, "86 4 15 0");
});
test("memset on NULL is a fault", async () => {
  const r = await judge("#include <string.h>\n#include <stdlib.h>\nint main(){char *p=NULL;memset(p,0,4);return 0;}");
  assert.ok(r.fault);
});
