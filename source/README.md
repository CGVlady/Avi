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

## Stage 2 (12 Dec 2026): our program apart from the libraries

- `src/parts/*.js` (was `src/site.js`) — our code only (~15 300 lines), an ES module that imports `three` (r186.1) and `gsap` 3.15.0
  (`CustomEase`, `SplitText`) from npm. The library code was told apart from ours by fingerprints of every top-level
  declaration against the libraries' own build (`work/` scripts in the restore notes); the 37 library names our code
  uses are now `THREE.Vector2`, `THREE.ShaderMaterial`, `gsap`, … `node build.mjs` bundles it (esbuild).
- `src/app.js` stays as the one-file reference (`APP=app.js node build.mjs` builds the page from it).

Checked: the page built from `src/site.js` passes the same smoke test as the live site (Android and computer: 0 errors).

## Stage 4 (12 Dec 2026): the fixes made on the live page after 19 Nov, carried into the source

In `src/site.js`, each marked `(round 118)`: card films started inside the tap; films spared after a lost video card
for this visit only and never all of them; project pictures retried, the iPhone's refused decode() handled, the open
project's pictures first, `fetchPriority` high, the beta's notes; the plain stand-in; the sharpness trial decided at
once when it plainly fails. `src/abr.js` (films keep up with the connection, GitHub only) is put in by `build.mjs`.

Checked on the page built from this source, the same tests the live fixes passed: smoke (Android, computer: 0 errors);
films blocked until a tap: 0 of 5 → 5 of 5 after it; an old "films spared" left on a phone: 5 films; a lost card in the
visit: 3 films; pictures the browser refuses to decode: 0 stand-ins, all shown.

## Stage 3 (12 Dec 2026): names

All 685 top-level names of `src/site.js` (classes, functions, state, constants, shaders) got names by meaning
(`ribbon`, `sheet`, `press`, `loadPicture`, `drive`, `tagStep`, `RibbonScene`, `SheetPage`, …), read part by part with
the shader comments and the site's behaviour; the eight parts carry a header saying what each holds. The list with what
each name is: `NAMES.md`. Local names inside functions are still the minifier's.

Proof that nothing changed: `tools/alpha.mjs` compares the code before and after naming with every variable replaced by
its own declaration: 139 347 nodes, the same program. The page built from it passes the smoke test (0 errors).

## Stage 3b (12 Dec 2026): the program in eight files

`src/parts/` holds the program in eight files, in the order of `src/parts/ORDER`:
`01-boot-pictures-ribbon`, `02-sound-portal`, `03-list-text-page-compositor`, `05-ink-loader-grade`,
`06-veil-renderer-theme`, `07-transitions-film`, `08-input-loop-regulator` (+ `00-imports`). They are one program in one
scope, as the original was after bundling: `build.mjs` joins them in that order and bundles the libraries. Checked: the
page built from the eight files is byte-for-byte the page built from the one file.

## Next stages
3. Name the local variables inside the main classes and functions (still the minifier's); real ES modules with imports where the shared state allows.
5. Keep it in a private repository from then on.
