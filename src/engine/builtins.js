// What the standard library looks like to the compiler: return type, parameters, header.
import { T, ptr, func } from "./types.js";

const s = ptr(T.i8), v = ptr(T.void), i = T.i32, d = T.f64, n = T.void, u = T.u32;
const cmp = ptr(func(T.i32, [v, v]));
const B = {};
const def = (h, list) => { for (const [name, ret, args, o] of list) B[name] = { h, ret, args, ...o }; };

def("stdio.h", [
  ["printf", i, [s], { va: true }], ["fprintf", i, [i, s], { va: true }], ["sprintf", i, [s, s], { va: true }],
  ["snprintf", i, [s, u, s], { va: true }], ["puts", i, [s]], ["putchar", i, [i]], ["putc", i, [i, i]], ["fputs", i, [s, i]], ["fputc", i, [i, i]],
  ["scanf", i, [s], { va: true, gen: true }], ["sscanf", i, [s, s], { va: true, gen: true }], ["fscanf", i, [i, s], { va: true, gen: true }],
  ["gets", s, [s], { gen: true }], ["fgets", s, [s, i, i], { gen: true }], ["getchar", i, [], { gen: true }], ["getc", i, [i], { gen: true }], ["fgetc", i, [i], { gen: true }],
  ["fflush", i, [i]], ["perror", n, [s]],
]);
def("stdlib.h", [
  ["malloc", v, [u]], ["calloc", v, [u, u]], ["realloc", v, [v, u]], ["free", n, [v]], ["abs", i, [i]], ["labs", i, [i]], ["llabs", T.i64, [T.i64]],
  ["atoi", i, [s]], ["atol", i, [s]], ["atof", d, [s]], ["strtol", i, [s, ptr(s), i]], ["strtod", d, [s, ptr(s)]], ["rand", i, []], ["srand", n, [u]], ["random", i, [i]], ["randomize", n, []],
  ["exit", n, [i]], ["abort", n, []], ["system", i, [s]], ["qsort", n, [v, u, u, cmp], { gen: true }], ["bsearch", v, [v, v, u, u, cmp], { gen: true }], ["itoa", s, [i, s, i]],
]);
def("string.h", [
  ["strlen", u, [s]], ["strcpy", s, [s, s]], ["strncpy", s, [s, s, u]], ["strcat", s, [s, s]], ["strncat", s, [s, s, u]], ["strcmp", i, [s, s]], ["strncmp", i, [s, s, u]],
  ["stricmp", i, [s, s]], ["strcasecmp", i, [s, s]], ["strchr", s, [s, i]], ["strrchr", s, [s, i]], ["strstr", s, [s, s]], ["strtok", s, [s, s]], ["strdup", s, [s]],
  ["strrev", s, [s]], ["strupr", s, [s]], ["strlwr", s, [s]], ["strspn", u, [s, s]], ["strcspn", u, [s, s]], ["strpbrk", s, [s, s]],
  ["memset", v, [v, i, u]], ["memcpy", v, [v, v, u]], ["memmove", v, [v, v, u]], ["memcmp", i, [v, v, u]],
]);
for (const f of ["sqrt", "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "exp", "log", "log10", "log2", "ceil", "floor", "fabs", "round", "trunc", "cbrt"]) B[f] = { h: "math.h", ret: d, args: [d] };
for (const f of ["pow", "fmod", "atan2", "hypot", "fmax", "fmin"]) B[f] = { h: "math.h", ret: d, args: [d, d] };
for (const f of ["sqrtf", "sinf", "cosf", "fabsf", "floorf", "ceilf"]) B[f] = { h: "math.h", ret: T.f32, args: [T.f32] };
B.powf = { h: "math.h", ret: T.f32, args: [T.f32, T.f32] };
for (const f of ["isalpha", "isdigit", "isalnum", "isspace", "isupper", "islower", "ispunct", "isxdigit", "isprint", "iscntrl", "toupper", "tolower"]) B[f] = { h: "ctype.h", ret: i, args: [i] };
def("time.h", [["time", i, [v]], ["clock", i, []], ["difftime", d, [i, i]]]);
def("assert.h", [["assert", n, [i]]]);
def("conio.h", [
  ["clrscr", n, []], ["getch", i, [], { gen: true }], ["getche", i, [], { gen: true }], ["kbhit", i, []], ["textcolor", n, [i]], ["textbackground", n, [i]],
  ["gotoxy", n, [i, i]], ["cprintf", i, [s], { va: true }], ["cputs", i, [s]],
]);
def("dos.h", [["delay", n, [u], { gen: true, alt: "graphics.h" }], ["sleep", n, [u], { gen: true }], ["sound", n, [u]], ["nosound", n, []]]);
B.Sleep = { h: "windows.h", ret: n, args: [u], gen: true };

const g = (name, ret, args, o) => { B[name] = { h: "graphics.h", ret, args, ...o }; };
const many = (k) => Array(k).fill(i);
g("initgraph", n, [ptr(i), ptr(i), s]); g("initwindow", i, [i, i], { va: true }); g("closegraph", n, []); g("graphresult", i, []); g("grapherrormsg", s, [i]); g("detectgraph", n, [ptr(i), ptr(i)]);
for (const [f, k] of Object.entries({ cleardevice: 0, line: 4, lineto: 2, linerel: 2, moveto: 2, moverel: 2, rectangle: 4, circle: 3, arc: 5, ellipse: 6, fillellipse: 4, pieslice: 5, sector: 6, bar: 4, bar3d: 6, putpixel: 3, floodfill: 3, setcolor: 1, setbkcolor: 1, setfillstyle: 2, setlinestyle: 3, settextstyle: 3, settextjustify: 2, setactivepage: 1, setvisualpage: 1, setpalette: 2 })) g(f, n, many(k));
for (const f of ["getmaxx", "getmaxy", "getx", "gety", "getcolor", "getbkcolor", "getmaxcolor"]) g(f, i, []);
g("getpixel", i, [i, i]); g("outtextxy", n, [i, i, s]); g("outtext", n, [s]); g("textwidth", i, [s]); g("textheight", i, [s]); g("drawpoly", n, [i, ptr(i)]); g("fillpoly", n, [i, ptr(i)]);
g("swapbuffers", n, []); g("imagesize", u, many(4)); g("getimage", n, [i, i, i, i, v]); g("putimage", n, [i, i, v, i]);

// C++ habits worth a pointed message are caught by name in the parser; these are plain C.
export const BUILTINS = B;
