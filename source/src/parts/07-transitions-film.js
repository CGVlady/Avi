/**
 * PART 7. Page-state and transition driver: setState, drive tween, url sync, nav buttons.
 * Card to page flight (openProject, turnPage, closeProject) and card ribbon layout.
 * FULL list open/close and the newsletter/profile ring portal (open, swap, close).
 * Film player: reel textures, film slots, bar, fullscreen turn with strip print, filmstrip scrubber.
 * Film lifecycle (start, open, close, end) and the per-frame film update and reel plan.
 */
queryOne("#ui-sound").addEventListener("click", () => {
  soundtrack.set(!soundtrack.on), syncSoundButton();
});
var hoveredControl = null;
document.addEventListener("pointerover", (i) => {
  if (i.pointerType !== "mouse") return;
  let e = i.target.closest?.("button, a, input") ?? null;
  e !== hoveredControl && e && !e.classList.contains("full-name") && soundtrack.hover(), (hoveredControl = e);
});
document.addEventListener(
  "click",
  (i) => {
    i.target.closest?.("button, a") && soundtrack.press();
  },
  !0,
);
queryOne("#ui-dark").addEventListener("click", (i) => switchTheme(!1, i.currentTarget));
queryOne("#ui-light").addEventListener("click", (i) => switchTheme(!0, i.currentTarget));
themeButton.addEventListener("click", () => switchTheme(!isLight, themeButton));
queryOne("#stage").addEventListener("focus", () => (ribbon.focused = !0));
queryOne("#stage").addEventListener("blur", () => (ribbon.focused = !1));
ribbon.syncPick = DEBUG_GL;
var state = "featured",
  ribbonLive = !0,
  frozenTime = 0,
  listOpen = !1,
  stillSmooth = 0,
  pageOpen = !1,
  activeDrive = null,
  driveWeight = 0,
  driveTag = "",
  isDriving = () => activeDrive !== null,
  ribbonLayoutStamp = {
    w: 0,
    h: 0,
    card: -1,
  },
  driveWaiters = [],
  whenDriveDone = () => (isDriving() ? new Promise((i) => driveWaiters.push(i)) : Promise.resolve());
setUploadHold(whenDriveDone);
setUploadPaused(
  () =>
    unveiled &&
    (isDriving() ||
      !!ribbon.drag ||
      ribbon.sc.speed > 0.02 ||
      (pageOpen && (sheet.sc.touchY !== null || Math.abs(sheet.sc.vel) > 2)) ||
      (listOpen && list.moving())),
);
var queuedAction = null,
  afterDrive = (i) => () => {
    isDriving() ? (queuedAction = i) : i();
  },
  durationScale = 1,
  DURATION = {
    open: 0.9,
    close: 0.8,
    full: 1.4,
    fullIn: 3,
    ring: 1.2,
    swap: 0.7,
    unring: 1,
  };
function drive(i, e, t, n = 0.7, s = "") {
  (i *= durationScale), (ribbonLayoutStamp.card = -1);
  let r = {
    k: 0,
  };
  e(0),
    (driveWeight = n),
    (driveTag = s),
    (activeDrive = gsap.to(r, {
      k: 1,
      duration: REDUCED ? i * 0.45 : i,
      ease: "none",
      onUpdate: () => e(r.k),
      onComplete: () => {
        (activeDrive = null), (driveTag = ""), t?.();
        let a = queuedAction;
        if (((queuedAction = null), a && !isDriving() && a(), !isDriving())) for (let o of driveWaiters.splice(0)) o();
      },
    }));
}
var rectToClip = (i) => [(i.x / W) * 2 - 1, 1 - ((i.y + i.h) / H4) * 2, ((i.x + i.w) / W) * 2 - 1, 1 - (i.y / H4) * 2],
  rectCentre = (i) => [i.x + i.w / 2, i.y + i.h / 2],
  navButtons = {
    root: queryOne("#ui"),
    profile: queryOne("#ui-profile"),
    news: queryOne("#ui-news"),
    featured: queryOne("#ui-featured"),
    full: queryOne("#ui-full"),
    logo: queryOne("#ui-logo"),
  },
  initialHash = location.hash.slice(1),
  STATE_HASH = {
    featured: "",
    sheet: "",
    full: "full",
    newsletter: "newsletter",
    profile: "profile",
  },
  ribbonLabels = [...document.querySelectorAll("#ui .lbl:not(.bc)")],
  arrowsEl = queryOne("#arrows"),
  arrowsEnabled = SITE_CONFIG.arrows.show !== "never";
arrowsEnabled || (arrowsEl.hidden = !0);
var ribbonLabelFade = {
  a: 1,
  lift: 0,
};
function syncNavLabels(i = state) {
  setFlipLabel(navButtons.profile, textFor(i === "profile" ? "close" : "profile")),
    setFlipLabel(navButtons.news, textFor(i === "newsletter" ? "close" : "newsletter")),
    setFlipLabel(navButtons.featured, textFor("featured")),
    setFlipLabel(navButtons.full, textFor("full"));
}
function setState(i, e = "") {
  let t = state;
  (state = i), (document.body.dataset.state = i);
  let n = (i === "sheet") != (t === "sheet");
  if (
    (n && soundtrack.space(i === "sheet"),
    n && inkSheets
      ? (gsap.killTweensOf(ribbonLabelFade),
        i === "sheet"
          ? gsap.to(ribbonLabelFade, {
              a: 0,
              lift: 10,
              duration: BUTTONS.out,
              ease: "power2.in",
            })
          : (gsap.to(ribbonLabelFade, {
              a: 1,
              duration: BUTTONS.in,
              delay: 0.25,
              ease: "power3.out",
            }),
            gsap.to(ribbonLabelFade, {
              lift: 0,
              duration: BUTTONS.in + 0.2,
              delay: 0.25,
              ease: "expo.out",
            })))
      : n &&
        gsap.to(
          ribbonLabels,
          i === "sheet"
            ? {
                opacity: 0,
                duration: BUTTONS.out,
                ease: "power2.in",
                overwrite: "auto",
              }
            : {
                opacity: 1,
                duration: BUTTONS.in,
                delay: 0.25,
                ease: "power3.out",
                overwrite: "auto",
              },
        ),
    arrowsEnabled && (i === "featured") != (t === "featured"))
  ) {
    let r = i === "featured";
    (arrowsEl.style.pointerEvents = r ? "" : "none"),
      (inkSheets && n) ||
        gsap.to(
          arrowsEl,
          r
            ? {
                opacity: 1,
                duration: BUTTONS.in,
                delay: 0.25,
                ease: "power3.out",
                overwrite: "auto",
              }
            : {
                opacity: 0,
                duration: BUTTONS.out,
                ease: "power2.in",
                overwrite: "auto",
              },
        );
  }
  syncNavLabels(i),
    navButtons.featured.classList.toggle("on", i !== "full"),
    navButtons.full.classList.toggle("on", i === "full"),
    navButtons.featured.setAttribute("aria-pressed", String(i !== "full")),
    navButtons.full.setAttribute("aria-pressed", String(i === "full"));
  let s = i === "sheet" ? e : STATE_HASH[i];
  (urlSync.want = s ? `#${s}` : location.pathname + location.search), (urlSync.at = now);
}
var urlSync = {
  want: null,
  at: 0,
  due: !1,
};
function flushUrl() {
  let i = urlSync.want;
  if (((urlSync.want = null), (urlSync.due = !1), i !== null))
    try {
      history.replaceState(null, "", i);
    } catch {}
}
var sheetEl = queryOne("#sheet"),
  sheetSpareEl = queryOne("#sheet2"),
  lerpRect = (i, e, t) => ({
    x: mix(i.x, e.x, t),
    y: mix(i.y, e.y, t),
    w: mix(i.w, e.w, t),
    h: mix(i.h, e.h, t),
  });
