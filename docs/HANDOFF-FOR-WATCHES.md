# VLADYONE portfolio → watches site: how the 2D-in-WebGL interface is made

From the session that built the portfolio (cgvlady.github.io/Avi), at the owner's request (7 Dec 2026): everything
that makes its flat elements (cards, pages, pictures, buttons, text) live in one WebGL canvas with paper/jelly
physics, so the watches site can set its 2D elements up the same way.

**Honest note on sources.** The portfolio's TypeScript source was lost with a container reset (27 Nov). What is
exact: the shaders (`docs/shaders-from-build.txt`, 32 blocks taken from the built page with their comments) and
the numbers below that are quoted from the build. The JS is only in the minified page (`index.html`); property
names survive minifying, so searching it for a uniform (`uRect`, `uVel`, `uBulge`…) finds the code that drives it.
The shared playbook skill `vladyone-web-playbook` (references/motion.md, performance.md, automation.md) has the
process and the timing numbers; this file is the detail behind them.

## 1. The model: one canvas, the DOM as a skeleton

- **One full-screen WebGL2 canvas** (three r186, `#gl {position:fixed; inset:0}`) draws everything: ribbon, cards,
  open pages, pictures, the FULL list, portals, buttons' text, the film player. The page never scrolls
  (`body{overflow:hidden}`, `#stage{touch-action:none}`), so browser bars never fold and the canvas never resizes
  (no render-target rebuilds — the same lesson as your V49.77).
- **The DOM stays for layout, accessibility and events**: real `<button>`s, headings, `aria-*`. Their boxes are
  measured at layout time only (resize, show, text change — never in the frame) and kept.
