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
| `motion.js` | arrivals, the cable, the scroll-run sort, pixels |
| `drawing.js` | runs a C picture when it scrolls into view |
| `sound.js` | square waves, as a PC speaker makes them |
| `store.js` | everything saved in the browser, in one key |

## Motion

The rule is that things move in steps, as they would on a 640 by 480 screen, and that each kind of thing has one way of arriving. Windows open from a line, headings are typed, code appears line by line, paper is printed, photos load in scan lines.

- `motion.js` hides only what is below the fold, and only after it has started. Without JavaScript nothing is ever hidden.
- The front page opens with the club logo putting itself together (`src/site/seal.mjs`), once per visit. A tap, a key or the wheel skips it. `boot.js` starts it, so it is there from the first paint.
- The cable is an SVG path measured from the sections of the page, so it follows them when the layout changes.
- The sort on the front page is a list of real steps of the loop. Scrolling picks the step.
- Next and previous questions slide from their own side, using view transition types set in `boot.js`.
- With reduced motion switched on, `start()` returns at once and the pictures stay still.

To add a picture: write `src/drawings/name.c`, run `node scripts/draw.mjs` for its poster, and place it with `drawing("name", "what it shows")` or `top(...)`. A tap sends the program a space, so `kbhit()` can react to it.

## Themes

`turbo`, `green` and `paper`, as `data-theme` on `<html>`. All colours are variables at the top of `src/styles/main.css`.

## Offline

`sw.js` keeps the shell, the compiler and the main pages on the first visit, and other pages as they are opened. "Save for offline" in the install sheet fetches the rest.