function clipSheetTo(i) {
  let e = pageBox(W, H4),
    t = i ? [i.x - e.x, i.y - e.y] : [0, 0];
  if (slotOfSheet(sheetEl)) return clipInkTo(sheetEl, i, 20, t);
  (sheetEl.style.translate = i ? `${t[0].toFixed(2)}px ${t[1].toFixed(2)}px` : ""), uiInk.clipTo(sheetEl, i, 20);
}
function openProject(i) {
  if (isDriving() || state !== "featured") return;
  markStop("open");
  let e = PROJECTS[i];
  setState("sheet", e.slug),
    soundtrack.shutter(),
    (ribbon.input = !1),
    (ribbon.drag = null),
    forcePictures(e.takes.map((o) => o.src)),
    sheet.load(e),
    usePrintOrLive(sheetEl, e),
    wakePictureLoader(),
    clearTextReveal(sheetEl.querySelector(".sh-col")),
    (sheetEl.hidden = !1),
    sheetEl.classList.remove("in"),
    slotOfSheet(sheetEl) && sheetEl.classList.add("in"),
    (pageOpen = !0);
  let t = pageBox(W, H4),
    n = ribbon.pushFor(t),
    s = ribbon.fly;
  (s.card = i),
    Object.assign(ribbon.row, {
      pos: i,
      stretch: 0,
    }),
    sheet.layout(),
    layoutSheetReveal(sheetEl, sheetEl.querySelector(".sh-col")),
    (sheet.hero = null),
    (sheet.contentAlpha = 1);
  let r = !1,
    a = ribbon.vert ? easeOpenUpright : easeOpen;
  drive(
    DURATION.open * (ribbon.vert ? 1.4 : 1),
    (o) => {
      let l = a(ramp(o, 0, 0.82));
      (s.e = l),
        (s.rect = rectToClip(t)),
        ribbon.setFlyRadius(i, l, t.w, t.h, 22),
        clipSheetTo(l < 1 ? lerpRect(ribbon.cardRect(i), t, l) : null),
        (s.white = 0.8 * smooth(ramp(o, 0.04, 0.26)) + 0.2 * smooth(ramp(o, 0.34, 0.2))),
        (s.wob = REDUCED ? 0 : Math.sin(Math.PI * l) * 0.8),
        (s.dim = smooth(ramp(o, 0.04, 0.36))),
        (s.push = n * a(ramp(o, 0.03, 0.82))),
        (s.dolly = a(ramp(o, 0.02, 0.86))),
        (ribbon.row.on = l),
        (sheet.wob = REDUCED ? 0 : wobble(ramp(o, 0.78, 0.22)) * 0.6),
        !r &&
          o > (ribbon.vert ? REVEAL.upOpen : REVEAL.open) &&
          ((r = !0),
          sheetEl.classList.add("in"),
          playSheetReveal(sheetEl, sheetEl.querySelector(".sh-col")),
          revealPageContent(sheet),
          inkSheets || showSheetButtons(sheetEl, [0.32, 0.44, 0.5]));
    },
    () => {
      clipSheetTo(null),
        (sheet.hero = null),
        (sheet.wob = 0),
        sheetEl.querySelector(".sh-close").focus({
          preventScroll: !0,
        });
    },
    0.55,
  );
}
var REVEAL = {
  step: 55,
  lead: 110,
  pace: 0.8,
  open: 0.62,
  turn: 0.42,
  upOpen: 0.45,
  upTurn: 0.28,
  works: 0.06,
};
function revealPageContent(i) {
  if (!i.stacked) return i.scrollIn();
  let e = i.project;
  gsap.delayedCall(REVEAL.works, () => void (i.project === e && i.scrollIn()));
}
var ribbonGap = {
  gap: 14,
};
function layoutRibbon() {
  let i = pageBox(W, H4);
  (ribbonGap.gap = Math.min(14, Math.max(4, i.x * 0.4))),
    Object.assign(ribbon.row, {
      pitch: ((i.w + ribbonGap.gap) / W) * 2,
      box: [i.w, i.h],
      radPx: 22,
      peekPx: ribbonGap.gap * 0.12,
    });
}
var neighbourPageRect = (i) => {
  let e = pageBox(W, H4);
  return {
    x: e.x + (ribbon.rowDx(i) * W) / 2,
    y: e.y,
    w: e.w,
    h: e.h,
  };
};
function turnPage(i, e = 0, t = 0) {
  if (isDriving() || state !== "sheet" || isTurning()) return;
  markStop("turn"), (swipe.on = swipe.back = !1), (swipe.px = swipe.to = swipe.v = swipe.bow = 0);
  let n = takeOverEdgeStretch();
  e === 0 && !n ? (bow.x = bow.v = 0) : ((bow.x *= -i), (bow.v *= -i));
  let s = ribbon.fly,
    r = ribbon.row,
    a = s.card,
    o = (a + i + PROJECTS.length) % PROJECTS.length,
    l = PROJECTS[o],
    c = ribbon.sc.current,
    h = c - i * ribbon.pitch,
    u = sheet,
    f = sheetEl,
    d = sheet2,
    m = sheetSpareEl;
  (s.card = o),
    (r.pos = a),
    soundtrack.wind(i),
    (ribbon.forceSpeed = 0),
    setState("sheet", l.slug),
    forcePictures(l.takes.map((R) => R.src)),
    d.load(l),
    usePrintOrLive(m, l);
  for (let R of [".sh-col", ".sh-close", ".sh-ring", ".sh-nav", ".sh-play"]) clearTextReveal(m.querySelector(R));
  (m.hidden = !1), m.classList.add("in"), (m.style.translate = ""), d.layout();
  let g = m.querySelector(".sh-col");
  layoutSheetReveal(m, g, [0.25, 0.35, 0.4]),
    inkSheets ||
      (gsap.set(g, {
        opacity: 0,
      }),
      gsap.set(m.querySelector(".sh-close"), {
        scale: 0,
      }),
      gsap.set(m.querySelector(".sh-ring"), {
        opacity: 0,
      }),
      gsap.set(m.querySelectorAll(".sh-nav button, .sh-play"), {
        opacity: 0,
      })),
    (d.heroIndex = 0),
    (d.hero = null),
    (d.contentAlpha = 1),
    inkSheets || hideSheetButtons(f),
    (u.hero = null);
  let p = activeFilm(),
    v = p ? films.find((R) => !R.on) : void 0;
  p && leaveFilm(p), v && startFilm(v, d, m, l, !1), (pageTurning = !0);
  let _ = !1,
    T = !1,
    y = NEIGHBOUR_FLIGHT.dur * durationScale * (REDUCED ? 0.45 : 1),
    b = {
      m: e,
      v: t,
    },
    w = 0,
    M = !1,
    x = !1,
    E = Math.max(0, bow.x);
  drive(
    NEIGHBOUR_FLIGHT.dur,
    (R) => {
      let I = Math.max((R - w) * y, 1e-4);
      if (((w = R), REDUCED)) b.m = easeInOut(R);
      else {
        let B = Math.ceil(I * 120);
        for (let H = 0; H < B; H++)
          (b.v +=
            (NEIGHBOUR_FLIGHT.w * NEIGHBOUR_FLIGHT.w * (1 - b.m) - 2 * NEIGHBOUR_FLIGHT.z * NEIGHBOUR_FLIGHT.w * b.v) *
            (I / B)),
            (b.m += b.v * (I / B));
      }
      R >= 1 && (b.m = 1);
      let L = b.m;
      (r.pos = a + i * L), (ribbon.sc.current = ribbon.sc.target = mix(c, h, L));
      let D = Math.max(NEIGHBOUR_FLIGHT.bow * b.v, E * (1 - smooth(clamp01((L - e) / (0.6 * (1 - e))))));
      L >= 1 && (M = !0),
        M && !x && bow.x < 0 && bow.v >= 0 && (x = !0),
        (r.stretch =
          -i *
          (x
            ? stepBow(0, I, EDGE_STRETCH_SPRING.z, EDGE_STRETCH_SPRING.w)
            : stepBow(clamp(D, -0.6, 1.4), I, mix(BOW_SPRING.land, BOW_SPRING.z, clamp01(Math.abs(b.v) / 2)))));
      let F = bowedClipRect(neighbourPageRect(-i * L), r.stretch),
        N = bowedClipRect(neighbourPageRect(i * (1 - L)), r.stretch);
      (u.clip = F),
        (d.clip = N),
        clipInkTo(f, F, 22),
        clipInkTo(m, N, 22),
        !T && R > (d.stacked ? REVEAL.upTurn : 0.3) && ((T = !0), revealPageContent(d)),
        !_ &&
          R > (d.stacked ? REVEAL.upTurn : REVEAL.turn) &&
          ((_ = !0), playSheetReveal(m, g), inkSheets || showSheetButtons(m, [0.25, 0.35, 0.4], !v));
    },
    () => {
      (r.pos = o),
        (ribbon.forceSpeed = null),
        (u.clip = null),
        clipInkTo(f, null),
        (f.hidden = !0),
        f.classList.remove("in");
      for (let R of [".sh-col", ".sh-close", ".sh-ring", ".sh-nav", ".sh-play"]) clearTextReveal(f.querySelector(R));
      (d.hero = null),
        (sheet = d),
        (sheetEl = m),
        (sheet2 = u),
        (sheetSpareEl = f),
        (pageTurning = !1),
        (edgeStretch.on = !0),
        (edgeStretch.dir = i),
        stepEdgeStretch(0);
      for (let R of films) R.on && R.leaving && endFilm(R);
      wakePictureLoader(),
        sheetEl.querySelector(".sh-close").focus({
          preventScroll: !0,
        });
    },
    0.6,
  );
}
function closeProject(i) {
  if (isDriving() || state !== "sheet") return;
  markStop("close");
  let e = ribbon.fly.card,
    t = ribbon.fly,
    n = slotOfSheet(sheetEl);
  n
    ? n.un.go(BUTTONS.out * 1e3)
    : (fadeOutText(sheetEl.querySelector(".sh-col"), BUTTONS.out * 1e3), hideSheetButtons(sheetEl));
  let s = pageBox(W, H4),
    r = t.push;
  sheet.pickHero();
  let a = activeFilm();
  a && leaveFilm(a),
    setState("featured"),
    soundtrack.close(),
    (ribbon.shared.uClose.value = 1),
    drive(
      DURATION.close * (ribbon.vert ? 1.3 : 1),
      (o) => {
        let l = 1 - smooth(ramp(o, 0, 0.22));
        (sheet.contentAlpha = l),
          (sheet.hero = {
            rect: sheet.heroSlot(),
            alpha: l,
          });
        let c = 1 - easeClose(ramp(o, 0.06, 0.86));
        (t.e = c), (t.rect = rectToClip(s)), ribbon.setFlyRadius(e, c, s.w, s.h, 22);
        let h = lerpRect(ribbon.cardRect(e), s, c);
        clipSheetTo(h),
          a && ((a.page = h), (a.a = l)),
          (t.white = 1 - smooth(ramp(o, 0.03, 0.34))),
          (t.wob = REDUCED ? 0 : Math.sin(Math.PI * c) * 0.8),
          (t.dim = 1 - smooth(ramp(o, 0.3, 0.6)));
        let u = 1 - easeClose(ramp(o, 0.1, 0.88));
        (t.push = r * u), (t.dolly = u), (ribbon.row.on = c);
      },
      () => {
        (t.card = -1),
          (ribbon.shared.uClose.value = 0),
          (t.e = t.white = t.wob = t.dim = t.push = t.dolly = t.peekL = t.peekR = t.squeeze = 0),
          (ribbon.row.on = 0),
          endEdgeStretch(),
          ribbon.setFlyRadius(e, 0, 1, 1, 0),
          clipSheetTo(null),
          (sheet.hero = null),
          a && endFilm(a),
          (pageOpen = !1),
          wakePictureLoader(),
          (sheetEl.hidden = !0);
        for (let o of [".sh-col", ".sh-close", ".sh-ring", ".sh-nav", ".sh-play"])
          clearTextReveal(sheetEl.querySelector(o));
        n?.un.clear(), (ribbon.input = !0), i?.();
      },
      0.45,
    );
}
var viewDiagonal = () => Math.hypot(W, H4);
function setFullPortal(i) {
  let e = easeOutExpo(ramp(i, 0, 0.12)),
    t = easeOpen(ramp(i, 0.06, 0.9));
  (compositorState.r = Math.min(W, H4) * 0.075 * e + viewDiagonal() * 1.15 * t),
    (compositorState.mass = 1.12 * (1 - smooth(ramp(i, 0.14, 0.3)))),
    (compositorState.spin = 3.4 * Math.sin(Math.PI * smooth(ramp(i, 0, 0.95)))),
    (compositorState.blob = mix(0.3, 0.06, smooth(ramp(i, 0.08, 0.7)))),
    (compositorState.glow = smooth(ramp(i, 0, 0.12)) * (1 - smooth(ramp(i, 0.76, 0.22)))),
    (compositorState.zoom = mix(0.5, 1, easeOutCubic(ramp(i, 0.04, 0.4)))),
    (compositorState.shade = mix(Math.min(W, H4) * 0.12, 0, smooth(ramp(i, 0.1, 0.35)))),
    (compositorState.ripple = 1.6 * Math.sin(Math.PI * smooth(ramp(i, 0.02, 0.9))));
}
function openFullList() {
  if (isDriving()) return;
  if (state === "newsletter" || state === "profile") return closeRing(() => openFullList());
  if (state === "sheet") return closeProject(() => openFullList());
  if (state !== "featured") return;
  setState("full"),
    soundtrack.portal(DURATION.fullIn, !0, "full"),
    (ribbon.input = !1),
    (listOpen = !0),
    (list.open = 0);
  let i = rectCentre(ribbon.cardRect(ribbon.active));
  Object.assign(compositorState, makePortalState(), {
    on: 1,
    a: 0,
    b: 1,
    c: i,
    chroma: 0.08,
  }),
    drive(
      DURATION.fullIn,
      (e) => {
        let t = e * e * (3 - 2 * e),
          n = 0.55 * (1 - Math.pow(1 - e, 1.7)) + 0.45 * t;
        setFullPortal(n),
          (list.open = ramp(n, 0.26, 0.74)),
          list.open > 0.35 && !list.el.classList.contains("on") && list.setInteractive(!0);
      },
      () => {
        (compositorState.on = 0),
          (compositorState.a = 1),
          (ribbonLive = !1),
          list.setInteractive(!0),
          list.el.querySelector(".full-name")?.focus({
            preventScroll: !0,
          });
      },
      0.9,
    );
}
function closeFullList(i, e, t, n) {
  isDriving() ||
    state !== "full" ||
    (i >= 0 && ribbon.centreOn(i, !0),
    (ribbonLive = !0),
    list.setInteractive(!1),
    setState("featured"),
    soundtrack.portal(DURATION.full, !1, "full"),
    Object.assign(compositorState, makePortalState(), {
      on: 1,
      a: 1,
      b: 0,
      c: [e, t],
      chroma: 0.08,
    }),
    drive(
      DURATION.full,
      setFullPortal,
      () => {
        (compositorState.on = 0), (compositorState.a = 0), (listOpen = !1), (ribbon.input = !0), n?.();
      },
      0.9,
      "fromFull",
    ));
}
var ringEl = queryOne("#ring"),
  ringPanes = {
    newsletter: queryOne("#pane-news"),
    profile: queryOne("#pane-profile"),
  },
  emailInput = queryOne("#nl-email"),
  blurEmail = () => void (document.activeElement === emailInput && emailInput.blur());
