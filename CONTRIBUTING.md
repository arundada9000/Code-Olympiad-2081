# Contributing

Corrections are the most useful thing you can send. If an answer is wrong, open an issue with the compiler you used and what it printed.

## Set up

```
npm install
npm run dev
```

The site is at http://localhost:8081 and rebuilds when a file in `src/` changes. Node 20 or newer.

## Checks

```
npm test              # the compiler, 86 C programs against saved gcc output
npm run build         # also runs every C sample in the blog
npm run test:site     # opens all pages in a browser and uses them
npm run verify        # runs the 144 output questions on gcc, Java, Python and Node (needs all four)
```

The browser tests need Chromium once: `npx playwright-core install chromium`.

## Rules

- **The 2025 questions stay as they were set.** Spelling too. Put corrections in a note beside the question.
- No runtime dependencies in the browser. The fonts are the only packages that ship.
- No browser dialogs or default controls. There is a sheet, an alert, a toast and a menu in `src/client/ui.js`.
- Everything must work with a keyboard, at 360 pixels wide, and with reduced motion on.
- Write short, plain sentences.

## Add a blog post

Add `src/content/blog/NN-slug.md`. A `c` block followed by an `out` block is run at build time, and a wrong output stops the build.

## Add a picture

Pictures are C programs in `src/drawings/`. Run `node scripts/draw.mjs` to refresh the still versions in `public/d/`.

Questions: [Arun Neupane](https://arundada9000.vercel.app), arunneupane0000@gmail.com.
