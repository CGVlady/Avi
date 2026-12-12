# VLADYONE portfolio — restored source (stage 1)

The original TypeScript project (`holmchrome-site`) lived only on the session's cloud machine with a local git and was
lost when that machine was replaced (between 19 and 27 Nov 2026). No archive or copy was found (this machine, GitHub,
Google Drive, Notion). This folder rebuilds the source from the published page of the end of round 118
(`git show da6c7bc:index.html` in this repository), the last build made from the original source.

## Stage 1 (12 Dec 2026): a source that builds the same site

- `src/page.html` — the page's markup (the original, with three placeholders for the parts below)
- `src/head.js` — the first script (theme before the first paint), made readable
- `src/style.css` — all styles, made readable
- `src/app.js` — the whole program, made readable (prettier): our code, three.js r186.1 and GSAP 3.15.0 in one file.
  The shaders inside are exact, with every comment. JS names are the minifier's (short); logic, numbers and strings
  are exact.
- `build.mjs` — `node build.mjs` writes `dist/index.html` (esbuild minify). The contact address is not kept in the
  source: set `CONTACT_EMAIL=… node build.mjs` for a page to publish; without it a placeholder stays.

Checked: the rebuilt page passes the same smoke test as the live site (Android and computer emulation: opens, 5 of 5
card films playing, a project opens and closes, FULL page, theme switch, 0 errors).

### Map of `src/app.js` (line numbers)
| lines | what |
|---|---|
| 1–284 | ours: GL black box, easing helpers and curves, visit report, frame probe |
| 285–21082 | three.js r186.1 |
| 21083–25311 | ours: shared GLSL pieces, ribbon/cards, list, press, etc. |
| 25312–~29760 | GSAP 3.15.0 + CustomEase + SplitText |
| ~29760–38426 | ours: the site (main loop, pages, film, waves, loader, regulator, films, pictures) |

## Next stages
2. Take three.js and GSAP out of `app.js` and import them from npm (map the minified names to their exports).
3. Split our code back into modules (ribbon, press, list, ink, film, report, black box, main…) with real names,
   each step rebuilt and checked against the live site.
4. Carry the round-118 fixes made later on the built page (`tools/*.py`, `tools/abr.js`) into the source.
5. Keep it in a private repository from then on.