- **DOM text is printed into textures** ("ink"): each label/heading is drawn once into a canvas (font, size, the
  page's look and language), uploaded behind the loader or at a quiet moment, then drawn as a quad at the measured
  box. `html.ink-gl` hides the DOM copies (`opacity:0`), so what you see is the WebGL copy that can bend, dent,
  swell and be clipped with the paper. Printing is never done mid-animation on phones (it stalls); pages are
  pre-printed.
- **Pixel camera, y down.** Every flat element is a quad positioned in CSS px:
  `vec2 px = uRect.xy + q; gl_Position = vec4(px.x/uView.x*2.-1., 1.-px.y/uView.y*2., 0., 1.);`
  with `uRect = (centre x, centre y, width, height)` and `uView` = canvas size in CSS px (block 16). Rounded
  corners and soft edges are signed-distance functions in the fragment shader (block 13: rounded box with a radius
  and a wobble, `1` inside, `0` past the soft px). One SDF function is shared by the shape and by anything clipped
  to it, so text is cut by exactly the edge that draws the paper.

## 2. Physics of flat elements (numbers from the build)

All springs are integrated in **sub-steps of at most 1/120 s** so a slow frame never throws them:
`n = max(1, ceil(dt/(1/120))); h = min(dt, 0.1)/n; repeat n: v += (k*(target-x) - c*v)*h; x += v*h`.

- **Picture following the pointer (FULL page hover, block 16–17):**
  - position spring k 110, c 10 (under-damped: overshoots the pointer and swings back);
  - size pops in past its place: spring k 170, c 12 on `show` (0→1), width `w = min(W*0.3, 460) * (0.7 + 0.3*s)`;
  - turn ("print held by its top, swinging"): goal `clamp(vx*0.00012, ±0.22)` rad, spring k 90, c 9;
  - in the vertex shader, **elastic stretch along the velocity and narrower across it**:
    `st = min(speed*0.00014, 0.27); along = dot(q, dir); q += dir*along*st - (q - dir*along)*st*0.45;`
  - **jelly**: the middle leads, the corners lag: `r = (uv-.5)*2.; q -= uVel*0.02*dot(r,r)*0.5;`
  - the turn is applied after the stretch; velocity is clamped ±3000 px/s before it reaches the shader.
- **"close" pill following the cursor over the film:** spring k 240, c 15; stretch by speed up to 30 %; jelly when
  it stops; a 38 px round pill, the word in lower case in the page's language.
- **Cursor dent ("glossy paper dent"), block 22:** a small spring field on a grid, not a sprite. The push follows
  the hand (the real pointer, not a floating tip); press 0..1 is how hard it presses now; the field relaxes with its
  own damping (`uK0`, `uKF`, `uDamp`, `uRelaxV`, `uDt`). Everything drawn on paper reads this height field, so text
  and pictures dent together with the paper. On the FULL page the names **swell (convex) under the pointer**
  instead (block 15: where, how far, how much).
- **Ribbon of cards (blocks 7, 9):** the band bends only (no twist), an S along the band proportional to speed,
  cards follow the band's own material coordinate. Swipe/drag has inertia and a magnet snap to the card;
  grabbing while it still glides is allowed; the turn to the next card is a spring that lands with a small bounce;
  the band's sides keep wobbling a moment after landing (jelly). Hover: the card comes forward a little.
- **Interruptible everything:** a new state starts from the current value and velocity, never restarts.

## 3. Opening a canvas (card → page), and the other transitions

- **Card → page ("paper flight")**, block 9/10/32: the card's own quad flies and grows to the page's box
  (`uFly` 0→1). During the flight a **wave runs through the paper** and it is **convex (bulging)**; it lands as a
  flat sheet. Closing runs it back with the sheet **pressed in (a dent)** (`uClose`: "1 while the page closes:
  the sheet is pressed in"). The relief is a height field solved per pixel (block 32: "the sheet at p: x its
  height, yz its slope"), lit as glossy paper; the shadow (block 11) falls away from the sheet like a blur.
- **The page's content** (title, text, chips, pictures) is printed and **comes up from below with a deformation**,
  one after another; the content is clipped by the bowed edge of the sheet (the same SDF as the sheet).
- **Timings (playbook):** open 0.9 s, close 0.8 s (×1.4 / ×1.3 on the vertical phone ribbon). Buttons appear
  0.95 s `power3.out`, staggered 0.1 s, delays from the text's start [0.32, 0.44, 0.5] (open) / [0.25, 0.35, 0.4]
  (switching pages); leave 0.42 s `power2.in`. Labels and arrows of the ribbon: leave 0.42 s, return 0.95 s after
  0.25 s, `expo.out`.
- **Switching pages with a drag**: the open pages lie in a row; a drag bends the sheet like a bow (rubber tension at
  the edge, content never past the sheet's edge), with a magnet hold and a springy landing.
- **Theme switch** (block 30, `HAS_WIPE`): the old look is drawn live under the new one; the border between them is
  a convex wave with a neumorphic band (lumps moving along it). The **language switch** uses the same wipe with
  variants (`TONGUE_EMBOSS`, `TONGUE_NEON`, `TONGUE_RELIEF`…), softer waves; names in the FULL list change through
  the wave.
- **Film (Watch video):** the button grows into the film as a paper sheet; the controls bar comes out of the
  button's own word and sign (printed once, hidden `#film-glyph`); the scrubber is a filmstrip drawn in WebGL;
  full screen on a phone turns the film as elastic glossy paper; switching projects with a film crossfades it.
- **Loader:** a neumorphic band/ring (blocks 26, 31) with the count in the middle; the site is revealed through a
  wave from the loader; nothing is compiled or loaded after it.

## 4. Shaders: variants, warm-up, and the crash to avoid

- **One shader per job, variants by `#define`**, chosen every frame exactly as the uber-shader would branch
  (uniform values compared through `Math.fround`, as the GPU sees them) so the picture is identical to the pixel.
  Code a pixel does not run still costs (registers): the page compositor (block 23, ~56 KB) has `CALM`,
  `FX_MORPH`, `FX_STRIP`, `FX_RUBBER`, `HAS_FILM`, `HAS_FX`, `HAS_HOLE`, `HAS_LAY`, `FILM_REST`; the portal (14) has
  `SHUT`; the card print (10) has `PAPER`, `EDGE_IN`.
- **Every variant is compiled and drawn once behind the loader** (`KHR_parallel_shader_compile` when there is one).
  On Chrome/Mac (ANGLE on Metal) a program is translated **at its first draw, not at compile**, so a warm-up must
  draw (1×1 is enough), and check `gl.getError()` after each step.
- **The crash we found (Chrome 157, Apple M4):** one variant (`HAS_FILM + FX_MORPH + FX_STRIP + FX_RUBBER + CALM`)
  failed at its first draw (INVALID_OPERATION, then the GPU process was lost); after 3 losses Chrome turns WebGL
  off until it is restarted (Cmd+Q). Fix: on Chromium desktops that combination uses the full (non-CALM) variant.
  Found only with a **"black box"**: a ring of the last rare GL calls (shaderSource/compile/link/useProgram/
  texStorage/texImage…) and a ring of per-frame calls, plus `mark(step)` = `getError()` after each warm-up step,
  dumped into the visit report on `webglcontextlost`.
- **Context loss:** `preventDefault()`, write the report first (wait up to 4 s for it), then reload; limit reloads
  through sessionStorage. Without waiting, the reload cut the report and we saw nothing.

## 5. Pictures and video as textures

- **Pictures:** `new Image(); decoding="async"; fetchPriority="high"; await img.decode()` — but **if `decode()` is
  refused** (the iPhone's built-in browsers, the Google and Claude apps, do it for pictures that load all right),
  wait for the `load` event and use the picture anyway; retry a failed one at 1.5, 4, 9 s; the last stand-in is
  plain (never a file name). This applies to your SVG→`img.decode()` text textures too (your V49.80 took it).
- **Phones:** a picture starts downloading and uploads only at a quiet moment (not dragged, speed ~0, 0.7 s since
  the last input), except the open page's own pictures, which go first. Uploads are budgeted per frame.
- **Video on cards:** `VideoTexture` created on `playing` (via `requestVideoFrameCallback`), uploads shared fairly
  between films (oldest first, twice the budget at half rate); films start inside the tap itself when the browser
  blocks autoplay (power saving); after a GPU loss the films are spared to 3, then 1 — for that visit only.

## 6. GSAP and the frame

- **GSAP drives the DOM; uniforms are driven by the same clock** in the frame (in the test build one clock for
  both: `?qa` + `advance(s)`), so DOM and WebGL never drift apart.
- `overwrite:"auto"` for interruptible tweens of one property. **Trap:** `gsap.killTweensOf(el)` does not remove a
  not-yet-started tween of a `stagger` on one of the targets — kill them all: `for (const t of
  gsap.getTweensOf(els)) t.kill()`. A leave must kill the appear, or the longer appear keeps writing after it.
- No layout reads in the frame after style writes; no allocations in the hot path; write a style only when it
  changes; resize at most ~11 times a second while a window is dragged, the last size always.
- `prefers-reduced-motion`: the end state at once.

## 7. How it was proven

- A frozen-time test build (`?qa`, `advance(seconds)`) gives deterministic frames → pixel diffs against the last
  version; frame strips every 0.05–0.1 s for every animation before it ships.
- Real visits write a report into the beta artifact's database by themselves (no copy button): frames late per
  section and sharpness, notes ("films spared", "pic slow", "gl lost" + black box), errors.
- Tools of the last round (patch scripts and Playwright checks): `tools/` in this repository.

## Where to read

- `docs/shaders-from-build.txt` — the shaders. Map: 4–5 live flow and gloss; 6–7 the ribbon's band (shape, lean,
  twist, lift, wring at rest); 9 a card on the ribbon (fly, close, lift); 10 the card's print (`PAPER`, `EDGE_IN`);
  11 its shadow; 13 rounded box SDF with wobble; 14 the portal (newsletter/profile, `SHUT`); 15 the FULL list
  (reveal, swelling under the pointer); 16–17 the hover picture (elastic, jelly, swing); 18–20 neon and glow;
  21 a picture on its way; 22 the cursor dent field; 23 the page compositor (dips, film, bar, variants);
  26 and 31 the loader; 27–29 bloom; 30 final pass (bloom, grain, vignette, colour split, theme and language wipes);
  32 the sheet's relief.
- `index.html` (built page): search a uniform's name to find the JS that moves it.
- Skill `vladyone-web-playbook`: motion.md (numbers), performance.md, automation.md.
