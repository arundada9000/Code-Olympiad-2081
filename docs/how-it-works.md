# How it works

Written by [Arun Neupane](https://arundada9000.vercel.app).

## From question to page

```
src/data/*.json          questions, answers, tests
src/content/blog/*.md    posts
src/drawings/*.c         pictures
        |
scripts/build.mjs   ->   dist/   ->   Netlify
```

`build.mjs` takes about a second. It writes 87 HTML files, bundles the client with esbuild, runs the C in the blog, and writes the sitemap, feed, `llms.txt`, redirects, security headers and the service worker.

## The compiler (`src/engine`)

| File | Job |
|---|---|
| `lexer.js` | tokens, `#define`, `#include` |
| `parser.js` | syntax tree |
| `types.js` | sizes, pointers, structs, conversions |
| `codegen.js` | writes a JavaScript generator for each C function |
| `runtime.js` | memory, stack, printf, scanf, faults |
| `builtins.js` | stdio, string, math, ctype, stdlib, conio, time |
| `bgi.js`, `font.js` | graphics.h, on a 640 by 480 screen with 16 colours |
| `index.js` | `compile(source)` and `judge(source, input)` |

Functions are generators so a program can pause. They yield when fuel runs out (the page stays responsive), at each line while debugging, and when waiting for input, a key or a delay.

Arguments are evaluated right to left because gcc does it that way on the questions in the papers.

Not supported: `goto`, files, C++, variable-length argument functions of your own.

## The client (`src/client`)

Plain JavaScript modules. `app.js` runs on every page and loads the rest when a page needs it.

| File | Job |
|---|---|
| `app.js` | menu, search, keys, gestures, install, themes |
| `ui.js` | sheets, alerts, toasts, local menu |
| `bench.js` | the workbench: run, check, step, watch |
| `editor.js` | the code editor |
| `pages.js` | papers, mock contest, daily question, progress |
| `desk.js` | the design round |
| `drawing.js` | runs a C picture when it scrolls into view |
| `sound.js` | square waves, as a PC speaker makes them |
| `store.js` | everything saved in the browser, in one key |

## Themes

`turbo`, `green` and `paper`, as `data-theme` on `<html>`. All colours are variables at the top of `src/styles/main.css`.

## Offline

`sw.js` keeps the shell, the compiler and the main pages on the first visit, and other pages as they are opened. "Save for offline" in the install sheet fetches the rest.