window.addEventListener("pointerdown", (i) => void (!i.target.closest?.(".nl-field, .nl-go") && blurEmail()), {
  capture: !0,
  passive: !0,
});
var ringGeometryCache = {
  w: 0,
  h: 0,
  g: {
    c: [0, 0],
    rout: 0,
    rin: 0,
  },
};
function ringGeometry2() {
  if (ringGeometryCache.w === W && ringGeometryCache.h === H4) return ringGeometryCache.g;
  let i = Math.min(H4 * 0.47, W * (W < 700 ? (H4 > W ? 0.54 : 0.48) : 0.44));
  return (
    Object.assign(ringGeometryCache, {
      w: W,
      h: H4,
      g: {
        c: [W / 2, H4 * 0.5],
        rout: i,
        rin: i * (W < 700 ? 0.84 : 0.82),
      },
    }),
    ringGeometryCache.g
  );
}
var RING_REST = {
    mass: 0.58,
    spin: 0.9,
    wave: 0.6,
    blob: 0.045,
  },
  ringBreath = (i) => 0.018 * Math.sin(i * 1.1) + 0.008 * Math.sin(i * 2.7 + 1),
  paneBox = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
  };
function fitPane(i) {
  let e = ringPanes[i];
  if (e.hidden) return;
  let t = ringGeometry2().rin * (1 - RING_REST.blob * 1.7 - 0.06),
    n = 1,
    s = e.getBoundingClientRect();
  for (let r = 0; r < 6; r++) {
    e.style.setProperty("--fit", n.toFixed(3)), (s = e.getBoundingClientRect());
    let a = Math.hypot(s.width / 2, s.height / 2);
    if (a <= t) break;
    n = Math.max(0.33, n * (t / a) * 0.97);
  }
  Object.assign(paneBox, {
    x: s.left - 30,
    y: s.top - 30,
    w: s.width + 60,
    h: s.height + 60,
  });
}
function showRingPane(i, e = 0) {
  ringEl.hidden = !1;
  for (let t of Object.keys(ringPanes))
    (ringPanes[t].hidden = t !== i), ringPanes[t].setAttribute("aria-hidden", String(t !== i));
  if ((fitPane(i), inkSheets && i === "newsletter")) {
    let t = getComputedStyle(newsletterField);
    (dashStyle.lw = parseFloat(t.paddingTop) || 1.5),
      (dashStyle.glow = parseFloat(t.getPropertyValue("--ring-glow")) || 1);
  }
  inkSheets
    ? (uiReveal.lay(ringPanes[i], 75, 0, 1, !0), uiReveal.play(e / 1e3), uiInk.later(ringEl))
    : playTextReveal(ringPanes[i], e, 75);
}
function openRing(i) {
  if (isDriving()) return;
  if (state === "full") return closeFullList(-1, W / 2, H4 / 2, () => openRing(i));
  if (state === "sheet") return closeProject(() => openRing(i));
  if (state === "newsletter" || state === "profile") return swapRingPane(i);
  setState(i),
    soundtrack.portal(DURATION.ring, !0, i === "profile" ? "pink" : "cold"),
    (ribbon.input = !1),
    (ribbon.drag = null);
  let e = ribbon.active;
  ribbon.centreOn(e),
    Object.assign(compositorState, makePortalState(), {
      on: 1,
      a: 0,
      b: 2,
      tint: i === "profile" ? PORTAL_TINTS.pink : PORTAL_TINTS.cold,
      iris: i === "profile" ? 0.25 : 0.7,
      voidFade: 0,
      reach: 1.1,
    }),
    markStop("ring");
  let t = !1;
  drive(
    DURATION.ring,
    (n) => {
      let s = ringGeometry2(),
        r = rectCentre(ribbon.cardRect(e)),
        a = easeOpen(ramp(n, 0.03, 0.5));
      compositorState.c = [mix(r[0], s.c[0], a), mix(r[1], s.c[1], a)];
      let o = easeOutExpo(ramp(n, 0, 0.1)) * Math.min(W, H4) * 0.06,
        l = easeOpen(ramp(n, 0.06, 0.62));
      (compositorState.r =
        mix(o, s.rin, l) *
        (1 + 0.022 * Math.sin(Math.PI * smooth(ramp(n, 0.42, 0.58))) + ringBreath(now) * smooth(ramp(n, 0.5, 0.5)))),
        (compositorState.mass = mix(1.15, RING_REST.mass, smooth(ramp(n, 0.2, 0.45)))),
        (compositorState.spin = RING_REST.spin + 3.2 * Math.sin(Math.PI * smooth(ramp(n, 0, 0.85)))),
        (compositorState.wave = RING_REST.wave * smooth(ramp(n, 0.5, 0.5))),
        (compositorState.ripple = 1 + 1.6 * (1 - smooth(ramp(n, 0.25, 0.75))) * smooth(ramp(n, 0, 0.15))),
        (compositorState.blob = mix(0.32, RING_REST.blob, smooth(ramp(n, 0.1, 0.65)))),
        (compositorState.glow = smooth(ramp(n, 0, 0.14)) * (1 + 0.8 * Math.sin(Math.PI * ramp(n, 0.55, 0.35)))),
        (compositorState.voidFade = smooth(ramp(n, 0.2, 0.4))),
        (compositorState.warp = 0.03 + 0.55 * (1 - smooth(ramp(n, 0.15, 0.85)))),
        !t && n > 0.3 && ((t = !0), showRingPane(i));
    },
    () => focusRingPane(i),
    0.8,
  );
}
function focusRingPane(i) {
  ringPanes[i].querySelector("input, a, button")?.focus({
    preventScroll: !0,
  });
}
var pendingRingPane = null,
  ringJustClosed = !1;
