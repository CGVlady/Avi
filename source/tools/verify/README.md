# verify: is the test page the live page?

Compares the live site (`/Avi/`, `/Avi/beta/`) with the pages built from this source (`/Avi/test/`,
`/Avi/test/beta/`), as published in this repository.

```
cd source && npm ci                                   # once (or link node_modules)
bash tools/verify/setup.sh   /tmp/v                   # two site roots, address redacted; servers on 8731 / 8732
bash tools/verify/static.sh  /tmp/v                   # every code check, PASS/FAIL each (about 10 s)
bash tools/verify/selftest.sh /tmp/v                  # spoils the test page 14 ways; static.sh must catch each
bash tools/verify/run.sh     /tmp/v 2 desk:frozen:main:ref iphone:frozen:core:hash=cones ...
```

**static.sh**
- Rebuilds both pages from source and checks they are the published ones byte for byte.
- Checks the contact address is in the same places as on the live page.
- Compares each part of the page: markup, CSS, `abr.js`.
- Compares the head script as a program (`alpha.mjs`).
- Compares the whole program statement by statement, three.js and GSAP included (`reorder.mjs`, `stmtcmp.mjs`).
- Compares every literal, shaders included (`literals.mjs`), and checks strict mode.

Both comparers count every property of every syntax node: operators, `?.`, prefix/postfix, `var`/`let`/`const`, flags.
An earlier version left the operators out; `selftest.sh` found that.

**run.sh** visits both pages in headless Chromium (`ab.cjs`) and compares each pair (`compare.cjs`, `imgdiff.py`).
- *Frozen* mode puts the clock, the timers, requestAnimationFrame and Math.random under the harness. Both visits then
  take the same steps at the same virtual moments, and their screenshots can be compared pixel for pixel.
- *Real* mode is a normal visit.
- Each step records:
  - the whole DOM, the layout of every element, ARIA, text, storage, listeners, new globals;
  - the canvas size and pixel ratio, the videos, the audio, the GSAP timelines;
  - the WebGL draw calls, a hash of every uniform value, textures, viewports, extensions;
  - timers, Math.random calls, requests, console messages, errors;
  - a screenshot.
- Flows:
  - `main`: about 20 steps — scroll or swipe, hover, open, scroll inside, next, close, theme, sound, FULL, profile,
    newsletter, language, resize;
  - `core`: the short version of `main`;
  - `film`: the project film player;
  - `lose`: the WebGL context is lost.
- Options:
  - `reduced`: reduced motion;
  - `seed=returning`: a returning visitor;
  - `hash=<slug>`: a deep link;
  - `scheme=light`;
  - `dsf=2`: a Retina desktop;
  - `path=beta/`: the beta.
- `ref` adds a second live visit. It shows how much the live page differs from itself, so a difference between live and
  test can be told from noise.
