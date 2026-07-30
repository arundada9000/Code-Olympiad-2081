<p align="center"><img src="public/icon.svg" width="96" alt="A pixel trophy whose handles are curly braces"></p>
<h1 align="center">Code Olympiad 2081</h1>
<p align="center">The papers from a student coding contest in Nepal, and a C compiler in the browser to solve them in.</p>
<p align="center"><a href="https://codeolympiad2081.netlify.app"><b>codeolympiad2081.netlify.app</b></a></p>

![Front page, with a computer lab drawn by a C program](docs/screenshots/home-wide.webp)

On 16 January 2025 (3 Magh 2081), BMC IT Club ran a coding contest at Bhairahawa Multiple Campus. Nineteen teams, four rounds. This repository keeps every question and lets you sit the contest yourself.

## What you can do

- **Solve 36 programming questions** in the page. 185 tests check your code.
- **Predict the output** of 144 programs in C, Java, JavaScript and Python. Each has a short explanation.
- **Write 21 answers** on algorithms and discrete maths, then mark yourself the way an examiner would.
- **Rebuild web pages** from a picture and measure how close you got.
- **Step through C** one line at a time, and backwards. Arrays are drawn as boxes, with `i` and `j` above the cells they point at.
- **Draw with `graphics.h`.** Every illustration on the site is a C program that runs as you look at it.
- **Sit a mock paper** with a bell, a clock and a marksheet.
- **Use it offline.** It installs as an app. No account, no tracking of answers.

![Scrolling the front page: a cable runs down between the sections and a bubble sort follows the scroll](docs/screenshots/scroll.webp)

![Stepping through bubble sort](docs/screenshots/debug-wide.webp)

<p>
<img src="docs/screenshots/home-phone.webp" width="24%" alt="Front page on a phone">
<img src="docs/screenshots/question-phone.webp" width="24%" alt="An output question answered correctly">
<img src="docs/screenshots/debug-phone.webp" width="24%" alt="The debugger on a phone">
<img src="docs/screenshots/menu-phone.webp" width="24%" alt="The menu sheet">
</p>

Three screens: Turbo blue, green monitor, and paper.

<p>
<img src="docs/screenshots/papers-green.webp" width="49%" alt="The list of papers on the green monitor theme">
<img src="docs/screenshots/written-paper.webp" width="49%" alt="A written round on the paper theme">
</p>

## Run it

```
git clone https://github.com/arundada9000/Code-Olympiad-2081.git
cd Code-Olympiad-2081
npm install
npm run dev
```

Open http://localhost:8081. Node 20 or newer.

| Command | |
|---|---|
| `npm run build` | writes the site to `dist/` |
| `npm test` | 86 C programs, compared with gcc's output |
| `npm run test:site` | opens every page in Chromium and uses it |
| `npm run verify` | runs the answer key on gcc, Java, Python and Node |

## Where things are

```
src/engine/     the C compiler and debugger
src/client/     what runs in the browser
src/site/       page templates
src/data/       questions, answers and tests
src/content/    blog posts
src/drawings/   illustrations, in C
archive/        the 2025 site, as it was
Complete questions and answers/   the original papers
```

More in [how it works](docs/how-it-works.md), [contributing](CONTRIBUTING.md) and [corrections to the 2025 key](docs/corrections.md).

## Results

| | Team | Prize |
|---|---|---|
| 1 | Normies | Rs 16,000 |
| 2 | CodeRed | Rs 8,000 |
| 3 | GG Coders | Rs 4,000 |

## Developer

Designed and built by **Arun Neupane**, frontend developer and UI/UX designer.

[Website](https://arundada9000.vercel.app) · [GitHub](https://github.com/arundada9000) · [LinkedIn](https://linkedin.com/in/arundada9000) · [Email](mailto:arunneupane0000@gmail.com) · [More](docs/developer.md)

For [BMC IT Club](https://codeolympiad2081.netlify.app/team/), Bhairahawa Multiple Campus.

## License

Code: [MIT](LICENSE). Questions: free to use for practice and teaching, with credit to BMC IT Club. Photographs belong to the people in them.