function swapRingPane(i) {
  if (isDriving() || state === i) return;
  let e = state;
  soundtrack.swap(i === "profile" ? "pink" : "cold");
  let t = [...compositorState.tint],
    n = i === "profile" ? PORTAL_TINTS.pink : PORTAL_TINTS.cold,
    s = compositorState.iris,
    r = i === "profile" ? 0.25 : 0.7;
  setState(i), inkSheets ? uiReveal.go(260) : fadeOutText(ringPanes[e], 260);
  let a = !1;
  drive(
    DURATION.swap,
    (o) => {
      let l = ringGeometry2(),
        c = smooth(ramp(o, 0.08, 0.35));
      (compositorState.tint = [0, 1, 2].map((h) => mix(t[h], n[h], c))),
        (compositorState.iris = mix(s, r, c)),
        (compositorState.warp = 0.03 + 0.3 * Math.sin(Math.PI * smooth(ramp(o, 0, 0.9)))),
        (compositorState.spin = RING_REST.spin + 2.6 * Math.sin(Math.PI * smooth(o))),
        (compositorState.ripple = 1 + Math.sin(Math.PI * smooth(o))),
        (compositorState.glow = 1 + 1.1 * Math.sin(Math.PI * smooth(ramp(o, 0.08, 0.64)))),
        (compositorState.r =
          l.rin *
          (1 -
            0.06 * Math.sin(Math.PI * smooth(ramp(o, 0, 0.5))) +
            0.02 * Math.sin(Math.PI * smooth(ramp(o, 0.42, 0.58))) +
            ringBreath(now))),
        !a && o > 0.35 && ((a = !0), clearTextReveal(ringPanes[e]), (ringPanes[e].hidden = !0), (pendingRingPane = i));
    },
    () => {
      (compositorState.glow = 1), (compositorState.spin = RING_REST.spin), focusRingPane(i);
    },
    0.6,
  );
}
function closeRing(i) {
  if (isDriving() || (state !== "newsletter" && state !== "profile")) return;
  let e = state;
  blurEmail(),
    inkSheets ? uiReveal.go(260) : fadeOutText(ringPanes[e], 260),
    setState("featured"),
    soundtrack.portal(DURATION.unring, !1, e === "profile" ? "pink" : "cold");
  let t = {
      r: compositorState.r,
      c: [...compositorState.c],
      spin: compositorState.spin,
      blob: compositorState.blob,
    },
    n = ribbon.active;
  drive(
    DURATION.unring,
    (s) => {
      let r = rectCentre(ribbon.cardRect(n)),
        a = easeOpen(ramp(s, 0.04, 0.62));
      (compositorState.r = t.r * (1 - a)),
        (compositorState.c = [mix(t.c[0], r[0], smooth(a)), mix(t.c[1], r[1], smooth(a))]),
        (compositorState.spin = t.spin + 4.5 * Math.pow(ramp(s, 0, 0.7), 2) * (1 - smooth(ramp(s, 0.68, 0.32)))),
        (compositorState.wave = RING_REST.wave * (1 - smooth(ramp(s, 0, 0.4)))),
        (compositorState.ripple = (1 + 1.2 * Math.sin(Math.PI * ramp(s, 0, 0.5))) * (1 - smooth(ramp(s, 0.55, 0.35)))),
        (compositorState.mass = (RING_REST.mass + 0.3 * a) * (1 - smooth(ramp(s, 0.55, 0.35)))),
        (compositorState.blob = t.blob + 0.22 * Math.sin(Math.PI * ramp(s, 0.1, 0.6))),
        (compositorState.glow =
          (1 + 1.3 * Math.exp(-Math.pow((s - 0.46) / 0.07, 2))) * (1 - smooth(ramp(s, 0.5, 0.3)))),
        (compositorState.voidFade = 1 - smooth(ramp(s, 0, 0.3)));
    },
    () => {
      (compositorState.on = 0), (ringEl.hidden = !0);
      for (let s of Object.values(ringPanes)) clearTextReveal(s);
      (ringJustClosed = !0), (ribbon.input = !0), i?.();
    },
    0.7,
    "unring",
  );
}
function closeAnything(i) {
  state === "sheet"
    ? closeProject(i)
    : state === "full"
      ? closeFullList(-1, W / 2, H4 / 2, i)
      : state === "newsletter" || state === "profile"
        ? closeRing(i)
        : i?.();
}
window.addEventListener("hashchange", () => {
  let i = location.hash.slice(1),
    e = PROJECTS.findIndex((n) => n.slug === i),
    t = () => {
      i === "full"
        ? openFullList()
        : i === "newsletter" || i === "profile"
          ? openRing(i)
          : e >= 0 && (ribbon.centreOn(e, !0), openProject(e));
    };
  afterDrive(() => (state === "featured" ? t() : closeAnything(t)))();
});
navButtons.logo.addEventListener(
  "click",
  afterDrive(() => closeAnything()),
);
navButtons.profile.addEventListener(
  "click",
  afterDrive(() => (state === "profile" ? closeRing() : openRing("profile"))),
);
navButtons.news.addEventListener(
  "click",
  afterDrive(() => (state === "newsletter" ? closeRing() : openRing("newsletter"))),
);
navButtons.full.addEventListener(
  "click",
  afterDrive(() => state !== "full" && openFullList()),
);
navButtons.featured.addEventListener(
  "click",
  afterDrive(() => {
    state === "full"
      ? closeFullList(-1, W / 2, H4 / 2)
      : (state === "newsletter" || state === "profile") && closeRing();
  }),
);
setFlipLabel(navButtons.logo, "VLADYONE");
syncNavLabels();
for (let i of langButtons)
  i.addEventListener(
    "click",
    afterDrive(() => switchLanguage(i.dataset.lang, i)),
  );
langSwitch.addEventListener(
  "click",
  afterDrive(() => {
    let i = TONGUES.filter((e) => e.ready);
    switchLanguage(i[(i.findIndex((e) => e.id === language) + 1) % i.length].id, langSwitch);
  }),
);
markActiveLang();
for (let i of [sheetEl, sheetSpareEl])
  i.querySelector(".sh-close").addEventListener(
    "click",
    afterDrive(() => closeProject()),
  ),
    i.querySelector(".sh-prev").addEventListener(
      "click",
      afterDrive(() => turnPage(-1)),
    ),
    i.querySelector(".sh-next").addEventListener(
      "click",
      afterDrive(() => turnPage(1)),
    ),
    i.querySelector(".sh-play").addEventListener("click", () => openFilm());
var filmUiEl = queryOne("#film-ui"),
  filmCloseButton = filmUiEl.querySelector("button"),
  hasCloseTag = !inkSheets && !window.matchMedia("(hover: none), (pointer: coarse)").matches;
filmUiEl.classList.toggle("tagged", hasCloseTag);
var reels = new Map(),
  reelState = {
    up: "",
    a: 0,
  };
function loadReel(i) {
  let e = reels.get(i);
  if (e) return e;
  let t = new Image();
  (t.decoding = "async"), (t.src = i);
  let n = {
    img: t,
    ready: !1,
    tex: null,
  };
  return (
    reels.set(i, n),
    t.decode().then(
      () => void (n.ready = !0),
      () => {},
    ),
    n
  );
}
function uploadReel(i) {
  if (i.tex) return !0;
  if (!i.ready) return !1;
  let e = new THREE.Texture(i.img);
  return (
    (e.colorSpace = THREE.NoColorSpace),
    (e.generateMipmaps = !1),
    (e.minFilter = THREE.LinearFilter),
    (e.needsUpdate = !0),
    renderer.initTexture(e),
    (i.tex = e),
    !0
  );
}
function showReel(i) {
  if (reelState.up === i) return !0;
  let e = loadReel(i);
  return uploadReel(e) ? (press.reel(e.tex), reelState.up || (reelState.a = 0), (reelState.up = i), !0) : !1;
}
var FILM_BOX = {
    work: 3,
    rad: 22,
    edge: 8,
  },
  MORPH_SPAN = {
    morph: [0.5, 1.4],
  },
  FILM_FADE = {
    out: 0.3,
    in: 0.5,
  },
  FILM_BAR = {
    h: 44,
    max: 520,
    gap: 12,
  },
  EMPTY_RECT = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
  },
  films = [0, 1].map((i) => ({
    i: i,
    video: queryOne(i ? "#film-video2" : "#film-video"),
    on: !1,
    going: !1,
    leaving: !1,
    came: !1,
    e: 0,
    hides: 0,
    shown: 0,
    a: 1,
    fade: 1,
    light: 1,
    tex: null,
    pump: !1,
    mark: 0,
    vt: 0,
    still: 0,
    va: 16 / 9,
    keepAt: EMPTY_RECT,
    sh: null,
    el: null,
    reel: "",
    page: null,
    primed: "",
  })),
  filmUi = {
    ui: EMPTY_RECT,
    on: !1,
    at: "",
    bar: EMPTY_RECT,
    track: EMPTY_RECT,
    va: 0,
    parts: [EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT],
  },
  filmBar = {
    bar: filmUiEl.querySelector(".fv-bar"),
    play: filmUiEl.querySelector(".fv-play"),
    sound: filmUiEl.querySelector(".fv-sound"),
    land: filmUiEl.querySelector(".fv-land"),
    track: filmUiEl.querySelector(".fv-track"),
    time: filmUiEl.querySelector(".fv-time"),
    dur: filmUiEl.querySelector(".fv-dur"),
    of: null,
    a: 0,
    t: 0,
    shown: !1,
    through: !1,
    over: !1,
    run: null,
    grow: 0,
    sec: -1,
    jelly: {
      s: 0,
      v: 0,
      rate: 0,
      push: 0,
    },
  },
  BAR_JELLY = {
    k: 0.06,
    max: 0.16,
    reach: 0.3,
    stiff: 300,
    damp: 13,
  },
  activeFilm = () => films.find((i) => i.on && i.sh === sheet && !i.leaving) ?? null,
  anyFilm = () => films.some((i) => i.on),
  PAGE_PARTS = [".sh-col", ".sh-nav", ".sh-play", ".sh-ring"],
  elementRect = (i, e = 0) => {
    let t = i.getBoundingClientRect();
    return {
      x: t.left - e,
      y: t.top - e,
      w: t.width + 2 * e,
      h: t.height + 2 * e,
    };
  },
  FIT_TOLERANCE = 1.12;
