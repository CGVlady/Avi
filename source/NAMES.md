# Names given to the restored program (stage 3)

Each top-level name of `src/site.js`, the minifier's name it replaced, and what it is. Names marked `?` are best guesses.

| name | was | what |
|---|---|---|
| `activeDrive` | `Jc` | running gsap tween of the current transition, or null |
| `activeFilm` | `Yt` | film of the current page that is not leaving |
| `addBump` | `Fc` | adds a gaussian bump at an angle into harmonic arrays |
| `afterDrive` | `ci` | wraps a click handler so it waits for the running transition |
| `afterGlLost` | `ug` | fixed name |
| `allInks` | `Fd` | all ink printers (UI + sheets) |
| `allocateTargetStep` | `$a` | allocates one render target size per call; returns true if it did work (warm-up step) |
| `animateThemeIcon` | `c3` | sets aria-label and tweens the icon to light/dark |
| `anyCardFilmPlaying` | `Z3` | some card film has a texture and is playing |
| `anyFilm` | `kd` | true if any film slot is on |
| `applyDprDown` | `cP` | lower the pixel ratio at a quiet moment |
| `applyDprUp` | `uP` | raise the pixel ratio at a quiet moment |
| `applySize` | `z1` | apply window size to renderer, targets and all layers |
| `applyTextTransform` | `SC` | applies CSS text-transform to a string |
| `applyThemeColours` | `$0` | pushes theme colours to ribbon, list, compositor, wipe, sheets |
| `applyWantedTurn` | `Cb` | runs a queued turn request |
| `arrowsEl` | `J0` | ribbon arrows element |
| `arrowsEnabled` | `u1` | arrows are configured to show |
| `autoplayBlocked` | `lh` | (fixed) |
| `BACKGROUND` | `$r` | page background colour: rgb, hex, light flag |
| `BAND_BLOW_GAIN` | `il` | how much the band blows up with the burst |
| `BAND_BURST_SECONDS` | `D0` | length of the loader band's burst-out |
| `BAND_DAMPING` | `CC` | band shape damping |
| `BAND_HARMONICS` | `Yi` | number of Fourier harmonics of the loader band's ring shape |
| `BAND_HEAD_BURST_SPEED` | `TC` | extra head speed during burst |
| `BAND_HEAD_FORCE` | `j_` | push strength of the head bump on the band |
| `BAND_HEAD_SPEED` | `EC` | angular speed of the band's travelling head at rest |
| `BAND_HEIGHT` | `nl` | relief height scale of the loader band |
| `BAND_LOOP_LENGTH` | `Kx` | length of the whole loop of cards |
| `BAND_SHAPES` | `Tm` | band shape ids: sweep, arc, flat |
| `BAND_SPAN_BASE` | `AC` | base angular span of the head bump |
| `BAND_SPAN_PROGRESS` | `RC` | span added by loading progress |
| `BAND_STIFFNESS_BASE` | `Q_` | spring stiffness of harmonic 0 |
| `BAND_STIFFNESS_GROWTH` | `L0` | stiffness growth per harmonic (squared) |
| `bandAtGlsl` | `td` | GLSL: evaluates the band's Fourier harmonics at an angle (height, slope, radius, its slope) |
| `BandFlex` | `xf` | wave simulation of the ribbon's material: push, press and turn, uploaded as a float texture |
| `bandGlsl` | `X2` | GLSL: the band's centre line, bank, frame and curve lookup |
| `bandHarmonicGlsl` | `UC` | GLSL line for one harmonic term of bandAt |
| `BAR_JELLY` | `qa` | jelly spring of the bar |
| `bezier` | `fh` | cubic-bezier easing factory |
| `bitmapFlipCache` | `N2` | cached promise of the flipY bitmap check |
| `bitmapFlipWorks` | `O2` | test whether createImageBitmap flipY works correctly |
| `blackBox` | `$g` | GL black box: ring buffers of rare and per-frame GL calls plus mark(step), dumped into the visit report |
| `blendRects` | `S3` | blends two rects with stretch |
| `BLOOM_LEVELS` | `N0` | number of bloom down/up levels |
| `bloomDownFrag` | `VC` | bloom downsample |
| `bloomUpFrag` | `GC` | bloom upsample (tent) |
| `blurEmail` | `p1` | blurs the email field |
| `bow` | `en` | spring state of the sheet's bow {x, v} |
| `BOW_SPRING` | `Rd` | bow spring numbers (w, z, land) |
| `bowedClipRect` | `Pd` | clip rect of the sheet with its bow |
| `boxEnds` | `Ab` | end points of a box's long axis |
| `brightPassFrag` | `zC` | bloom bright pass with threshold and knee |
| `buildTextRevealTimeline` | `U_` | GSAP timeline: lines rise, chars fade up, [data-fade] items follow |
| `BULGE_SPRING` | `cc` | spring numbers for the band's bulge |
| `BULGE_WIDTH_SQ` | `wf` | bulge width squared |
| `BUTTONS` | `Yn` | fixed name |
| `cadence` | `ue` | (fixed) |
| `cadenceStep` | `oP` | judge frame cost and lower or raise quality, half rate or lite mode |
| `canvasTexture` | `Em` | premultiplied canvas texture, prepared |
| `capturePlayGlyph` | `Rg` | print the play glyph into its texture and store the piece rects |
| `capturePrint` | `jb` | typesets a project in the clone and captures its ink rect |
| `CARD_ASPECT` | `or` | card width / height 1.528 |
| `CARD_COUNT` | `gi` | number of cards |
| `CARD_GAP_X` | `sy` | gap between cards, world |
| `CARD_HEIGHT` | `Bn` | card height, world units |
| `CARD_PITCH` | `zs` | card width plus gap along the lying band |
| `CARD_PITCH_UPRIGHT` | `Rm` | card height plus gap, pitch on the upright phone |
| `CARD_PRINT_HEIGHT` | `Lo` | height of a card print canvas |
| `CARD_PRINT_SCALE` | `sc` | print scale, reduced on phones |
| `CARD_PRINT_WIDTH` | `gf` | width of a card print canvas, px |
| `CARD_RECT_SAMPLES` | `jx` | sample points along and across a card for its screen rectangle |
| `CARD_SHADOW` | `ko` | shadow reach, back offset, drop and max |
| `CARD_WIDTH` | `vi` | card width, world units |
| `cardFilms` | `Ss` | (fixed) |
| `cardFrag` | `ty` | card fragment shader: print, photo, gloss, reflection, paper |
| `cardFragDefines` | `ny` | extra defines for the card fragment on phones |
| `cardPickFrag` | `Y2` | card pick fragment shader writing the card id |
| `cardShadowFrag` | `$2` | card shadow fragment shader |
| `cardVert` | `Am` | card vertex shader: bend on the band, hover, flight to the page, close dent |
| `CHROMIUM_DESK` | `dh` | Chromium desktop flag |
| `clamp` | `It` | clamp(value, lo, hi) |
| `clamp01` | `Ut` | clamp to 0..1 |
| `clearTextReveal` | `za` | kills tweens of an element and its split parts and clears inline opacity/transform |
| `clipInkTo` | `_r` | clips an element's ink to a bowed shape (sheet slot or UI ink) |
| `clipSheetTo` | `Sd` | clips/translates the page to a rect during the flight |
| `closeAnything` | `_g` | returns to the ribbon from any state |
| `closeFilm` | `Eg` | film back to the page |
| `closeFullList` | `sh` | FULL list back to ribbon |
| `closeProject` | `Od` | page to card flight back |
| `closeRing` | `yl` | ring back to ribbon |
| `COARSE` | `Ae` | coarse-pointer (phone) flag |
| `coarseQuery` | `og` | media query for no hover or coarse pointer |
| `commitSwipe` | `Dg` | commit the swipe to the neighbour sheet with current speed |
| `compileShaderVariants` | `Xx` | compile all variants for the target and the screen, in parallel when possible |
| `compositeTarget` | `hs` | render target the page compositor draws into (MSAA on desktop) |
| `compositeTargetPlain` | `mr` | non-multisampled composite target on phones, else same as compositeTarget |
| `compositor` | `pr` | page compositor (final composite of scene, ink, pages, film) |
| `compositorState` | `Xe` | shortcut for compositor.s |
| `CONTACT_LINKS` | `ff` | profile pane contact links: email, Instagram, LinkedIn |
| `copyFrag` | `WC` | plain copy shader |
| `currentCompositeTarget` | `ub` | picks the composite target for the current mode |
| `cursor` | `it` | DOM cursor element with smoothed and target pointer position |
| `CURVE_BAKE_STEPS` | `ey` | integration steps per baked curve sample |
| `CURVE_HALF_SPAN` | `bf` | half span of the baked curve along the band |
| `CURVE_POINTS` | `_f` | points in the baked centre-line table (4096) |
| `CURVE_TEX_SIDE` | `Zr` | side of the square curve texture (64) |
| `damp` | `st` | frame-rate independent damping factor |
| `dampedStep` | `cd` | damped oscillator step response |
| `dashStyle` | `yd` | line width and glow of dashed ring drawing |
| `QA` | `Zs` | test mode (`?qa` on the beta; always false on the main site): shader error checks, eager warm-up, intro forced, frames stepped by the tests (was `DEBUG_GL`) |
| `decodeForce` | `wm` | src to function forcing a waiting picture to go on |
| `decodeGates` | `Gx` | decodeGates: src to promise that settles when the picture's turn started |
| `DEEPEN_STILL_GAIN` | `yC` | extra dent depth when print is still (FULL page) |
| `DENT_BROADEN` | `sl` | how much deeper dents broaden |
| `DENT_FEELS` | `W_` | soft/medium/deep dent presets (depth, light, size) |
| `DENT_FLOOR_DEPTH` | `ed` | depth where dark-page dents ease off to a floor |
| `DENT_MAP_SIZE` | `$i` | dent map texture width in texels |
| `DENT_PRESS_MIN` | `G_` | dent depth floor while the pointer is pressed on |
| `DENT_SIM_HZ` | `Ic` | fixed step rate of the dent sim |
| `dentFieldFrag` | `xC` | cursor dent height-field spring sim: height, velocity, push lane |
| `displayLooksCapped` | `Ng` | gap statistics show the display runs at about half rate |
| `DPR_STORAGE_KEY` | `zb` | localStorage key of the pixel ratio that held up on this device |
| `dprDevice` | `pl` | device pixel ratio capped at 2 |
| `dprForPixelBudget` | `QC` | pixel ratio that fits a pixel budget, rounded down to quarters |
| `dprInitial` | `Ms` | pixel ratio the renderer starts with |
| `dprMax` | `an` | fixed name |
| `dprMin` | `Za` | fixed name |
| `dprRemembered` | `Vb` | pixel ratio remembered from an earlier visit (0 = none) |
| `drawFilmstrip` | `R3` | draws the filmstrip scrubber |
| `drawTextureOnce` | `ac` | draw a texture into the 1x1 target so it truly uploads to the GPU |
| `drawThemeIcon` | `U0` | writes the theme icon paths (or ink draws them) |
| `drive` | `js` | runs one timed transition with update and complete callbacks |
| `driveTag` | `jc` | label of the running transition (film, unring, fromFull) |
| `driveWaiters` | `l1` | resolvers waiting for the running transition to end |
| `driveWeight` | `o1` | ? strength passed with the running transition, scales its time-uniform pulse |
| `duckMusic` | `ah` | lowers the music while a film plays sound |
| `DURATION` | `Qi` | seconds of each transition (open, close, full, ring, swap...) |
| `durationScale` | `h1` | global multiplier on transition durations |
| `easeClose` | `eo` | page close ease |
| `easeInOut` | `Xd` | ease in-out curve |
| `easeOpen` | `ga` | card-to-page opening ease |
| `easeOpenUpright` | `wi` | upright-phone opening ease |
| `easeOutCubic` | `qd` | cubic ease-out |
| `easeOutExpo` | `wl` | exponential ease-out 0..1 |
| `EDGE_STRETCH_SPRING` | `fl` | spring numbers of the sheet stretch at the ends |
| `edgeStretch` | `As` | state of the rubber stretch of a sheet pushed past its end |
| `elementRect` | `ds` | bounding rect of an element, optionally grown |
| `emailInput` | `Sb` | newsletter email field |
| `EMPTY_BAR_BOX` | `Eb` | empty bar box |
| `EMPTY_RECT` | `gt` | zero rect |
| `END_OP_KEY` | `$_` | serialised end-of-clip op marker |
| `endEdgeStretch` | `B1` | stop the edge stretch and clear clip |
| `endFilm` | `Tg` | releases a film slot |
| `endTrial` | `aP` | stop the trial and fall back to the resting ratio |
| `EVERYWHERE_RECT` | `X_` | huge rect meaning no clip / anywhere |
| `fadeOutText` | `Lc` | short fade-up-out of an element (leave) |
| `fillPaneTexts` | `D1` | fill newsletter/profile pane texts in the current language |
| `FILM_BAR` | `Zi` | film bar height, max width and gap |
| `FILM_BOX` | `Ed` | film box inset, radius and edge |
| `FILM_FADE` | `Mb` | film fade out/in seconds |
| `FILM_KEEP_RANGE` | `Y3` | number of neighbours around the active card whose films play |
| `FILM_RECT_PAD` | `_C` | px padding around film rects used for scissored passes |
| `FILM_SCISSOR_VARIANTS` | `bC` | compositor variant indices that may be drawn only inside film rects |
| `FILM_UPLOAD_ORDER` | `$3` | neighbour offsets in the order films are uploaded |
| `FILM_UPLOADS_PER_FRAME` | `Lb` | max film frame uploads to the GPU per frame |
| `filmAspect` | `Sg` | video aspect ratio |
| `filmBar` | `se` | controls bar state and elements |
| `filmBoxIn` | `w1` | film box and bar placement inside a page |
| `filmCloseButton` | `bg` | ? first button of the film overlay |
| `filmCovering` | `N3` | true when a film fully covers its page |
| `films` | `jn` | the two film slots |
| `FILMSTRIP` | `On` | filmstrip scrubber layout |
| `filmTapStart` | `Q0` | pointer-down record for tap-to-play/pause on the film |
| `FilmTexture` | `ng` | VideoTexture whose update is deferred until sent (fresh flag) |
| `filmUi` | `Ot` | measured boxes of film overlay parts |
| `filmUiEl` | `Vn` | film controls overlay |
| `filmUploadTick` | `Ib` | counter stamping the last upload of each film |
| `FIT_TOLERANCE` | `x3` | ratio tolerance for fitting the film in the foot layout |
| `fitPane` | `eh` | scales the pane to fit inside the ring |
| `fitRectToScreen` | `w3` | shrinks a rotated rect to stay on screen |
| `FLEX_CHANNELS` | `Ca` | three wave-equation channels of the band (speed, stiffness, damping, reach, drift waves) |
| `FLEX_NODES` | `cn` | nodes along the band's flex simulation (512) |
| `FLEX_NODES_OUT` | `Yx` | alias of FLEX_NODES for the uniform |
| `FLEX_SUBSTEPS_PER_SEC` | `B2` | flex simulation steps per second (240) |
| `flexGlsl` | `$x` | GLSL: uFlex texture and flexAt lookup |
| `FLICK_BOOST` | `yf` | flick continues the last swipe within a time |
| `flipBitmap` | `k2` | image to flipped ImageBitmap when supported |
| `flipTimelines` | `nb` | WeakMap: label element -> its running flip (scaleY) timeline |
| `flushUrl` | `d3` | writes the pending url with replaceState |
| `fmt2` | `zn` | number to 2 decimals |
| `focusRingPane` | `v1` | focuses first control of the pane |
| `followSwipe` | `nP` | move the ribbon and bow with the swipe offset |
| `FONT_STACK` | `_m` | font-family stack for printed text |
| `forcePictures` | `Sm` | let the listed pictures go on at once, skipping the upload hold |
| `formatClock` | `P1` | m:ss clock text from seconds |
| `formatDuration` | `C2` | seconds to m:ss |
| `frame` | `cg` | the main per-frame function (updates, then draws) |
| `frameGaps` | `Ks` | recent real gaps between animation frames |
| `frameProbe` | `$1` | optional probe hook with mark and raf |
| `frozenTime` | `wb` | ? time accumulated while the frame is frozen, subtracted from the shader clock |
| `fullListNamesFrag` | `oA` | FULL list names: letter-by-letter reveal, swell under pointer, step-back of unpointed names |
| `fullListVert` | `aA` | full-screen vertex shader of the FULL list names pass |
| `FullListView` | `Rf` | the FULL list page: names printed to a canvas, hover picture, sky stars, lens swell (instance kt/list) |
| `fullscreenQuadVert` | `sA` | vertex shader of a full-screen quad (vUv) |
| `fullscreenVert` | `z_` | full-screen quad vertex shader for the dent sim and compositor |
| `fullscreenVert2` | `HC` | vertex shader of the post passes |
| `getUploadRig` | `zx` | build a 1x1 render target, scene and material that draws a texture |
| `GL_LOST` | `Ka` | fixed name |
| `glBox` | `hl` | fixed name |
| `GLIDE_LANDING` | `Kr` | landing overshoot spring of a glide |
| `GLIDE_LIMITS` | `si` | glide: durations, speed limits and snap thresholds |
| `glLostNow` | `vd` | true while the GL context is lost |
| `glSettledSince` | `W0` | time the first frame/scene settled; GL loss before 8 s is not recovered by reload |
| `glslFloat` | `Pn` | number to 4-decimal string for GLSL source |
| `GLYPH_PIECE_TIMING` | `hd` | per-piece start, run, turn and back timing of the glyph flight |
| `glyphFlight` | `Dt` | per-piece rects, progress and turn of the glyphs flying into the bar, plus the scrub line |
| `glyphRange` | `B0` | DOM Range used to measure single letters |
| `Grade` | `rd` | post-process: scene target, bloom chain, grain, vignette, theme and tongue wave wipes, loader veil |
| `GRADE_TARGET_OPTIONS` | `O0` | render target options (byte or half float) |
| `gradeFinalFrag` | `id` | final grade: bloom, colour split, vignette, grain, theme/tongue wave wipe, veil |
| `growRect` | `la` | rect grown by a margin on every side, rounded |
| `growRect2` | `T3` | partial rect along its long side |
| `GULP_INTERVAL` | `I0` | min/max seconds between gulps |
| `GULP_SECONDS` | `F0` | duration of one gulp |
| `GULP_STRENGTH` | `PC` | strength of the random gulp kick |
| `GULP_WIDTH` | `LC` | angular width of a gulp |
| `H4` | `me` | fixed name |
| `hasCloseTag` | `_l` | ? mouse device, close pill follows the cursor |
| `hasFramebuffer` | `a3` | render target already has its GL framebuffer |
| `hideSheetButtons` | `Kb` | kills appear tweens and leaves buttons |
| `hideVeil` | `q1` | hide the veil and start the report |
| `horizonGlsl` | `Im` | GLSL helper: wobbling round horizon SDF (horizonIn) shared by portal code |
| `HOVER_LIFT` | `ry` | how far a hovered card comes forward |
| `HOVER_TILT_GAIN` | `V2` | hover tilt gain |
| `hoverCapable` | `lg` | true when the device has a hovering pointer |
| `hoveredControl` | `bb` | last hovered button/link/input, for hover sound |
| `hoverPictureFrag` | `cA` | fragment shader of the hover picture: crossfade of two pictures, rounded corners |
| `hoverPictureVert` | `lA` | vertex shader of the hover picture: stretch, jelly, swing, live flow |
| `ICON_PATHS` | `df` | SVG path data for the pane icons |
| `idle` | `$n` | input and quiet-time tracker used to skip frames |
| `initialHash` | `vg` | location hash at load |
| `INK_REUSE_ON` | `jf` | flag: reuse kept ink of unchanged elements (mutation observer, kept map) |
| `InkPrinter` | `Va` | walks DOM roots and prints text/boxes/svg/borders into a canvas for upload as ink textures |
| `InkRevealMap` | `Oc` | class: low-res data texture telling per pixel when text lines/fade items come up from below (lay, play, go) |
| `inkSheets` | `Lt` | phone mode: sheets print their own ink canvases (same as phone flag) |
| `INTRO_RELAY` | `lc` | timings of the band's laying out anew |
| `introEnabled` | `qb` | whether the intro/loader reveal plays |
| `introInkHidden` | `Xb` | intro on phones: ink starts hidden (inkIn = 0) |
| `invertEaseOpen` | `D3` | inverse of the open ease |
| `isDriving` | `et` | true while a transition is running |
| `isLeavingPane` | `Lg` | a transition out of the ring or FULL list is running |
| `isLight` | `En` | current theme is light |
| `isOverFilmTag` | `O1` | pointer is over the open film where the close tag shows (not on bar or keep area) |
| `isPaneOpen` | `Pg` | newsletter, profile or FULL list is the current state |
| `isPhoneLandscape` | `Td` | phone held landscape |
| `isQuietForTuning` | `Vd` | nothing is moving, so quality may change |
| `isSplitPiece` | `Z_` | element is a split-text char/word/line piece |
| `isTurnedPortrait` | `fa` | film turned in a portrait screen |
| `isTurning` | `S1` | turn running or pending |
| `keepReels` | `Bc` | reels to keep |
| `landscape` | `re` | fullscreen turn state of the film |
| `landscapeBarRect` | `b3` | bar rect in the landscape frame |
| `landscapeFrame` | `M1` | screen rect as seen in landscape |
| `LANG_STORAGE_KEY` | `Cx` | localStorage key holding the chosen language |
| `langButtons` | `n1` | language buttons in the tongue switch |
| `langSwitch` | `Y0` | #ui-lang element |
| `language` | `ss` | current language id |
| `lastFrameDrew` | `gd` | the previous frame drew the scene (gaps then include draw cost) |
| `lastHeight` | `H0` | window height at the last size application |
| `lastIdleCheckAt` | `db` | ?counter set to 0, not used here |
| `lastResizeAt` | `V1` | time of the last settled resize |
| `lastRibbonIds` | `dd` | last active and hovered card seen by the frame |
| `lastWidth` | `ol` | window width at the last size application |
| `LAYER_CORNER_RADIUS` | `vC` | default corner radius (px) of a page layer's clip in the compositor |
| `layoutFilmUi` | `Bd` | measures and places the film overlay and bar |
| `layoutRibbon` | `p3` | sets ribbon pitch, box and radius from the page box |
| `layoutSheetReveal` | `Zb` | lays the reveal map of a sheet (text lines, buttons) or falls back to DOM appear |
| `leaveFilm` | `C1` | marks a film as leaving |
| `leavePane` | `Ig` | close the open pane (FULL list or ring) |
| `lerpRect` | `Nd` | interpolates two rects |
| `LIGHT_SCHEME_QUERY` | `ab` | media query string for system light scheme |
| `LINE_DAMPING` | `kC` | damping of the line shape |
| `LINE_FOLLOW` | `NC` | how much the line shape follows the blown shape |
| `LINE_STIFFNESS` | `OC` | spring stiffness of the line shape |
| `LINE_WOBBLE_AMP` | `eb` | idle wobble amplitude of harmonic 3 of the line |
| `list` | `kt` | fixed name |
| `listOpen` | `Di` | true while the FULL list is open or opening |
| `LIVE_AMOUNT` | `Ra` | how alive the pictures are (0 with reduced motion) |
| `liveAtGlsl` | `Oo` | GLSL: liveAt and liveSheen, flow applied and sheen band |
| `liveFlowGlsl` | `No` | GLSL: noise and liveFlow, swirling curl field |
| `liveTimeGlsl` | `qx` | GLSL: uLiveT and pageUV, a website scrolling in its window |
| `liveTimeUniform` | `qr` | shared uLiveT uniform |
| `LoaderBand` | `Qf` | physics of the preloader's ring band: Fourier harmonics, head, gulps, ripples, press |
| `loaderRush` | `V0` | phone loader may run to 100 now |
| `loaderStep` | `dP` | per-frame loader progress and decision to unveil |
| `loaderTime` | `fd` | seconds since the loader began |
| `loadPicture` | `Ei` | load a picture to a texture with retries, decode fallback |
| `loadPictures` | `rg` | (fixed) |
| `loadReel` | `x1` | loads the filmstrip image of a project |
| `loadShown` | `Ya` | smoothed loading progress shown |
| `localizedProject` | `ar` | title/place/text of a project in the current language |
| `magnetEnabled` | `V3` | true when device is neither coarse nor reduced-motion |
| `magnetLast` | `W3` | last inputs of the magnet step, to skip unchanged frames |
| `magnetTargets` | `G3` | top buttons that lean toward the cursor, with quickTo setters |
| `makeCardFilm` | `j3` | (fixed) |
| `makeCredit` | `N1` | build the 'made by VLADYONE' credit paragraph |
| `makeFilmLayerUniforms` | `H_` | fresh set of uniform vectors for one film layer (uFilm0/uFilm1) |
| `makeInkTexture` | `fy` | wraps a canvas as a linear, mip-less CanvasTexture with no colour space |
| `makeLink` | `eg` | create an anchor with aria-label (external ones open in a new tab) |
| `makePortalState` | `hc` | fresh portal/black-hole settings object (on, centre, radius, glow...) |
| `makeSoundSamples` | `cy` | generates noisy impulse responses (room, space) and a noise buffer |
| `markActiveLang` | `i1` | marks the active language button and the id label |
| `markDprDown` | `lP` | ask for a lower pixel ratio |
| `markedAt` | `pb` | ?counter set to 0, not used here |
| `markStop` | `Js` | relaxes gsap lag smoothing for a moment after a stop, logs the stop |
| `maskPathFor` | `lr` | path of a picture's mask image (none: null) |
| `MAX_NAME_ROWS` | `Pa` | most rows of names the FULL list shader handles (uTop/uBot arrays) |
| `MAX_RATIO_UPS` | `G1` | how many times the pixel ratio may be raised |
| `MAX_TIMER_FRAMES` | `X1` | extra timer frames per animation frame |
| `measureGlyphPieces` | `Ag` | split the play button's text into 4/5 piece rects (icon, words, letters) |
| `measureSoundIcon` | `yb` | measures box, stroke width and colour of the sound icon |
| `MID_SPRING` | `j0` | spring of the strip middle |
| `mix` | `ct` | linear mix |
| `moonSunPath` | `l3` | path of the moon turning into a sun disc for a progress |
| `MORPH_SPAN` | `v3` | span of the button to film morph |
| `mouseSwipe` | `Ld` | mouse drag record on the sheet (start, axis) |
| `MOUTH_GAIN` | `tA` | peak gain of the sung vowel voice in the language-switch sound |
| `MUSIC_FADE_IN_SECONDS` | `J2` | time constant for music fade-in after the first start (1.1) |
| `MUSIC_FADE_OUT_SECONDS` | `Q2` | time constant for music fade-out (0.9) |
| `MUSIC_FIRST_FADE_IN_SECONDS` | `j2` | quicker fade-in time constant for the very first start (0.28) |
| `MUSIC_PAUSE_DELAY` | `eA` | seconds after fading out before the music element pauses (2.4) |
| `MUSIC_URL` | `K2` | path of the looping forest music file |
| `MUSIC_VOLUME` | `Z2` | target music loudness (gain squared, 0.14) |
| `NAME_SWELL` | `uy` | FULL list: strength k of the names' swell under the pointer |
| `navButtons` | `Ln` | top-level UI buttons (logo, profile, news, featured, full) |
| `NEIGHBOUR_FLIGHT` | `Xa` | numbers of the flight between neighbouring sheets (w, z, dur, bow) |
| `neighbourPageRect` | `Md` | page rect of the neighbour at a row offset |
| `NEON_RING_COLORS` | `J_` | conic gradient colour stops of neon ring borders |
| `neonPaletteGlsl` | `hA` | GLSL snippet: neon() and neonL() colour palettes (dark/light page) |
| `newsletterField` | `$b` | the .nl-field element |
| `nextFrame` | `fb` | promise resolving on the next animation frame |
| `nextProjectToPrint` | `r3` | nearest project without a valid print |
| `NOTE_ROOT_HZ` | `Cm` | root frequency of the note sound (392 Hz) |
| `NOTE_SCALE_STEPS` | `ly` | semitone steps of the scale the card notes climb through |
| `now` | `Rt` | (fixed) |
| `onGithubPages` | `P3` | true on github.io host |
| `onSystemThemeChange` | `lb` | forgets the stored choice and calls back when the system theme changes |
| `openFilm` | `F3` | watch video, button to film |
| `openFilmShownIndex` | `Fb` | index of the open project whose film texture is currently handed to sheet/list |
| `openFullList` | `Qc` | ribbon to FULL list |
| `openProject` | `ih` | card to page paper flight |
| `openRing` | `vl` | opens newsletter or profile portal |
| `openVeilRing` | `pP` | open the loader ring into the site (wipe) |
| `ORB_CANVAS_PER_RADIUS` | `YC` | orb canvas side as a multiple of the ring radius |
| `ORB_RADIUS_MAX` | `$C` | largest orb ring radius, px |
| `ORB_RADIUS_MIN` | `ib` | smallest orb ring radius, px |
| `ORB_RADIUS_PER_MIN_SIDE` | `XC` | orb ring radius as a fraction of the shorter viewport side |
| `ORB_RISE_TIME` | `qC` | seconds the veil orb takes to rise to full height |
| `orbBand` | `ml` | band state object (quick, blown, line, imp) that drives the orb |
| `orbBandSheetFrag` | `ZC` | fragment shader of the loader orb: the band swelling out of the flat sheet, lit as relief, cover alpha over the page |
| `orbQuadVert` | `KC` | full-square vertex shader of the orb canvas |
| `PAGE_PARTS` | `b1` | page parts made inert during a film |
| `pageBox` | `$s` | the open page's box (x,y,w,h) inset from the screen, smaller margins on phones |
| `PageCompositor` | `Jf` | dent field sim plus final page compositor with variant materials, layers, film, bar, neon, reveal (instance press) |
| `pageCompositorFrag` | `V_` | the page compositor (~56KB): scene+ink+dent, layers, film, bar, morph/strip/rubber, neon, reveal; #define variants |
| `pageOpen` | `Ni` | true while a project page (sheet) is open |
| `pagePrints` | `_d` | Map slug -> pre-printed page texture, sub-rect and key |
| `pageTurning` | `fs` | ?boolean set to false, not used here |
| `paneBox` | `m1` | measured box of the visible ring pane |
| `paneDrag` | `Ad` | pointer-down record that may turn into a ribbon drag from a pane |
| `paperLevel` | `Uo` | paper grey level for theme 0..1 |
| `parseRgbCss` | `mb` | parses rgb()/rgba() text into 0..1 colour |
| `PEEK_PULL` | `z2` | pull of neighbours toward a card peeking from an open page |
| `pendingPrint` | `ca` | ?pending print slot, reset to null |
| `pendingRingPane` | `ll` | ? pane to show after load, or null |
| `photoCoverGlsl` | `ay` | GLSL: cardST, cover-fit of the photo with zoom and parallax |
| `PICK_POLL_SECONDS` | `G2` | seconds of polling for hover pick after the pointer stops |
| `pictureLoaderStarted` | `Bb` | picture loading has started |
| `pictureLoads` | `Lx` | pictureLoads: src to load promise |
| `pictureNow` | `Fo` | loaded picture for a src or null |
| `pictures` | `pf` | pictures: src to loaded {tex, img, aspect} |
| `picturesAllReady` | `Wb` | ?hook that always returns false |
| `picturesSettled` | `$c` | ?warm programs right at start (desktop or debug) |
| `pictureTurn` | `Wx` | promise for a src's decode gate |
| `pictureWaitSeconds` | `t3` | ?number set to 0, never read here |
| `PILL_TIMING` | `ua` | film pill timing: dot grow, run (stretch), appear threshold |
| `pillRect` | `Pb` | rect of the film pill growing from a dot to its full length (left or mid) |
| `planReels` | `U3` | chooses which reels to keep and upload |
| `PLAY_MORPH_ARC` | `Ki` | lift, lag, sag, ripple numbers for the play-to-bar morph |
| `playCardFilm` | `J3` | (fixed) |
| `playGlyphCapture` | `Vc` | print capture of the play-button glyphs into a texture |
| `playGlyphEl` | `md` | DOM element #film-glyph holding the play button's text to capture |
| `playGlyphKey` | `Hd` | cache key of the glyph capture (language, theme, ratio, pieces) |
| `playGlyphPieceCount` | `I1` | 5 pieces on stacked layout, 4 otherwise |
| `playGlyphPieces` | `da` | source rects (uv) of the glyph pieces in the capture, plus cache key |
| `playMorph` | `nt` | state of the sheet's play button flying/morphing into the film bar (and back) |
| `playPill` | `Ii` | state of the pill that appears on the open page's film (alpha, time) |
| `playSheetReveal` | `Jb` | plays the reveal map of a sheet or the DOM fallback |
| `playTextReveal` | `Jo` | plays the prepared reveal (or builds one) for an element after a delay |
| `pointOnCurl` | `_3` | point along the curled strip path |
| `PORTAL_SOUND_VARIANTS` | `nA` | [length, flag, cold/pink/full] combos of portal sounds to pre-bake |
| `PORTAL_TINTS` | `Bo` | rgb tints of the portal ring, cold and pink |
| `portalFrag` | `rA` | fragment shader of the portal black hole: lensing, stars, nebula, neon ring, SHUT variant |
| `PortalPass` | `Tf` | full-screen pass drawing the portal over ribbon/list textures; open and shut materials |
| `preparedReveals` | `Zf` | map element to its prepared (paused) text reveal timeline and width |
| `prepareTextReveal` | `k_` | builds a paused text reveal for an element ahead of time |
| `prepareTexture` | `bm` | texture settings (mipmaps, anisotropy) and queue its upload |
| `preprintProject` | `fg` | prints a project page into the cache |
| `press` | `Ze` | fixed name |
| `PRESS_FORCE` | `FC` | force of a pointer press on the band |
| `PRESS_WIDTH` | `DC` | angular width of the press dent |
| `primeFilm` | `I3` | preloads or drops the video of the open page |
| `printBarStrip` | `A3` | prints bar into a canvas texture for the turn |
| `printCardCanvas` | `Mm` | draw a card's name, number and place into a canvas |
| `printKey` | `Yc` | key of size, theme and language a print is valid for |
| `printSheet` | `X0` | sheet object bound to the clone |
| `printSheetEl` | `Fi` | hidden clone #sheet3 used to print pages off-screen |
| `printSheetInk` | `Kc` | ink printer of the clone |
| `PROGRESS_KICK` | `IC` | kick on the blown-up shape per loading progress step |
| `PROJECT_ROWS` | `R2` | raw project rows: title, client, year, upright flag, duration, text |
| `PROJECTS` | `tt` | project list built from the rows (takes, video, reel, loop) |
| `pumpUploadQueue` | `D2` | per-frame pump running queued uploads within the budget |
| `queryOne` | `Ve` | document.querySelector shortcut |
| `queuedAction` | `Z0` | one action deferred until the running transition ends |
| `queueUpload` | `vf` | add an upload job and start the pump |
| `QUIET_ATTR_RE` | `MC` | attributes whose changes do not need a reprint (inert, tabindex, role, title, most aria) |
| `rafBound` | `wP` | requestAnimationFrame bound to window |
| `ramp` | `Ne` | 0..1 ramp from an edge over a width |
| `rayToScreenEdge` | `Rb` | distance along a ray to the screen edge |
| `readSavedLanguage` | `P2` | read the saved language, default en |
| `recordFrameGap` | `xP` | record a gap before unveiling |
| `rectCentre` | `gg` | centre point of a rect |
| `rectOfDomRect` | `Y_` | DOMRect to plain {x,y,w,h}, rounded |
| `rectToBox` | `Tb` | rect to centre box with angle |
| `rectToClip` | `mg` | pixel rect to clip-space box |
| `REDUCED` | `oe` | prefers-reduced-motion flag |
| `reelPlan` | `k3` | last reel selection signature |
| `reels` | `dl` | map of reel url to image and texture |
| `reelState` | `xr` | which reel is uploaded |
| `regulator` | `qt` | frame regulator for slow-held displays: timers, owed time, drawn count |
| `relabelProjectButtons` | `z3` | re-label screen-reader project buttons after a language change |
| `releaseSwipe` | `zd` | let go: spring the swipe back to rest |
| `reload` | `hb` | fixed name |
| `reloadStarted` | `k0` | a reload after GL loss has already been started |
| `rememberDprMax` | `hg` | stores the current top pixel ratio for next visit |
| `rememberThemeChoice` | `ob` | stores chosen theme together with the system theme at that time |
| `rememberTime` | `T1` | saves current time of a film |
| `renderCount` | `K3` | count of full scene renders |
| `renderer` | `pt` | fixed name |
| `report` | `rn` | visit report (fixed) |
| `resetTurn` | `E1` | resets the turn state |
| `resizeRafId` | `z0` | pending resize animation frame |
| `resizeRenderTargets` | `bl` | resize the render targets to the current ratio |
| `resizeTimer` | `kb` | debounce timer of resize |
| `restDpr` | `ig` | resting pixel ratio (cap 1.5 unless fixed) |
| `restoreFullRate` | `hP` | try the full frame rate again after half rate |
| `resumeTimes` | `Mg` | saved play time per video |
| `REVEAL` | `_i` | timings of the page content coming up |
| `REVEAL_CELL_PX` | `Wa` | px per cell of the reveal map texture |
| `REVEAL_TIME_SCALE` | `jC` | seconds to byte scale (1 byte = 0.01 s) |
| `revealPageContent` | `f1` | starts the page content scroll-in |
| `revealTimeToByte` | `cb` | encodes a time in seconds as a clamped byte |
| `revertSplit` | `P0` | reverts and forgets one element's SplitText |
| `revertSplitsIn` | `jo` | reverts the SplitText of every [data-split] target in a root |
| `RIBBON` | `mt` | derived band constants: start, bend, swing, tilt, lean, twist, lift, size, FOV |
| `ribbon` | `Y` | fixed name |
| `RIBBON_BASE` | `Yr` | tuned base numbers of the band (start, wavelength, bend, tilt, lean) |
| `RIBBON_CONFIG` | `oc` | ribbon section of the site config |
| `ribbonGap` | `qc` | gap between cards |
| `ribbonLabelFade` | `ul` | alpha and lift of ribbon labels as a page opens or closes |
| `ribbonLabels` | `f3` | labels hidden while a page is open |
| `ribbonLayoutStamp` | `zc` | ? last view size and card for which the ribbon fly layout was done |
| `ribbonLive` | `Wc` | true while the ribbon is updated and drawn (false once FULL list is fully open) |
| `RibbonScene` | `Sf` | three.js scene of the ribbon: band, cards, scroll, glide, hover, pick, fly to page |
| `RING_REST` | `vr` | resting values of the ring portal |
| `ringBreath` | `yg` | small slow wobble of ring radius |
| `ringColours` | `al` | cached stroke colours of the progress ring for the theme |
| `ringEl` | `ha` | portal ring element |
| `ringGeometry` | `s3` | centre and radii of the sheet ring, and sets its colours |
| `ringGeometry2` | `rh` | centre and radii of the portal ring |
| `ringGeometryCache` | `Uc` | cache of ring geometry per view size |
| `ringJustClosed` | `pd` | ? set when the ring has closed, for cleanup in the frame |
| `ringPanes` | `Sn` | newsletter and profile panes |
| `RIPPLE_COUNT` | `Dc` | max simultaneous ripple impulses |
| `RIPPLE_SHAPE` | `Ga` | ripple speed, width, life, amplitude |
| `ripplesGlsl` | `tb` | GLSL: height and slope of the travelling ripples from impulses |
| `round2` | `yt` | rounds to 2 decimals |
| `RU_PROJECTS` | `I2` | Russian title/place/text per project slug |
| `sceneMaterials` | `Xr` | unique materials of scenes |
| `sceneTarget` | `Ji` | multisampled render target of the 3D scene (ribbon) |
| `scheduleTimerFrames` | `vP` | arm timer frames after a real frame |
| `screenPixels` | `Hb` | viewport area in px used for the pixel budget |
| `SCROLL_IN` | `Qo` | page content scroll-in: start offset, duration, fade, cascade |
| `scrubFilmToPointer` | `F1` | seek the open film from a pointer position on the track |
| `seededRandom` | `BC` | small seeded PRNG returning a function |
| `seedFromPath` | `Do` | stable 0..1 seed hashed from a picture path |
| `setAttr` | `Xc` | set attribute only when changed |
| `setFilmFullscreen` | `Ud` | turns the film fullscreen or back |
| `setFilmSources` | `A1` | sets video sources of a film slot |
| `setFlipLabel` | `rl` | sets a button label, flipping the word with a scaleY squash when it changes |
| `setFullPortal` | `d1` | sets portal parameters for the FULL list wave at progress |
| `setIntervalBound` | `MP` | setInterval bound to window |
| `setLanguage` | `vm` | set current language, html lang, and save it |
| `setState` | `Sr` | switches state, labels, aria and url target |
| `setText` | `L1` | set textContent only when changed |
| `setTheme` | `dg` | applies the theme, with wave when origin given, re-prints pages, updates buttons |
| `setTimerBound` | `SP` | setTimeout bound to window |
| `settleResize` | `Ub` | apply the size and redraw |
| `setUniformIfChanged` | `Rn` | assign a uniform value only when it changed |
| `setUniformIfChanged2` | `Xs` | assigns a uniform value only when it differs |
| `setUploadHold` | `Nx` | install the upload-hold hook |
| `setUploadPaused` | `Ux` | install the pause predicate |
| `setUploadRenderer` | `Fx` | store the renderer for texture uploads |
| `sheet` | `Me` | fixed name |
| `sheet2` | `ji` | second page sheet (#sheet2), twin of the first, for switching pages |
| `SHEET_FOV` | `B_` | field of view (deg) of the sheet page's perspective camera |
| `sheetEl` | `_t` | current page element |
| `SheetPage` | `el` | an open project page (sheet): scrolling column, pictures, hero, film, ring; instances sheet/sheet2/sheet3 |
| `sheetPictureFrag` | `gC` | fragment shader of a page picture: live flow, blur-in, rounded corners, clipped to the sheet's bowed canvas |
| `sheetPictureVert` | `mC` | vertex shader of a page picture: bend with scroll, wobble after landing, live flow |
| `sheetRingEls` | `i3` | the .sh-ring elements of the sheets |
| `sheetSlots` | `wr` | per-sheet records (element, ink, texture, reveal map, clip) on phones |
| `sheetSpareEl` | `wd` | second page element for page-to-page switch |
| `showReel` | `_1` | sets the reel texture on the renderer |
| `showRingPane` | `g1` | shows and prints a ring pane |
| `showSheetButtons` | `Yb` | fades in close, ring, nav buttons and play with stagger |
| `sideOfSheet` | `nh` | -1/0/1 if x is left of, over or right of the sheet |
| `SITE_CONFIG` | `At` | design panel numbers: background, cards, hover, ribbon, floor, cursor wave, motion, arrows |
| `slotOfSheet` | `pa` | finds the sheet slot of a sheet element |
| `smooth` | `Oe` | smoothstep polynomial |
| `smoothBetween` | `Ar` | smoothstep between two edges |
| `softReliefFinishGlsl` | `nd` | GLSL: finish() and sheetFinish() soft-relief lighting of the sheet |
| `SOUND_BAR_TIMING` | `od` | duration and stagger of bar switch |
| `SOUND_SAMPLE_RATE` | `hy` | audio sample rate (48000) |
| `SOUND_STORAGE_KEY` | `oy` | localStorage key for sound on/off ("holm-music") |
| `soundBarHeight` | `_b` | current half height of a bar, with live wobble |
| `soundBars` | `bd` | state of the five equaliser bars (x, rest height, on, from, to, live) |
| `SoundEngine` | `Ef` | WebAudio sound: music with dim/far space, UI sounds, baked offline buffers |
| `soundIconBox` | `un` | measured box, colour and state of the sound icon for ink drawing |
| `soundLabel` | `vb` | .lbl holding the sound svg |
| `soundPath` | `a1` | path of the sound icon bars |
| `soundSvg` | `K0` | svg of the sound button |
| `soundtrack` | `Et` | music/sound player |
| `SPARE` | `Gc` | fixed name |
| `spared` | `br` | fixed name |
| `spareFilms` | `e3` | fixed name |
| `sparing` | `cl` | fixed name |
| `splitByElement` | `C0` | map from element to its SplitText instance |
| `splitIntoLines` | `pC` | reverts then SplitText-splits an element into lines/words/chars; returns the lines |
| `splitTargetsIn` | `O_` | the element itself and its descendants marked [data-split] |
| `SPREAD_PUSH` | `H2` | how far neighbours are pushed from a spread point |
| `stageEl` | `th` | the #stage element |
| `stalePrintTextures` | `q0` | replaced page textures waiting to be freed |
| `standIn` | `U2` | plain dark stand-in canvas for a picture that never loads |
| `STAR_COUNT` | `Af` | max number of stars/pollen points in the FULL list sky |
| `starFrag` | `fA` | fragment shader of a star: soft glow or four-point glint |
| `startFilm` | `R1` | starts a film in a slot |
| `startPaneDrag` | `k1` | record pointer-down on a pane |
| `startThemeWipe` | `e1` | captures old look and starts the wave from a point (theme or tongue) |
| `starVert` | `uA` | vertex shader of the sky stars/pollen/glints on the FULL page |
| `state` | `pe` | current page state: featured, sheet, full, newsletter, profile |
| `STATE_HASH` | `u3` | url hash for each state |
| `stepBow` | `Cd` | step the bow spring in sub-steps |
| `stepEdgeStretch` | `U1` | per-frame step of the edge stretch and clip |
| `stepFilmPlayer` | `H3` | per-frame step of the film player UI: pills, bar, scrub, jelly, time labels |
| `stepMagnet` | `q3` | nudge the top buttons toward the cursor when it is near |
| `stepPlayMorph` | `B3` | per-frame step of the play-button to film-bar morph |
| `stepRibbonBy` | `Cg` | step the featured ribbon to previous/next card |
| `stepStripMid` | `M3` | springs the strip middle to a point |
| `stepSwipe` | `tP` | per-frame step of the swipe spring and its return |
| `stepTilt` | `eP` | per-frame step feeding the held-phone tilt to the ribbon |
| `stepTurn` | `C3` | frame step of the fullscreen turn |
| `stillSmooth` | `kc` | ? smoothed stillness value fed to the renderer |
| `stopSerial` | `gb` | counter of stop events, to restore lag smoothing |
| `storePrint` | `Qb` | copies the captured rect into a texture and stores it in pagePrints |
| `STRINGS` | `L2` | UI strings by key, each with en and ru |
| `STRIP_CURL` | `ld` | curl radius of the strip |
| `STRIP_PINCH` | `y3` | pinch of the strip while turning |
| `stripInk` | `ls` | canvas and texture of the bar print |
| `svgIcon` | `tg` | SVG string from icon path list |
| `swapRingPane` | `g3` | switches between newsletter and profile ring |
| `SWIPE` | `yr` | sheet-to-sheet swipe tuning: reach, commit, tension, follow, back |
| `swipe` | `Ke` | state of the sideways drag of the open sheet toward a neighbour |
| `swipeEndedRecently` | `Id` | a drag just ended, so swallow the click |
| `swipeSheet` | `Fg` | update the swipe from a sideways drag distance, commit past threshold |
| `switchLanguage` | `s1` | tongue switch: wave from the button, reload texts, re-print pages |
| `switchTheme` | `pg` | theme button handler: lamp sound, wave from the button, remember choice |
| `syncFilmButtons` | `oh` | refresh play/sound button state, labels and duration of a film |
| `syncNavLabels` | `xg` | prints nav button labels for the current state |
| `syncSoundButton` | `r1` | sound button on/pressed state from the player |
| `syncTurnButton` | `wg` | updates fullscreen button state and label |
| `systemPrefersLight` | `JC` | reads the system light-scheme preference |
| `tag` | `Be` | (fixed) |
| `TAG_SPRING` | `Ys` | (fixed) |
| `tagStep` | `X3` | (fixed) |
| `takeOverEdgeStretch` | `H1` | hand the edge stretch's bow over to the swipe, true if it was on |
| `takePicture` | `A2` | one take (picture) of project n: src, width, height by orientation |
| `takesLabel` | `Px` | 'N TAKES' label with Russian plural forms |
| `textFor` | `_n` | UI string in the current language by key |
| `textLookOf` | `K_` | font/letter-spacing/transform/colour of an element's computed style, for printing |
| `THEME_COLOURS` | `gl` | background colour for dark and light theme |
| `THEME_STORAGE_KEY` | `rb` | localStorage key of the remembered theme |
| `themeButton` | `Zc` | #ui-look button |
| `themeIconAnim` | `Hc` | animated progress of the theme icon |
| `themeIconPaths` | `t1` | nine paths (moon/sun and rays) of the theme icon |
| `themeIconSvg` | `o3` | svg inside the theme button |
| `themeWipe` | `Ct` | wipe pass: copies old frame and runs the theme/language wave |
| `themeWord` | `sb` | boolean light -> "light"/"dark" |
| `TICK_BASE_GAIN` | `Lm` | base loudness of the ribbon tick |
| `TICK_BASE_HZ` | `Pm` | base pitch of the ribbon tick (480 Hz) |
| `TILT` | `cs` | device tilt tuning: lean, span, rest, roll, shake, kick, ring |
| `tilt` | `Nt` | device orientation and motion state |
| `TIMER_BEAT_OFFSET` | `mP` | fraction of a beat after which a timer frame fires |
| `timerFrame` | `gP` | extra frame fired by a timer if the real frame has not come |
| `toLandscapePoint` | `E3` | rotates a point into landscape |
| `TONGUE_DEFINES` | `sd` | shader #define sets per language-wave kind |
| `TONGUE_VOICES` | `Mf` | per-language (en/ru/he) root, note steps and vowel formants for the language-switch sound |
| `TONGUES` | `gm` | language list (en, ru, he) with ready flags |
| `touchSwipe` | `li` | touch record on the sheet (start, axis) |
| `traceBowedRoundRect` | `wC` | canvas path: rounded rect whose left/right sides bow out by a sine (sheet edge bow) |
| `translateDom` | `xm` | fill data-t / data-t-label elements with current-language text |
| `TRANSPARENT_COLOR_RE` | `q_` | matches rgba(0,0,0,0)/transparent computed colours (nothing to paint) |
| `trial` | `Ts` | (fixed) |
| `TRIAL_FILM_WAIT` | `iP` | seconds the trial waits for playing films to show |
| `trialFilmWaiting` | `sP` | a film plays but has not shown yet |
| `trialStep` | `rP` | (fixed) |
| `trimSilentTail` | `iA` | cuts trailing silence off an audio buffer |
| `tryUnveil` | `W1` | unveil once frame gaps are measured |
| `TURN_SPRING` | `xl` | springs for the turn spin and size |
| `TURN_TUNING` | `ws` | timings of the fullscreen turn |
| `turnPage` | `Ja` | switch to next/previous project while page is open |
| `uiBar` | `xb` | #ui bar |
| `uiInk` | `Mn` | ink printer for UI text/buttons, ring, film UI |
| `uiReveal` | `us` | reveal map for the UI ink |
| `unveil` | `ag` | reveal the site: fade or ring wipe, appear, open the deep-linked page |
| `unveiled` | `tn` | (fixed) |
| `unveilRetryQueued` | `G0` | a retry of tryUnveil is queued |
| `updateCardFilms` | `Q3` | (fixed) |
| `updateFilms` | `O3` | frame step of films and turn |
| `updateSoundBars` | `h3` | per frame: bars on/off easing, live motion, draws via ink or svg path |
| `UPLOAD_BUDGET_MS` | `F2` | ms of uploads allowed per frame |
| `uploadHold` | `Dx` | awaitable hook that makes a picture wait before upload (quiet moment) |
| `uploadMaterial` | `Vx` | the rig's material |
| `uploadPaused` | `kx` | predicate: hold uploads now (dragging, animating) |
| `uploadPumpRunning` | `rc` | upload pump is scheduled |
| `uploadQueue` | `Io` | queue of texture-upload jobs |
| `uploadReel` | `y1` | makes the texture of a loaded reel |
| `uploadRenderer` | `mf` | WebGL renderer used to pre-upload textures |
| `uploadRigCache` | `ym` | cached 1x1 draw rig |
| `uploadsIdle` | `Hx` | true when no uploads queued or running |
| `uploadTexture` | `Ix` | initTexture then draw once |
| `uploadWaiters` | `Ox` | callbacks waiting for the queue to drain |
| `UPRIGHT_ARC_SWING` | `Zx` | arc swing-out of neighbours around the opening page, upright |
| `UPRIGHT_BULGE_SCALE` | `q2` | bulge scale on upright phone |
| `UPRIGHT_LAG_MAX` | `Jx` | max corner lag of the page while opening (OUT) and closing (IN), upright |
| `UPRIGHT_PITCH_RATIO` | `Qx` | upright pitch / lying pitch |
| `UPRIGHT_TRAIL_MAX` | `W2` | max trail of a neighbour's far side, upright |
| `urlSync` | `gr` | pending history url to write |
| `usePrintOrLive` | `Dd` | gives a sheet slot the cached print or its live ink |
| `veil` | `Rs` | the #veil loader element |
| `VEIL_RIDE_SECONDS` | `Nc` | how long the loader ring rides out/fades when the veil opens |
| `VEIL_RING_REST_RADIUS` | `tl` | radius scale term of the loader ring (rest/open radius factor) |
| `veilCount` | `sg` | percentage text in the veil |
| `veilCredit` | `Og` | credit paragraph in the veil |
| `veilFrames` | `Gb` | ?counter set to 0, never read here |
| `VeilOrb` | `ad` | class: own small WebGL canvas drawing the loader band/ring (orb), its resize, rise, ride-out and free |
| `veilOrb` | `Es` | the loader orb instance on .v-orb |
| `veilPointer` | `fP` | pointer on the veil feeds the loader ring |
| `videoSources` | `L3` | video urls, with hd first on github pages |
| `viewDiagonal` | `m3` | diagonal of the view |
| `W` | `fe` | fixed name |
| `wakePictureLoader` | `ch` | release the picture loader's waiters |
| `warmedUp` | `xd` | shader/texture warm-up finished |
| `warmUpAll` | `n3` | compiles every program, draws each variant once, initialises textures, pre-prints pages behind the loader |
| `watchCapRecovery` | `yP` | detect the display is fast again and drop held |
| `wheelLastAt` | `Db` | time of the last sideways wheel event |
| `wheelLockUntil` | `Nb` | time until sideways wheel is ignored after a commit |
| `wheelReleaseTimer` | `Ob` | timer that releases the swipe after wheel stops |
| `wheelSwipeSum` | `ud` | summed sideways wheel delta |
| `whenDriveDone` | `c1` | promise that resolves when no transition runs |
| `whenUploadsDrained` | `Bx` | promise resolved when queue is empty |
| `wipeCapture` | `qe` | targets and state for the theme/language wipe (old frames) |
| `wobble` | `Yg` | damped sine wobble over 0..1 |
| `WORLD_PER_DESIGN_PX` | `iy` | world units per design pixel |

## Beta only (stage 5)

These names are in the code only behind `__BETA__`. They were taken from the live beta, which used its own minifier names.

| name | live beta | what |
|---|---|---|
| `REPORT_CAPS` | `uv` | most notes and errors a visit report keeps |
| `REPORT_FLUSH_S` | `yw` | seconds between writes of the visit report |
| `VisitReport` | `_h` | the visit report: frames late per section, notes, errors, written to the beta artifact's database |
| `probeRafMs`, `probeEventMs`, `probeTimerMs` | `ip`, `sp`, `rp` | ms spent in rAF callbacks, event listeners, timers since the last frame |
| `probeWorstEventMs`, `probeWorstEvent` | `ap`, `op` | the slowest event listener since the last frame, and which one |
| `eventLabel` | `_w` | "type #id" of an event, for the probe |
| `makeFrameProbe` | `dv` | the frame probe: bars of the last 180 frames, late frames with what took the time, the bench notes |
| `betaPanel` | `b1` | the BETA toolbar |
| `sectionLabel` | `UP` | what the report files a frame under (veil, state, drive, full phase, film, sliding, resolution) |
| `bench` | `no` | the bench's state (hands-off timing of each variant, 4 s each) |
| `BENCH_STEPS` | `fa` | the variants the bench times: as it is, sound off, no lens, no dent, res 1.0, bare |
| `benchDprSaved` | `Kc` | the resolution kept while the bench runs at 1.0 |
| `benchApply` | `og` | puts a bench variant on |
| `benchStep` | `BP` | the bench, each frame |
| `probeFrame` | `HP` | hands a drawn frame to the probe and the bench |
