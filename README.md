# Code Olympiad 2081

Official website and permanent archive of **Code Olympiad 2081**, the coding competition organized by
**BMC IT Club Bhairahawa** and held on **16 January 2025** at Bhairahawa Multiple Campus, Nepal.

The event has ended. This site now serves as a public archive of every round: full question sets,
output predictions, written round answers, and web design tasks, with solutions in C for the core
programming rounds. Students preparing for similar competitions are free to use the material for practice.

## Live site

- Website: https://codeolympiad2081.netlify.app
- Privacy policy: https://codeolympiad2081.netlify.app/privacy

### Winners

| Position | Team   | Prize       |
| -------- | ------ | ----------- |
| 1st      | Normies| NPR 16,000  |
| 2nd      | CodeRed| NPR 8,000   |
| 3rd      | GGCoders| NPR 4,000  |

## Preview

<img src="./assets/preview/codeolympiad.png" width="300">
<img src="./assets/preview/codeolympiad1.png" width="300">
<img src="./assets/preview/codeolympiad2.png" width="300">
<img src="./assets/preview/codeolympiad3.png" width="300">

## Project structure

```
.
|-- index.html                    Landing page (overview, winners, syllabus, FAQ)
|-- privacy.html                  Privacy policy
|-- sitemap.xml                   XML sitemap for search engines
|-- robots.txt                    Crawl rules
|-- llms.txt                      Machine-readable site guide (llmstxt.org)
|-- llms-full.txt                 Extended machine-readable guide
|-- assets/
|   |-- css/
|   |   |-- tokens.css            Design tokens (Night Shift theme, dark + light)
|   |   |-- pages.css             Shared shell styles (nav, footer, buttons, reveal)
|   |   |-- styles.css            Landing page styles
|   |   |-- quiz.css              Shared quiz viewer styles
|   |   |-- gallery.css           Output gallery styles + fullscreen viewer
|   |   `-- <page>.css            Per-page styles
|   |-- js/
|   |   |-- pages.js              Shared shell scripts (theme, scroll, reveal)
|   |   |-- gallery.js            Fullscreen gallery viewer
|   |   `-- main.js               Landing page scripts
|   |-- html/                     All archive pages (quizzes, galleries, docs)
|   |-- images/                   Logos and shared images (incl. og-image.png)
|   |-- music/                    Audio used on the fight club page
|   `-- Demo-html-css/            Student design samples
```

## Pages

**Rounds (interactive viewers with timer and navigation)**

- Final: [Final Core](https://codeolympiad2081.netlify.app/assets/html/finalcore) (16 questions),
  [Final Written](https://codeolympiad2081.netlify.app/assets/html/finalwritten),
  [Final Day Output](https://codeolympiad2081.netlify.app/assets/html/finaldayoutput)
- Group A: [Core](https://codeolympiad2081.netlify.app/assets/html/groupacore),
  [Output](https://codeolympiad2081.netlify.app/assets/html/groupaoutput),
  [Design](https://codeolympiad2081.netlify.app/assets/html/groupadesign)
- Group B: [Core](https://codeolympiad2081.netlify.app/assets/html/groupbcore),
  [Written](https://codeolympiad2081.netlify.app/assets/html/groupbwritten),
  [Output](https://codeolympiad2081.netlify.app/assets/html/groupboutput),
  [Design](https://codeolympiad2081.netlify.app/assets/html/groupbdesign)
- [Design Round](https://codeolympiad2081.netlify.app/assets/html/design),
  [Fight Club](https://codeolympiad2081.netlify.app/assets/html/fight-club)

**Event documentation**

- [Members](https://codeolympiad2081.netlify.app/assets/html/members),
  [Participants](https://codeolympiad2081.netlify.app/assets/html/participants),
  [Volunteer](https://codeolympiad2081.netlify.app/assets/html/volunteer),
  [Registration notice](https://codeolympiad2081.netlify.app/assets/html/register),
  [Demo questions](https://codeolympiad2081.netlify.app/assets/html/demo-questions),
  [Countdown](https://codeolympiad2081.netlify.app/assets/html/remaining-days)

## Tech stack

- HTML, CSS, and vanilla JavaScript. No frameworks, no build step.
- A token-based theming system (`tokens.css`) with dark and light themes and a theme toggle.
- Shared shell components (`pages.css`, `pages.js`) reused across every page.
- Quiz round pages are generated from the originals by a Node build script that
  preserves question content verbatim (see `build-rounds.cjs` in the build tooling).

## Search engine optimization

- **Schema.org JSON-LD** on every page: `Event`, `FAQPage` (markup matching the visible FAQ),
  `Organization`, `WebSite` on the homepage, and `WebPage`/`CollectionPage` on archive pages.
- **Open Graph** and **Twitter Card** meta tags on all pages with a shared
  `og-image.png` for social sharing.
- **Canonical URLs**, `robots.txt`, and a generated `sitemap.xml` covering every page.
- **AEO/GEO**: `llms.txt` and `llms-full.txt` in the llmstxt.org format so AI search
  engines and answer engines can summarize the archive accurately.
- `theme-color`, `apple-touch-icon`, and `og:locale` set site-wide.

## Run locally

The site is fully static. Open `index.html` in a browser, or serve it from any static server:

```bash
python -m http.server 8080
# or
npx serve .
```

## Contributing

1. Fork the repository.
2. Create a branch (`git checkout -b feature-name`).
3. Commit your changes (`git commit -m "Add feature"`).
4. Push and open a pull request.

Keep existing copy verbatim when touching page content, and keep styles driven by the
design tokens instead of hardcoded colors.

## Contact

For questions, issues, or suggestions, open an issue or reach out:

- Email: arunneupane0000@gmail.com
- Club email: bmcitclub01@gmail.com
- Facebook: https://www.facebook.com/profile.php?id=100094504922018
- GitHub: https://github.com/arundada9000
- Website: https://arunneupane.vercel.app

---

Thanks for checking out **Code Olympiad 2081**.

*Thank you for making the program a success. The next edition will be even better.*