function filmBoxIn(i, e) {
  let t = FILM_BOX.edge,
    n = Math.max(1, i.w - 2 * t);
  if (!sheet.stacked) {
    let c = Math.max(1, i.h - 3 * t - FILM_BAR.h);
    if ((!COARSE && n > c) || Math.abs(Math.log((e * c) / n)) < Math.log(FIT_TOLERANCE))
      return {
        x: i.x + t,
        y: i.y + t,
        w: n,
        h: c,
        bar: "foot",
      };
  }
  let s = Math.max(1, i.h - 2 * t),
    r = Math.min(n, s * e),
    a = r / e,
    o = s - a >= 2 * (FILM_BAR.h + FILM_BAR.gap),
    l = o ? (FILM_BAR.h + FILM_BAR.gap) / 2 : 0;
  return {
    x: i.x + t + (n - r) / 2,
    y: i.y + t + (s - a) / 2 - l,
    w: r,
    h: a,
    bar: o ? "under" : "over",
  };
}
var EMPTY_BAR_BOX = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    a: 0,
  },
  landscape = {
    on: !1,
    phase: null,
    k: 0,
    a: 0,
    t: 0,
    g: 0,
    v: 0,
    lay: 0,
    held: !1,
    wide: !1,
    want: null,
    flow: 0,
    mid: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
    },
    strip: !1,
    B0: EMPTY_BAR_BOX,
    B1: EMPTY_BAR_BOX,
    ends: [0, 0, 1],
  },
  TURN_TUNING = {
    turn: 1.6,
    lay: 0.6,
    edge: 12,
    small: 0.82,
    lift: 18,
    in: 8,
    on: {
      small: [0, 0.2],
      lead: [0.06, 0.46],
      tail: [0.18, 0.46],
      down: [0.56, 0.3],
    },
    off: {
      small: [0, 0.2],
      lead: [0.2, 0.42],
      tail: [0.3, 0.4],
      down: [0.56, 0.3],
    },
    bare: {
      time: 0.75,
    },
  },
  STRIP_PINCH = {
    pinch: 0.25,
  },
  TURN_SPRING = {
    spin: {
      w: 6.8,
      z: 0.92,
    },
    size: {
      w: 6.6,
      z: 0.62,
      lag: 0.07,
    },
    stretch: [0.07, 0.05],
    lag: 0.08,
    round: 16,
    settle: 0.85,
    curl: 1.15,
  },
  STRIP_CURL = {
    r: 90,
    share: 0.24,
    when: [0.04, 0.78],
    ripple: 0.35,
  };
function pointOnCurl(i, e, t, n) {
  if (i < 0) return [e + n - i, t];
  let s = (Math.PI / 2) * n;
  if (i < s) {
    let r = Math.PI / 2 + i / Math.max(n, 0.001);
    return [e + n + n * Math.cos(r), t - n + n * Math.sin(r)];
  }
  return [e, t - n - (i - s)];
}
function dampedStep(i, e, t) {
  if (i <= 0) return 0;
  let n = e * Math.sqrt(1 - t * t);
  return 1 - Math.exp(-t * e * i) * (Math.cos(n * i) + ((t * e) / n) * Math.sin(n * i));
}
var MID_SPRING = {
    mid: {
      w: 12,
      z: 0.68,
      most: 38,
      share: 0.14,
    },
  },
  isTurning = () => landscape.on || landscape.phase !== null,
  isPhoneLandscape = () => inkSheets && W > H4 && Math.min(W, H4) < 600,
  isTurnedPortrait = () => landscape.on && H4 > W,
  landscapeFrame = () =>
    H4 > W
      ? {
          x: W / 2 - H4 / 2,
          y: H4 / 2 - W / 2,
          w: H4,
          h: W,
        }
      : {
          x: 0,
          y: 0,
          w: W,
          h: H4,
        };
function landscapeBarRect() {
  let i = landscapeFrame(),
    e = TURN_TUNING.edge;
  return {
    x: i.x + e,
    y: i.y + i.h - e - FILM_BAR.h,
    w: i.w - 2 * e,
    h: FILM_BAR.h,
  };
}
function fitRectToScreen(i, e, t) {
  let [n, s] = [i.x + i.w / 2, i.y + i.h / 2],
    [r, a] = [Math.abs(Math.cos(e)), Math.abs(Math.sin(e))],
    o = (i.w / 2) * r + (i.h / 2) * a,
    l = (i.w / 2) * a + (i.h / 2) * r,
    c = clamp(Math.min((Math.min(n, W - n) - t) / Math.max(o, 1), (Math.min(s, H4 - s) - t) / Math.max(l, 1)), 0.2, 1);
  return c >= 1
    ? i
    : {
        x: n - (i.w * c) / 2,
        y: s - (i.h * c) / 2,
        w: i.w * c,
        h: i.h * c,
      };
}
function blendRects(i, e, t, n) {
  let s = clamp01(t),
    r = mix(i.x + i.w / 2, e.x + e.w / 2, s),
    a = mix(i.y + i.h / 2, e.y + e.h / 2, s),
    o = Math.exp(mix(Math.log(Math.max(i.w, 1)), Math.log(e.w), t)) * (1 + TURN_SPRING.stretch[0] * n),
    l = Math.exp(mix(Math.log(Math.max(i.h, 1)), Math.log(e.h), t)) * (1 - TURN_SPRING.stretch[1] * n);
  return {
    x: r - o / 2,
    y: a - l / 2,
    w: o,
    h: l,
  };
}
var rectToBox = (i, e) => ({
    x: i.x + i.w / 2,
    y: i.y + i.h / 2,
    w: e ? i.h : i.w,
    h: e ? i.w : i.h,
    a: e ? Math.PI / 2 : 0,
  }),
  boxEnds = (i) => {
    let [e, t] = [(Math.cos(i.a) * i.w) / 2, (Math.sin(i.a) * i.w) / 2];
    return [i.x - e, i.y - t, i.x + e, i.y + t];
  };
