# VLADYONE portfolio — restored source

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
- `build.mjs` — `node build.mjs` writes `dist/index.html` (esbuild minify); `BETA=1 node build.mjs` writes the beta, `dist-beta/index.html` (stage 5). The contact address is not kept in the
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

## Stage 5 (12 Dec 2026): strict mode, the live order, and the beta from the same source

Two independent checks (a second reviewer with its own tools, and `tools/stmtcmp.mjs`) compared the page built from
this source with the live one statement by statement. They found one real difference, now fixed: **strict mode**. The
live program starts with `"use strict"`; esbuild drops it when it bundles modules into one function, so `build.mjs` puts it
back. Also matched to the live page: SplitText is loaded before CustomEase, and `src/early.js` (black box, easing,
device flags, the beta's probe) is imported first so it runs before three.js and GSAP, as it did live.

**The beta** is built from the same source: `BETA=1 node build.mjs` writes `dist-beta/index.html` (the GitHub beta at
`/Avi/beta/`, the page inside the artifact-style shell of `src/page-beta.html`). The beta-only code was taken from the
live beta page itself, with its names mapped to ours through the 742 statements the two builds share
(`tools/betamap.mjs`, `tools/betarename.mjs`, `tools/insert-beta.py`). It stays behind `__BETA__`, a build constant:
- `VisitReport`: the visit report, written to the beta artifact's database (collection `visits`). The label is
  `BUILD_LABEL`, or `beta` + `git describe`.
- the frame probe: the wrappers that count time in rAF, events and timers (they must be in place before GSAP wakes its
  ticker while loading); `makeFrameProbe`, the strip of frame bars at the top left; `probeFrame`; `sectionLabel`.
- the bench: `bench`, `BENCH_STEPS`, `benchStep`.
- the BETA toolbar (`betaPanel`: Paper, Page, Tempo, Language, Frames) and `window.__holm`.
- `QA` (`?qa` on the beta). The tests step the frames themselves through `window.__holm.advance`. On the main site
  `QA` is always false; it was named `DEBUG_GL` before.

With `__BETA__` false, esbuild leaves all of it out.

Checked:
- **Main.** Built before and after the beta code went in, it is the same program (`SPLIT=1 tools/alpha.mjs`: 377 568
  nodes). Against the live main page (`tools/stmtcmp.mjs`), 1 961 of 1 961 aligned statements are identical. The only
  other difference is the picture loader, which was patched by hand on the live page; read line by line, it is the same
  except for `(e && e.name || "")` vs `(e?.name || "")`, which give the same text for every value.
- **Beta.** Against the live beta, 1 982 of 1 982 aligned statements are identical, with the same loader difference.
- **Page.** The markup, `abr.js` and the beta's shell are byte for byte the live ones. The head script is the same
  program. The CSS is the same; since `9b5529c` the line breaks around it are the live ones too (see Stage 7).
- **The second reviewer** got the same results: main 1 961/1 962 units, beta 1 980/1 981, with the same names, literals
  and globals.
- **Order.** Still different from live: 36 of our statements ran between three.js and GSAP on the live page and now
  run after GSAP. They only declare functions and data and read settings, with nothing the libraries touch while
  loading, so the move cannot be seen.

`tools/stmtcmp.mjs` aligns the top-level statements of two builds by their shape. It then compares each pair with
variables replaced by their declarations and prints what differs. `tools/reorder.mjs` puts the live program's library
code where this build puts it. Both read the minified page script. For them, "var a, b" is the same as "var a; var b",
"x => void e" the same as "x => { e }", and "if ((a, b)) S" the same as "a; if (b) S".

## Stage 6 (13 Dec 2026): test copies on GitHub, and a check in the browser

The pages built from this source are published next to the live ones, to compare side by side:
- `https://cgvlady.github.io/Avi/test/`: main, from `dist/index.html`;
- `https://cgvlady.github.io/Avi/test/beta/`: beta, from `dist-beta/index.html` (`BUILD_LABEL="beta source 9b5529c"`; it was
  `bf02f53` until Stage 7).

`tools/publish-test.mjs` writes them. Each is the built page plus three things only: `<base href="/Avi/">` (main only;
the beta shell already has it), `<meta name="robots" content="noindex">`, and the contact address in place of
`__CONTACT_EMAIL__`, read from the live page at run time, never stored or printed. The script checks that undoing these
gives the build back byte for byte. The live pages `/Avi/` and `/Avi/beta/` are not touched.

A third reviewer compared the live page with this build in a browser: headless Chromium on a software GPU, desktop,
Pixel 5 and iPhone 13, about 60 runs.
- Shaders are byte-identical: desktop 66 compiled / 55 distinct, phones 108 / 99.
- No errors, no exceptions (debugger pausing on all), and the same requests.
- Frozen time (virtual clock, frames stepped by hand): the DOM is identical at every step on all three devices.
  Screenshots are pixel-identical apart from one film frame, which varies the same way between two live runs.
- Real time (20–22 steps: open, close, FULL, profile, newsletter, language, resize, theme, sound): the DOM is identical.
- Static: 2 955 functions and 1 962 statements are the same program under a one-to-one renaming of 12 227 variables.
  All 3 317 distinct literals are identical.

It found the same two differences as before (the 36 statements that run after GSAP, and the loader's `e?.name`). Neither
showed any effect.

**Full code check of the published pages.** The files were downloaded from GitHub and the address was redacted.
- Without the three inserts, `/Avi/test/` is `dist/index.html` byte for byte and `/Avi/test/beta/` is
  `dist-beta/index.html`. `/Avi/` and `/Avi/beta/` are the live copies every earlier check used.
- Markup: identical. CSS: the same rules; only the line breaks after `<style>` and before `</style>` differed. Stage 7
  made them the live ones.
  `abr.js` is identical. The head script is the same program (`SPLIT=1 tools/alpha.mjs`: 140 of 140 nodes).
- Program, three.js and GSAP included (`tools/reorder.mjs` with `EARLY=1`, then `tools/stmtcmp.mjs`): all 1 962
  statements of the main page are identical. This is after the one known rewrite in the live loader,
  `(e && e.name || "")` → `(e?.name || "")`, is normalized; the two give the same text for every value. The only things
  left are 5 empty `;` statements.
- Beta: 1 982 statements are identical. The one that differs holds the build label: live `beta r114-46-g536571f-dirty`,
  test `beta source bf02f53` (now `beta source 9b5529c`).
- Literals (`tools/literals.mjs`, every string, number and regex, the 87 shader-bearing strings included): main 3 292
  distinct, 0 differ; beta 3 420 distinct, only the label differs. Both programs start with `"use strict"`.
- Size: 1 027 768 vs 1 035 847 bytes. Over the network (gzip, as GitHub serves it) that is 316 280 vs 317 416 bytes.

**Performance** (`tools/perfab.cjs`, summary `tools/perfsum.py`, data `tools/perf-2026-12-13.jsonl`). Live and test
alternated, 3 runs each, on desktop 1440×900 and Pixel 5. Headless Chromium on a software GPU, so about 3 frames/s on
desktop and 8–25 on the phone. For that reason the work per frame is compared, not the speed.

| | desktop live → test | phone live → test |
|---|---|---|
| shaders compiled / programs at load | 66 / 33 → 66 / 33 | 108 / 54 → 108 / 54 |
| texture uploads by the unveil | 604–612 → 605–611 | 474–475 → 474 |
| script time until the unveil | 2.0–2.5 s → 1.9–2.3 s | 1.6–1.9 s → 1.7–2.0 s |
| JS heap | 7.1–8.0 → 7.1–7.7 MB | 7.6–8.1 → 7.6–8.3 MB |
| draws per rAF callback, idle | 30.5 → 30.0 | 11.5–13.6 → 11.2–14.8 |
| draws per rAF callback, project open | 26.2–27.5 → 24.5–27.6 | 5.8–6.4 → 6.3–6.4 |
| script ms per rAF callback, idle | 13.5–15.1 → 12.7–14.7 | 7.6–9.3 → 7.2–10.3 |
| canvas pixel ratio | 1 → 1 | 2 → 2 |

- **Desktop draws (30.5 vs 30.0).** This is not different work. Counted per animation frame, both pages have the same
  kinds of frames: 33 draws (most), 34, and a periodic 42. A second pair of runs came out the other way (30.8 vs 31.1).
  The average depends on how many 42-draw frames fall into the 20-second window.
- **DOM nodes.** The test page has 4 more: the inserted `<base>` and `<meta>` and their line breaks.
- **One desktop run.** 996 nodes with a project open: the tap hit a different project (the ribbon was elsewhere).
- **Frozen time.** The third reviewer's frozen-time runs gave identical draw calls at every step on all three devices,
  for the same build.

## Stage 7 (13 Dec 2026): a full recheck, and the line breaks made the live ones

**The one real difference found.** The build put the inline style and scripts straight after their opening tag; the live
page has a line break there, and two before the closing `</style>` / last `</script>`. The rules and the program were
the same, but the beta's body text (it holds the `<style>`) differed at every browser step. `build.mjs` now writes the
live line breaks (`9b5529c`), and the test copies were rebuilt and republished from it (`8983fb1`). Downloaded from
GitHub afterwards, `/Avi/test/` and `/Avi/test/beta/` are byte-identical to the local files; `/Avi/` and `/Avi/beta/`
are unchanged.

**Code checks** (`tools/verify/static.sh`, now stricter: CSS byte for byte, and the whitespace at both edges of every
inline script): 28 PASS, 0 FAIL on the new pages. `tools/verify/selftest.sh` spoils the test page 16 ways (two new: the
line break after `<style>` and those before the last `</script>`); all 16 are caught.

**Browser** (`tools/verify/run.sh`, frozen time, `novideo`). Live vs test on the new pages:

| run | screenshots identical | DOM, markup, layout, textures, shaders, draws | left over |
|---|---|---|---|
| desktop main, short flow (9 steps) | 9/9 | identical | nothing (0 checks) |
| desktop beta, full flow (22 steps) | 22/22 | identical; the body text 0/22 (it was 22/22 before `9b5529c`) | `ctx`, a music range request, one uniform hash |
| desktop film | 8/8 | identical | one uniform hash |
| Android beta | 8/8 | identical | the sound icon colour (`uEqC`); once −60 draws |
| desktop Retina, reduced motion, GPU lost (helper) | 9/9, 9/9, 2/2 | identical | `uWipeT` after the loss, a music range request |
| iPhone main (helper) | 20/20 | identical | request order |

Each of these was repeated with a second live visit (`ref`) and a second test visit (`tref`), with `unilog`, and the
uniforms named with the new `tools/verify/unidiff.cjs`:
- every leftover above also shows up between two visits of the same page;
- desktop film: the uniform hash is identical at every step in all six pairings of the four visits;
- Android beta: only `uEqC` at the theme switch, the same between two live visits; the −60 draws did not come back (five
  visits, live and test, give the same counts);
- `uWipeT` after a lost GPU has a different value in each of four visits; the extra `forest.mp3` range request also
  appears between two live visits.

**Harness fixes found on the way** (all in `tools/verify/`): `novideo`, `ref`/`tref`, `unilog` + `unidiff.cjs`; a wait
for pending image decodes before each batch of frames (under heavy load the veil lifted 200 virtual ms late in one
visit); console, requests and texture counts compared as multisets, not in order.

**Size now.** Main 1 027 777 vs live 1 035 847 bytes (gzip 313 607 vs 314 708); beta 1 041 351 vs 1 049 477
(gzip 319 377 vs 320 326). The address is redacted in all four.

**Not verified:** a real GPU, Safari or a real iPhone, a 120 Hz screen, sound by ear. What makes the dent field ("press")
sleep once during load in some visits (−3 257 draws, seen once on a live and once on a test visit) was not traced; it
happens on both pages.

## Next stages
3. Name the local variables inside the main classes and functions (still the minifier's); real ES modules with imports where the shared state allows.
5. Keep it in a private repository from then on.
