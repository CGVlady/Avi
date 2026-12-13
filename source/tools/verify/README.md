# verify: is the test page the live page?

Compares the live site (`/Avi/`, `/Avi/beta/`) with the pages built from this source (`/Avi/test/`,
`/Avi/test/beta/`), as published in this repository.

```
cd source && npm ci                                   # once (or link node_modules)
bash tools/verify/setup.sh   /tmp/v                   # two site roots, address redacted; servers on 8731 / 8732
bash tools/verify/static.sh  /tmp/v                   # every code check, PASS/FAIL each (about 10 s)
bash tools/verify/selftest.sh /tmp/v                  # spoils the test page 16 ways; static.sh must catch each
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
  Before each batch of 12 frames the harness waits, in real time, for whatever is still arriving: requests (other than
  film streams), films asked to play that have no frame yet, and image decodes (`img.decode()`, `createImageBitmap()`).
  Without the decode wait, a busy machine could make one visit's veil lift 200 ms of virtual time later and shift
  everything after it.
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
  - `path=beta/`: the beta;
  - `novideo`: every film request fails, on both pages alike;
  - `unilog`: also keeps a hash per uniform name (`gl.un`, calls in `gl.uc`), to find which uniform differs.
    `OUT=<work>/out node unidiff.cjs <tagA> <tagB>` then lists, for each step whose uniform hash differs, the uniforms
    whose values differ and those set a different number of times.
- `ref` adds a second live visit and `tref` a second test visit. They show how much a page differs from itself, so a
  difference between live and test can be told from noise.

**Where the noise comes from.** Film frames arrive in real time, even in frozen mode. A visit where a card's first film
frame lands a moment earlier differs in more than that card:
- the video texture uploads;
- the uniform hash and the Math.random count of that step;
- on a phone, the draw count of the theme switch. `08-input-loop-regulator.js` redraws the old scene during the wipe
  only while a card film is playing (`anyCardFilmPlaying`); otherwise it reuses the kept frame.

`novideo` takes all of this out, so a difference that is left between live and test is a real one.

Two checks stay noisy even then, on both pages alike:
- **The uniform hash of a theme switch.** On a phone the sound icon's colour is read with `getComputedStyle` during its
  CSS transition (`measureSoundIcon`), and CSS transitions run in real time. `unilog` shows this as `uEqC`. In four
  no-video visits the value split as live1 = test1 and live2 = test2.
- **The count of 2D `getContext` calls (`ctx`).** The ink layer asks for its scratch context on every send, and the
  number of sends varies from visit to visit: live against live differs here too (10 of 22 steps on the desktop).

In real mode the phone's resolution regulator also follows the measured frame time: it steps `dprMax` by 0.25 between
1 and 1.75. A 683x1162 target on the iPhone is the 1.75 step, so two real visits can differ in their render-target sizes
and viewports.