function rayToScreenEdge(i, e, t, n) {
  let s = [t > 1e-6 ? (W - i) / t : t < -1e-6 ? -i / t : 1 / 0, n > 1e-6 ? (H4 - e) / n : n < -1e-6 ? -e / n : 1 / 0];
  return Math.max(0, Math.min(s[0], s[1]));
}
function stepStripMid(i, e, t) {
  let { w: n, z: s } = MID_SPRING.mid,
    r = landscape.mid,
    a = Math.max(1, Math.ceil(i * 240));
  for (let o = 0; o < a; o++)
    (r.vx += (n * n * (e - r.x) - 2 * s * n * r.vx) * (i / a)),
      (r.vy += (n * n * (t - r.y) - 2 * s * n * r.vy) * (i / a)),
      (r.x += r.vx * (i / a)),
      (r.y += r.vy * (i / a));
}
var toLandscapePoint = (i, e) => [W / 2 - (e - H4 / 2), H4 / 2 + (i - W / 2)];
function syncTurnButton() {
  filmBar.land.classList.toggle("off", landscape.on),
    setAttr(filmBar.land, "aria-label", textFor(landscape.on ? "smallScreen" : "fullScreen"));
}
function resetTurn() {
  Object.assign(landscape, {
    on: !1,
    phase: null,
    k: 0,
    a: 0,
    g: 0,
    v: 0,
    t: 0,
    lay: 0,
    held: !1,
    want: null,
    flow: 0,
    strip: !1,
  }),
    press.strip(null, EMPTY_RECT, 0, 0, landscape.ends, 0, 0, 0, 0),
    filmUiEl.classList.remove("land"),
    filmBar.bar.classList.remove("turned"),
    syncTurnButton();
}
function growRect2(i, e) {
  let t = i.h > i.w,
    n = t ? i.w : i.h,
    s = (t ? i.h : i.w) * Math.min(1, e);
  return s < n * 0.5
    ? EMPTY_RECT
    : t
      ? {
          x: i.x,
          y: i.y,
          w: i.w,
          h: s,
        }
      : {
          x: i.x,
          y: i.y,
          w: s,
          h: i.h,
        };
}
var stripInk = {
  canvas: document.createElement("canvas"),
  tex: null,
};
function printBarStrip() {
  let i = activeFilm(),
    e = elementRect(filmBar.bar),
    t = elementRect(filmBar.track);
  if (!i || !e.w || !e.h || filmBar.a < 1) return null;
  let n = isTurnedPortrait(),
    s = dprInitial,
    [r, a] = n ? [e.h, e.w] : [e.w, e.h],
    o = n ? [t.y - e.y, e.y + e.h - t.y - t.h, r] : [t.x - e.x, e.x + e.w - t.x - t.w, r],
    l = stripInk.canvas,
    [c, h] = [Math.max(1, Math.round(r * s)), Math.max(1, Math.round(a * s))];
  (l.width !== c || l.height !== h) && (([l.width, l.height] = [c, h]), stripInk.tex?.dispose(), (stripInk.tex = null));
  let u = l.getContext("2d");
  u.setTransform(1, 0, 0, 1, 0, 0),
    u.clearRect(0, 0, c, h),
    n ? u.setTransform(0, -1, 1, 0, -e.y * s, (e.x + e.w) * s) : u.setTransform(1, 0, 0, 1, -e.x * s, -e.y * s),
    u.drawImage(uiInk.canvas, 0, 0);
  let f = Number.isFinite(i.video.duration) && i.video.duration > 0 ? i.video.currentTime / i.video.duration : 0,
    [d, m, g] = [o[0], r - o[1], a / 2];
  u.setTransform(s, 0, 0, s, 0, 0), (u.strokeStyle = u.fillStyle = getComputedStyle(filmBar.bar).color);
  let p = reels.get(i.reel);
  if (p?.ready) drawFilmstrip(u, p.img, d, g, m - d, f);
  else {
    (u.lineWidth = 2), (u.lineCap = "round");
    for (let [v, _] of [
      [0.3, m],
      [1, d + (m - d) * f],
    ])
      (u.globalAlpha = v), u.beginPath(), u.moveTo(d, g), u.lineTo(_, g), u.stroke();
    u.beginPath(), u.arc(d + (m - d) * f, g, 4, 0, Math.PI * 2), u.fill(), (u.globalAlpha = 1);
  }
  return (
    stripInk.tex ||
      ((stripInk.tex = new THREE.CanvasTexture(l)),
      (stripInk.tex.minFilter = stripInk.tex.magFilter = THREE.LinearFilter),
      (stripInk.tex.generateMipmaps = !1),
      (stripInk.tex.colorSpace = THREE.NoColorSpace)),
    (stripInk.tex.needsUpdate = !0),
    o
  );
}
var FILMSTRIP = {
  h: 13,
  r: 6,
  cols: 8,
  rows: 4,
  cw: 96,
  ch: 54,
};
function drawFilmstrip(i, e, t, n, s, r) {
  let a = i.strokeStyle,
    o = 2 * FILMSTRIP.h,
    l = n - FILMSTRIP.h,
    c = Math.max(1, Math.floor(s / (o * (FILMSTRIP.cw / FILMSTRIP.ch)) + 0.5)),
    h = s / c,
    u = FILMSTRIP.cols * FILMSTRIP.rows;
  i.save(), i.beginPath(), i.roundRect(t, l, s, o, FILMSTRIP.r), i.clip();
  for (let d = 0; d < c; d++) {
    let m = Math.min(Math.floor(((d + 0.5) / c) * u), u - 1),
      g = h / o / (FILMSTRIP.cw / FILMSTRIP.ch),
      [p, v] = g < 1 ? [FILMSTRIP.cw * g, FILMSTRIP.ch] : [FILMSTRIP.cw, FILMSTRIP.ch / g];
    i.drawImage(
      e,
      (m % FILMSTRIP.cols) * FILMSTRIP.cw + (FILMSTRIP.cw - p) / 2,
      Math.floor(m / FILMSTRIP.cols) * FILMSTRIP.ch + (FILMSTRIP.ch - v) / 2,
      p,
      v,
      t + d * h,
      l,
      h,
      o,
    );
  }
  (i.fillStyle = "rgba(0, 0, 0, 0.45)"), i.fillRect(t + s * r, l, s * (1 - r), o), (i.fillStyle = "rgba(0, 0, 0, 0.5)");
  for (let d = 1; d < c; d++) i.fillRect(t + d * h - 0.5, l, 1, o);
  i.restore(),
    (i.globalAlpha = 0.3),
    (i.lineWidth = 1),
    (i.strokeStyle = a),
    i.beginPath(),
    i.roundRect(t + 0.5, l + 0.5, s - 1, o - 1, FILMSTRIP.r),
    i.stroke(),
    (i.globalAlpha = 1);
  let f = t + s * r;
  i.beginPath(), i.roundRect(f - 1.5, l - 3, 3, o + 6, 1.5), (i.fillStyle = "#fff"), i.fill(), i.stroke();
}
function setFilmFullscreen(i) {
  let e = activeFilm();
  if (!e) return;
  if (landscape.phase) return void (landscape.want = i === landscape.on ? null : i);
  let t = printBarStrip(),
    n = rectToBox(elementRect(filmBar.bar), isTurnedPortrait());
  Object.assign(landscape, {
    on: i,
    phase: "turn",
    t: 0,
    strip: !!t,
    held: !i && isPhoneLandscape(),
  }),
    t && (landscape.ends = t),
    syncTurnButton(),
    layoutFilmUi(e),
    Object.assign(landscape, {
      B0: n,
      B1: rectToBox(elementRect(filmBar.bar), isTurnedPortrait()),
      mid: {
        x: n.x,
        y: n.y,
        vx: 0,
        vy: 0,
      },
    }),
    t || (filmBar.t = 0);
}
function stepTurn(i) {
  if (!landscape.phase) return;
  if (!activeFilm()) return resetTurn();
  let t = PILL_TIMING.dot + PILL_TIMING.run;
  if (((landscape.t += i), landscape.phase === "turn")) {
    let n = clamp01(landscape.t / (TURN_TUNING.turn * (landscape.strip ? 1 : TURN_TUNING.bare.time))),
      s = (m) => ramp(n, m[0], m[1]),
      { spin: r, size: a, settle: o } = TURN_SPRING,
      l = landscape.t,
      c = 1 - smoothBetween(o, 1, n),
      h = 1 + (dampedStep(l, r.w, r.z) - 1) * c,
      u = 1 + (dampedStep(l - a.lag, a.w, a.z) - 1) * c;
    (landscape.a = landscape.on ? h : 1 - h),
      (landscape.g = landscape.on ? u : 1 - u),
      (landscape.k = clamp01(landscape.g));
    let f = 1 / 240,
      d = (dampedStep(l + f, r.w, r.z) - dampedStep(l - f, r.w, r.z)) / (2 * f);
    if (
      ((landscape.v = H4 > W ? clamp01(d / (0.4 * r.w)) * c : 0),
      (landscape.flow = TURN_SPRING.lag * landscape.v * (landscape.on ? 1 : -1)),
      landscape.strip && landscape.B0.a !== landscape.B1.a)
    ) {
      let m = easeOpenUpright(s(STRIP_CURL.when)),
        g = landscape.on ? m : 1 - m,
        [p, v] = landscape.B0.a === 0 ? [landscape.B0, landscape.B1] : [landscape.B1, landscape.B0],
        _ = Math.min(STRIP_CURL.r, STRIP_CURL.share * Math.min(W, H4)) * Math.sin(Math.PI * g),
        T = mix(p.x - p.w / 2, v.x, smoothBetween(0, 0.3, g)),
        y = mix(p.y, v.y + v.w / 2, smooth(g)),
        b = mix(p.w, v.w, smooth(g)),
        w = mix(p.h, v.h, g),
        M = (Math.PI / 2) * _ + v.w * smooth(g),
        x = pointOnCurl(M - b / 2, T, y, _),
        E = Math.sin(Math.PI * g);
      press.strip(
        stripInk.tex,
        {
          x: 0,
          y: 0,
          w: b,
          h: w,
        },
        0,
        1,
        landscape.ends,
        E * TURN_TUNING.lift,
        0,
        E * STRIP_CURL.ripple * PLAY_MORPH_ARC.ripple,
        M * 0.02,
        0,
        {
          x: T,
          y: y,
          r: _,
          s: M,
          c: x,
          reach: b / 2 + w,
        },
      );
    } else if (landscape.strip) {
      let m = landscape.on ? TURN_TUNING.on : TURN_TUNING.off,
        [g, p, v] = [easeOpenUpright(s(m.lead)), easeOpenUpright(s(m.tail)), s(m.down)],
        _ = easeOpenUpright(s(m.small)) * (1 - easeClose(v)),
        T = 1 - (1 - TURN_TUNING.small) * _,
        [y, b, w, M] = boxEnds(landscape.B0),
        [x, E, R, I] = boxEnds(landscape.B1),
        [L, D, F, N] = [mix(y, x, p), mix(b, E, p), mix(w, R, g), mix(M, I, g)],
        [B, H] = [(L + F) / 2, (D + N) / 2],
        Z = Math.atan2(N - D, F - L),
        C = landscape.ends,
        G = Math.max(Math.hypot(F - L, N - D), C[0] + C[1] + 24) * T,
        $ = mix(landscape.B0.h, landscape.B1.h, (g + p) / 2) * T;
      stepStripMid(i, B, H);
      let [ae, le] = [-Math.sin(Z), Math.cos(Z)],
        He = Math.min(MID_SPRING.mid.most, MID_SPRING.mid.share * G),
        Ye = clamp(
          (landscape.mid.x - B) * ae + (landscape.mid.y - H) * le,
          -Math.min(He, Math.max(0, rayToScreenEdge(B, H, -ae, -le) - $ / 2 - 6)),
          Math.min(He, Math.max(0, rayToScreenEdge(B, H, ae, le) - $ / 2 - 6)),
        ),
        ot = Math.sin(Math.PI * Math.min(1, (g + p) / 2)),
        J = fitRectToScreen(
          {
            x: B - G / 2,
            y: H - $ / 2,
            w: G,
            h: $,
          },
          Z,
          _ * TURN_TUNING.in + ot * PLAY_MORPH_ARC.ripple,
        ),
        Q = (T * J.w) / Math.max(G, 1),
        ge = STRIP_PINCH.pinch * clamp01(Math.abs(g - p) * 3) * (1 - easeClose(v));
      press.strip(
        stripInk.tex,
        J,
        Z,
        1,
        [C[0] * Q, C[1] * Q, C[2] * Q],
        _ * TURN_TUNING.lift,
        (Ye * J.w) / Math.max(G, 1),
        ot * PLAY_MORPH_ARC.ripple,
        g * 7 + p * 4 + v * 5,
        ge,
      );
    }
    return n < 1
      ? void 0
      : landscape.strip
        ? (Object.assign(landscape, {
            phase: null,
            flow: 0,
            v: 0,
            strip: !1,
          }),
          press.strip(null, EMPTY_RECT, 0, 0, landscape.ends, 0, 0, 0, 0),
          (filmBar.t = t),
          applyWantedTurn())
        : void Object.assign(landscape, {
            phase: "lay",
            t: 0,
            lay: 0,
            flow: 0,
            v: 0,
          });
  }
  (landscape.lay = clamp01(landscape.t / TURN_TUNING.lay)),
    !(landscape.lay < 1) && ((landscape.phase = null), (filmBar.t = t), applyWantedTurn());
}
function applyWantedTurn() {
  let i = landscape.want;
  (landscape.want = null), i !== null && i !== landscape.on && setFilmFullscreen(i);
}
function layoutFilmUi(i) {
  (filmUi.at = `${W}x${H4}`), (landscape.wide = isPhoneLandscape());
  let e = sheet.rect,
    t = landscape.on
      ? {
          x: 0,
          y: 0,
          w: W,
          h: H4,
        }
      : e;
  Object.assign(filmUiEl.style, {
    left: `${t.x}px`,
    top: `${t.y}px`,
    width: `${t.w}px`,
    height: `${t.h}px`,
  }),
    filmUiEl.classList.toggle("narrow", sheet.stacked),
    filmUiEl.classList.toggle("land", landscape.on),
    filmBar.bar.classList.toggle("turned", isTurnedPortrait());
  let n = [i.el, sheetEl].map((h) => h?.querySelector(".sh-close")).find((h) => !!h?.offsetWidth);
  n &&
    (i.keepAt = {
      x: n.offsetLeft,
      y: n.offsetTop,
      w: n.offsetWidth,
      h: n.offsetHeight,
    }),
    (filmUi.ui = hasCloseTag ? EMPTY_RECT : elementRect(filmCloseButton, 2));
  let s = filmAspect(i),
    r = filmBoxIn(e, s),
    a = FILM_BOX.edge,
    o = r.bar === "foot" ? e.w - 2 * a : Math.min(FILM_BAR.max, r.bar === "under" ? r.w : r.w - 2 * FILM_BAR.gap),
    l = r.bar === "foot" ? a : r.x - e.x + (r.w - o) / 2,
    c =
      r.bar === "foot"
        ? e.h - a - FILM_BAR.h
        : r.bar === "under"
          ? r.y - e.y + r.h + FILM_BAR.gap
          : r.y - e.y + r.h - FILM_BAR.gap - FILM_BAR.h;
  if (landscape.on) {
    let h = landscapeBarRect(),
      [u, f] = isTurnedPortrait() ? toLandscapePoint(h.x + h.w / 2, h.y + h.h / 2) : [h.x + h.w / 2, h.y + h.h / 2];
    Object.assign(filmBar.bar.style, {
      left: `${u - h.w / 2}px`,
      top: `${f - h.h / 2}px`,
      width: `${h.w}px`,
    });
  } else
    Object.assign(filmBar.bar.style, {
      left: `${l}px`,
      top: `${c}px`,
      width: `${o}px`,
    });
  (filmUi.bar = elementRect(filmBar.bar, 1)),
    (filmUi.track = elementRect(filmBar.track)),
    (filmUi.parts = [filmBar.play, filmBar.time, filmBar.dur, filmBar.sound, filmBar.land].map((h) => elementRect(h))),
    (filmUi.va = s);
}
var filmAspect = (i) => (i.video.videoWidth && i.video.videoHeight ? i.video.videoWidth / i.video.videoHeight : 16 / 9),
  duckMusic = () =>
    soundtrack.duck(
      films.some(
        (i) => i.on && !i.leaving && !i.video.muted && (!i.video.paused || (!!filmBar.run && i === activeFilm())),
      ),
    ),
  resumeTimes = new Map(),
  rememberTime = (i) =>
    void (i.primed && Number.isFinite(i.video.currentTime) && resumeTimes.set(i.primed, i.video.currentTime)),
  onGithubPages = !COARSE && /\.github\.io$/.test(location.hostname),
  videoSources = (i) => (onGithubPages ? [...i.video.map((e) => e.replace(/\.mp4$/, "-hd.mp4")), ...i.video] : i.video);
function setFilmSources(i, e) {
  i.video.replaceChildren(
    ...videoSources(e).map((n) => {
      let s = document.createElement("source");
      return (s.src = n), (s.type = `video/${n.split(".").pop()}`), s;
    }),
  ),
    (i.primed = e.video[0]),
    i.video.load();
  let t = resumeTimes.get(i.primed) ?? 0;
  t > 0 && (i.video.currentTime = t);
}
function primeFilm() {
  let i = films[0];
  if (state !== "sheet" && i.primed && !i.on && !isDriving()) {
    i.video.replaceChildren(), i.video.load(), (i.primed = "");
    return;
  }
  if (state !== "sheet" || isDriving() || pageTurning || swipe.on || idle.t < 0.6 || films.some((t) => t.on)) return;
  let e = PROJECTS[ribbon.fly.card];
  !e || i.primed === e.video[0] || ((i.video.preload = "auto"), setFilmSources(i, e));
}
function startFilm(i, e, t, n, s) {
  (i.on = !0),
    (i.going = i.leaving = !1),
    (i.came = !s),
    (i.page = null),
    (i.sh = e),
    (i.el = t),
    Object.assign(i, {
      e: s ? 0 : 1,
      hides: s ? 0 : 1,
      shown: 0,
      a: 1,
      fade: s ? 1 : 0,
      light: 1,
      pump: !1,
      mark: 0,
      vt: 0,
      still: 0,
      va: 16 / 9,
      keepAt: EMPTY_RECT,
    }),
    i.primed !== n.video[0] && setFilmSources(i, n),
    i.video.play().catch(() => {}),
    (i.tex = new THREE.VideoTexture(i.video)),
    (i.tex.colorSpace = THREE.NoColorSpace),
    s && i.video.readyState >= 2 && ((i.tex.needsUpdate = !0), (i.shown = 1));
  for (let r of PAGE_PARTS) t.querySelector(r).inert = !0;
  inkSheets ||
    gsap.to(t.querySelector(".sh-play"), {
      opacity: 0,
      duration: s && !playMorph.on ? 0.2 : 0,
      ease: "hc.in",
      overwrite: "auto",
    }),
    (filmUiEl.hidden = !1),
    (i.reel = n.reel),
    s && showReel(n.reel),
    layoutFilmUi(i),
    duckMusic();
}
function openFilm() {
  if (activeFilm() || state !== "sheet" || isDriving() || swipe.on) return;
  let i = films.find((l) => !l.on);
  if (!i) return;
  markStop("film");
  let e = sheet.toFirst() * 0.8,
    t = sheetEl.querySelector(".sh-play");
  Object.assign(playMorph, {
    at: elementRect(t),
    k: 0,
    a: 1,
    on: !REDUCED && !!t.offsetWidth,
    back: !1,
    done: !1,
  }),
    playMorph.on &&
      (playGlyphPieces.key !== playGlyphKey() && capturePlayGlyph(),
      Object.assign(glyphFlight, {
        at: measureGlyphPieces(t),
        ready: 0,
        clear: 0,
        bar: !1,
      })),
    startFilm(i, sheet, sheetEl, PROJECTS[ribbon.fly.card], !0);
  let n = DURATION.open * (ribbon.vert ? 1.4 : 1),
    s = ribbon.vert ? easeOpenUpright : easeOpen,
    [r, a] = inkSheets ? MORPH_SPAN.morph : [0, 0.82],
    o = e + n * Math.max(1, a);
  drive(
    o,
    (l) => {
      let c = l * o,
        h = clamp01((c - e) / n);
      (i.e = s(ramp(h, 0, 0.82))),
        (i.hides = smooth(ramp(h, 0.06, 0.4))),
        (playMorph.k = clamp01((c - (inkSheets ? e + n * r : 0)) / (inkSheets ? n * (a - r) : e + n * a)));
    },
    () =>
      void (
        hasCloseTag ||
        filmCloseButton.focus({
          preventScroll: !0,
        })
      ),
    0.55,
    "film",
  );
}
function invertEaseOpen(i) {
  let e = 0,
    t = 1;
  for (let n = 0; n < 20; n++) {
    let s = (e + t) / 2;
    easeOpenUpright(s) < i ? (e = s) : (t = s);
  }
  return (e + t) / 2;
}
function closeFilm() {
  let i = activeFilm();
  if (!i || i.going || state !== "sheet") return;
  if (landscape.on || landscape.phase) return setFilmFullscreen(!1);
  (i.going = !0), i.video.pause(), rememberTime(i), duckMusic();
  let e = i.el?.querySelector(".sh-nav");
  e && (e.inert = !1);
  let t = sheetEl.querySelector(".sh-play"),
    n = playMorph.on && !playMorph.back && !playMorph.done,
    s = !REDUCED && !!t.offsetWidth && (filmBar.a > 0 || n),
    r = n ? invertEaseOpen(1 - easeOpenUpright(playMorph.k)) : 0;
  playMorph.on &&
    !s &&
    (press.pieces(null, glyphFlight.now, playGlyphPieces.from, filmUi.parts, glyphFlight.turned, 0),
    press.morph(EMPTY_RECT, 0, 0, 0, 0, 1, EMPTY_RECT, 0)),
    Object.assign(playMorph, {
      at: elementRect(t),
      k: r,
      a: 1,
      on: s,
      back: !0,
      done: !1,
    }),
    s &&
      (playGlyphPieces.key !== playGlyphKey() && capturePlayGlyph(),
      n ||
        Object.assign(glyphFlight, {
          at: measureGlyphPieces(t),
          ready: 1,
          clear: 1,
          bar: !0,
        }),
      (filmBar.a = 0),
      inkSheets ||
        gsap.set(t, {
          opacity: 1,
          overwrite: "auto",
        })),
    drive(
      DURATION.close * (ribbon.vert ? 1.3 : 1),
      (a) => {
        (i.e = 1 - easeClose(ramp(a, 0.06, 0.86))),
          (i.hides = smooth(ramp(i.e, 0.2, 0.5))),
          (playMorph.k = r + (1 - r) * ramp(a, 0.04, 0.8));
      },
      () => {
        (playMorph.done = !0),
          endFilm(i),
          !inkSheets &&
            !s &&
            gsap.to(t, {
              opacity: 1,
              duration: 0.35,
              ease: "hc.out",
              overwrite: "auto",
            }),
          t.focus({
            preventScroll: !0,
          });
      },
      0.45,
      "film",
    );
}
function leaveFilm(i) {
  (i.leaving = !0), i.video.pause(), rememberTime(i), duckMusic();
}
function endFilm(i) {
  (i.on = i.going = i.leaving = i.came = !1), (i.page = null), i.video.pause();
  let e = i.video;
  if (
    (setTimeout(() => {
      i.on || (e.replaceChildren(), e.load(), (i.primed = ""));
    }),
    i.tex?.dispose(),
    (i.tex = null),
    i.el)
  )
    for (let t of PAGE_PARTS) i.el.querySelector(t).inert = !1;
  (i.sh = i.el = null),
    press.film(i.i, null),
    !anyFilm() &&
      ((filmUiEl.hidden = !0),
      (filmUi.on = !1),
      Object.assign(playPill, {
        t: 0,
        a: 0,
      }),
      Object.assign(filmBar, {
        a: 0,
        t: 0,
        through: !1,
      }),
      press.pill(null, EMPTY_RECT, 0),
      press.bar(null, EMPTY_RECT, 0),
      Object.assign(filmBar.jelly, {
        s: 0,
        v: 0,
        rate: 0,
        push: 0,
      }),
      press.jelly(0, 0, 0),
      (press.calm = !1),
      resetTurn(),
      inkSheets || uiInk.clipTo(filmUiEl, null),
      (filmBar.of = null));
}
var filmCovering = () =>
  films.some((i) => i.on && i.sh === sheet && !i.going && !i.leaving && i.e >= 1 && i.shown >= 1 && i.fade >= 1);
function updateFilms(i) {
  if (anyFilm()) {
    stepTurn(i);
    for (let e of films) {
      if (!e.on || !e.sh) continue;
      let t = e.sh === sheet && !e.leaving;
      if (t && filmUi.at !== `${W}x${H4}` && inkSheets) {
        let w = isPhoneLandscape(),
          M = w !== landscape.wide && w !== landscape.on;
        (M || landscape.on) && press.strip(null, EMPTY_RECT, 0, 0, landscape.ends, 0, 0, 0, 0),
          M
            ? Object.assign(landscape, {
                on: w,
                phase: "turn",
                t: 0,
                k: w ? 0 : 1,
                a: w ? 0 : 1,
                g: w ? 0 : 1,
                held: !1,
                strip: !1,
              })
            : landscape.on &&
              Object.assign(landscape, {
                phase: "lay",
                t: 0,
                k: 1,
                a: 1,
                g: 1,
                lay: 0,
                held: !1,
                strip: !1,
              }),
          (landscape.held = !1),
          (filmBar.t = 0),
          syncTurnButton();
      }
      t &&
        isPhoneLandscape() &&
        !landscape.on &&
        !landscape.phase &&
        !landscape.held &&
        e.e >= 1 &&
        !e.going &&
        filmBar.a >= 1 &&
        !playMorph.on &&
        setFilmFullscreen(!0),
        t && (filmUi.at !== `${W}x${H4}` || !e.keepAt.w) && !isDriving() && layoutFilmUi(e);
      let n = e.video,
        s = e.tex;
      if (s && !n.paused && n.readyState >= 2) {
        let w = n.currentTime !== e.vt;
        (e.vt = n.currentTime),
          (e.still = s.version === e.mark ? e.still + i : 0),
          e.still > 0.25 && (e.pump = !0),
          e.pump && w && (s.needsUpdate = !0),
          (e.mark = s.version);
      }
      let r = !!s && s.version > 0 && n.readyState >= 2;
      (e.shown = r ? Math.min(1, e.shown + i / 0.35) : s && s.version > 0 ? e.shown : 0),
        (e.light += ((n.paused && !e.going && !e.leaving ? 0.8 : 1) - e.light) * damp(8, i)),
        e.leaving && !e.page
          ? (e.fade = REDUCED ? 0 : Math.max(0, e.fade - i / FILM_FADE.out))
          : !e.leaving && e.fade < 1 && (e.fade = REDUCED ? 1 : Math.min(1, e.fade + i / FILM_FADE.in));
      let a = e.page ? 1 : e.e,
        o = e.page ?? e.sh.clip ?? e.sh.rect;
      e.va += (filmAspect(e) - e.va) * damp(10, i);
      let l = t ? landscape.k : 0,
        c = t && H4 > W ? (landscape.a * Math.PI) / 2 : 0,
        h = t && landscape.phase === "turn",
        u = l > 0 || c > 0 || h,
        f = e.page || e.leaving || u ? EMPTY_RECT : e.sh.heroSlot(),
        d = t ? landscape.flow : 0,
        m = filmBoxIn(o, e.va),
        g = u ? blendRects(m, landscapeFrame(), t ? landscape.g : 0, t ? landscape.v : 0) : m,
        p = lerpRect(f, g, a),
        v = p.w,
        _ = p.h;
      e.va > p.w / Math.max(1, p.h) ? (v = _ * e.va) : (_ = v / e.va);
      let T = e.page ? 20 : mix(mix(FILM_BOX.work, FILM_BOX.rad, a), 0, l) + (t ? TURN_SPRING.round * landscape.v : 0);
      t && !inkSheets && uiInk.clipTo(filmUiEl, e.sh.clip ? o : null, 22, o.bow ?? 0), t && (tag.box = p);
      let y = e.keepAt,
        b = e.sh.rect;
      press.film(e.i, {
        tex: e.tex,
        box: p,
        rad: T,
        fly: h ? 0 : a,
        has: e.shown * smooth(e.fade) * (e.going && !e.page ? smoothBetween(0.02, 0.16, a) : 1),
        a: smooth(e.a),
        hides: e.hides,
        film: {
          x: p.x + (p.w - v) / 2,
          y: p.y + (p.h - _) / 2,
          w: v,
          h: _,
        },
        filmRad: T,
        paper: inkSheets ? 1 : paperLevel(isLight ? 1 : 0),
        light: e.light,
        keep:
          e.page || e.leaving || !y.w || u || (t && landscape.phase === "turn")
            ? EMPTY_RECT
            : {
                x: b.x + y.x - 2,
                y: b.y + y.y - 2,
                w: y.w + 4,
                h: y.h + 4,
              },
        ui: t && filmUi.on && !e.page && !u ? filmUi.ui : EMPTY_RECT,
        bar: t && filmBar.a > 0 && !e.page && !landscape.strip ? filmUi.bar : EMPTY_RECT,
        from: f,
        work: !e.came || e.shown >= 1 || e.going,
        clip: o,
        squeeze: e.sh === sheet && !pageTurning && !e.page && !u,
        full: u ? Math.max(l, 0.001) : 0,
        turn: c,
        pivot: [p.x + p.w / 2, p.y + p.h / 2],
        twist: [d, Math.hypot(p.w, p.h) / 2],
        curl: h ? TURN_SPRING.curl * landscape.v : 0,
      });
    }
    stepFilmPlayer(i);
  }
}
var keepReels = new Set(),
  reelPlan = {
    page: "",
    a: "",
    b: "",
    at: -1,
    out: !1,
    owed: !1,
  };
function planReels() {
  if (!pageOpen) return;
  let i = activeFilm(),
    e = reelPlan,
    t = sheet.project ? sheet.project.reel : "",
    n = films[0].on ? films[0].reel : "",
    s = films[1].on ? films[1].reel : "",
    r = ribbon.fly.card;
  if (t !== e.page || n !== e.a || s !== e.b || r !== e.at || !!i !== e.out) {
    Object.assign(e, {
      page: t,
      a: n,
      b: s,
      at: r,
      out: !!i,
      owed: !!i,
    });
    let o = PROJECTS.length;
    keepReels.clear();
    for (let l of [t, n, s, i ? PROJECTS[(r + 1) % o].reel : "", i ? PROJECTS[(r + o - 1) % o].reel : ""])
      l && keepReels.add(l);
    for (let [l, c] of reels)
      keepReels.has(l) ||
        (reelState.up === l && ((reelState.up = ""), press.reel(null)), c.tex?.dispose(), reels.delete(l));
    for (let l of keepReels) loadReel(l);
  }
  if (
    !e.owed ||
    !i ||
    isDriving() ||
    pageTurning ||
    swipe.on ||
    swipe.back ||
    landscape.phase ||
    filmBar.a < 1 ||
    idle.t <= 0.4
  )
    return;
  let a = !1;
  e.owed = !1;
  for (let o of keepReels) {
    let l = reels.get(o);
    !l || l.tex || (l.ready && !a ? (a = uploadReel(l)) : (e.owed = !0));
  }
}
