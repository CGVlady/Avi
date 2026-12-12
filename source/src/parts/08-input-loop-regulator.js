/**
 * PART 8. Loader end and input. 1) Film player: play-button glyph morph into the film bar, film pill, bar and scrub, seek and key/tap controls. 2) Pane buttons, links and credits, the DOM cursor, magnet and film tag, card film textures and device tilt. 3) Sheet swipe with bow and edge stretch, mouse/touch/wheel/key input. 4) Resize, quality cadence and trial, loader veil, picture loader and unveil. 5) Frame regulator and the main frame function, ticker.
 */
var formatClock = (i) => {
    let e = Math.max(0, Math.floor(i || 0));
    return `${Math.floor(e / 60)}:${String(e % 60).padStart(2, "0")}`;
  },
  setText = (i, e) => void (i.textContent !== e && (i.textContent = e)),
  setAttr = (i, e, t) => void (i.getAttribute(e) !== t && i.setAttribute(e, t));
function syncFilmButtons(i) {
  let e = i.video;
  filmBar.play.classList.toggle("off", e.paused),
    setAttr(filmBar.play, "aria-label", textFor(e.paused ? "play" : "pause")),
    filmBar.sound.classList.toggle("off", e.muted),
    setAttr(filmBar.sound, "aria-label", textFor(e.muted ? "unmute" : "mute"));
  let t = Number.isFinite(e.duration) ? e.duration : 0;
  setText(filmBar.dur, formatClock(t)), setAttr(filmBar.track, "aria-valuemax", String(Math.floor(t)));
}
var PILL_TIMING = {
    dot: 0.16,
    run: 0.5,
    at: 0.7,
  },
  playPill = {
    t: 0,
    a: 0,
  },
  playMorph = {
    at: EMPTY_RECT,
    k: 0,
    a: 0,
    on: !1,
    back: !1,
    done: !1,
  },
  PLAY_MORPH_ARC = {
    lift: [16, 0.3, 40],
    lag: [0.12, 6, 22],
    sag: [0.03, 6, 14],
    ripple: 3,
  },
  playGlyphEl = queryOne("#film-glyph"),
  playGlyphCapture = new InkPrinter([playGlyphEl]),
  playGlyphPieces = {
    key: "",
    from: [EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT],
  },
  playGlyphPieceCount = () => (sheet.stacked ? 5 : 4),
  playGlyphKey = () => `${isLight} ${language} ${dprInitial} ${playGlyphPieceCount()}`,
  GLYPH_PIECE_TIMING = {
    at: [0, 0.06, 0.12, 0.18, 0.24],
    run: 0.76,
    turn: [0.25, 0.85],
    back: [0.45, 0.95],
  },
  glyphFlight = {
    at: [EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT, EMPTY_RECT],
    now: [0, 1, 2, 3, 4].map(() => ({
      ...EMPTY_RECT,
    })),
    e: [0, 0, 0, 0, 0],
    turned: [0, 0, 0, 0, 0],
    ready: 0,
    clear: 0,
    bar: !1,
    line: {
      ...EMPTY_RECT,
    },
    lineA: 0,
  },
  glyphRange = document.createRange();
function measureGlyphPieces(i, e = playGlyphPieceCount()) {
  let t = elementRect(i.querySelector(".sh-play-ic")),
    n = i.querySelector("[data-t]"),
    s = n.firstChild,
    r = [];
  if (s instanceof Text)
    for (let u = 0; u < s.length; u++) {
      if (!s.data[u].trim()) continue;
      glyphRange.setStart(s, u), glyphRange.setEnd(s, u + 1);
      let f = glyphRange.getBoundingClientRect();
      f.width > 0 &&
        r.push({
          x: f.left,
          y: f.top,
          w: f.width,
          h: f.height,
        });
    }
  r.sort((u, f) => u.x - f.x);
  let a = r.length,
    o = (u) => ({
      x: u.x + u.w / 2,
      y: u.y + u.h / 2,
      w: 0,
      h: 0,
    });
  if (a < 3) {
    let u = elementRect(n),
      f = u.w / 3,
      d = {
        ...u,
        x: u.x + 2 * f,
        w: f,
      };
    return [
      t,
      {
        ...u,
        w: f,
      },
      {
        ...u,
        x: u.x + f,
        w: f,
      },
      d,
      e > 4 ? d : o(d),
    ];
  }
  let l = Math.ceil((a - 1) / 2),
    c = 1.5;
  for (let u = 1; u < a - 1; u++) {
    let f = r[u].x - (r[u - 1].x + r[u - 1].w);
    f > c && ([c, l] = [f, u]);
  }
  let h = (u, f) => {
    let [d, m] = [1 / 0, -1 / 0];
    for (let g = u; g < f; g++) [d, m] = [Math.min(d, r[g].y), Math.max(m, r[g].y + r[g].h)];
    return {
      x: r[u].x,
      y: d,
      w: r[f - 1].x + r[f - 1].w - r[u].x,
      h: m - d,
    };
  };
  return e > 4 && a - l >= 3
    ? [t, h(0, l), h(l, a - 2), r[a - 2], r[a - 1]]
    : [t, h(0, l), h(l, a - 1), r[a - 1], e > 4 ? r[a - 1] : o(r[a - 1])];
}
function capturePlayGlyph() {
  playGlyphEl.hidden = !1;
  let i = playGlyphEl.firstElementChild,
    e = i.getBoundingClientRect(),
    t = Math.ceil(e.right) + 2,
    n = Math.ceil(e.bottom) + 2;
  playGlyphCapture.resize(t, n, dprInitial),
    playGlyphCapture.capture(now),
    measureGlyphPieces(i).forEach(
      (s, r) =>
        (playGlyphPieces.from[r] = {
          x: s.x / t,
          y: s.y / n,
          w: s.w / t,
          h: s.h / n,
        }),
    ),
    (playGlyphEl.hidden = !0),
    (playGlyphCapture.tex.needsUpdate = !0),
    renderer.initTexture(playGlyphCapture.tex),
    (playGlyphPieces.key = playGlyphKey());
}
function stepPlayMorph(i) {
  if (!playMorph.on) return;
  let e = activeFilm();
  !playMorph.done &&
    (playMorph.k >= 1 || (!playMorph.back && (!e || e.going))) &&
    ((playMorph.done = !0),
    !playMorph.back &&
      playMorph.k >= 1 &&
      e &&
      !pageTurning &&
      !swipe.on &&
      ((filmBar.a = 1), (filmBar.t = PILL_TIMING.dot + PILL_TIMING.run)));
  let t = filmUi.bar,
    n = {
      x: t.x + 1,
      y: t.y + 1,
      w: t.w - 2,
      h: t.h - 2,
    },
    [s, r] = playMorph.back ? [n, playMorph.at] : [playMorph.at, n],
    a = easeOpenUpright(playMorph.k),
    o = lerpRect(s, r, a),
    l = Math.sin(Math.PI * playMorph.k),
    c = r.y + r.h / 2 - (s.y + s.h / 2),
    h = Math.hypot(r.x + r.w / 2 - (s.x + s.w / 2), c) + Math.abs(r.w - s.w) / 2,
    u = l * Math.min(PLAY_MORPH_ARC.lift[2], PLAY_MORPH_ARC.lift[0] + Math.abs(c) * PLAY_MORPH_ARC.lift[1]);
  o.y -= u;
  let f =
      l *
      (Math.abs(c) > 40
        ? -Math.sign(c) * clamp(Math.abs(c) * PLAY_MORPH_ARC.lag[0], PLAY_MORPH_ARC.lag[1], PLAY_MORPH_ARC.lag[2])
        : clamp(h * PLAY_MORPH_ARC.sag[0], PLAY_MORPH_ARC.sag[1], PLAY_MORPH_ARC.sag[2])),
    d = l * PLAY_MORPH_ARC.ripple,
    m = playMorph.k * 11;
  if (((playMorph.a = playMorph.done ? playMorph.a * (1 - damp(10, i)) : 1), playMorph.done && playMorph.a < 0.01))
    return (
      (playMorph.on = !1),
      press.pieces(null, glyphFlight.now, playGlyphPieces.from, filmUi.parts, glyphFlight.turned, 0),
      press.morph(EMPTY_RECT, 0, 0, 0, 0, 1, EMPTY_RECT, 0)
    );
  if (!t.w) return;
  let g = playMorph.at,
    p = filmUi.parts,
    v = playMorph.back ? GLYPH_PIECE_TIMING.back : GLYPH_PIECE_TIMING.turn,
    _ = !playMorph.back;
  for (let M = 0; M < 5; M++) {
    let x = glyphFlight.at[M],
      E = p[M],
      R = easeOpenUpright(ramp(playMorph.k, GLYPH_PIECE_TIMING.at[M], GLYPH_PIECE_TIMING.run)),
      I = playMorph.back ? 1 - R : R,
      L = mix((x.x + x.w / 2 - g.x) / g.w, (E.x + E.w / 2 - n.x) / n.w, I),
      D = mix((x.y + x.h / 2 - g.y) / g.h, (E.y + E.h / 2 - n.y) / n.h, I),
      F = mix(x.w, E.w, I),
      N = mix(x.h, E.h, I),
      B = glyphFlight.now[M];
    (B.x = o.x + L * o.w - F / 2), (B.y = o.y + D * o.h - N / 2), (B.w = F), (B.h = N);
    let H = smoothBetween(v[0], v[1], I);
    (glyphFlight.e[M] = I), (glyphFlight.turned[M] = H * glyphFlight.ready), H > 0 && (_ = !0);
  }
  let T = glyphFlight.now[1],
    y = glyphFlight.now[2],
    b = mix(3, 10, Math.min(glyphFlight.e[1], glyphFlight.e[2])),
    w = glyphFlight.line;
  (w.x = T.x + T.w + b),
    (w.w = Math.max(0, y.x - b - w.x)),
    (w.h = filmUi.track.h),
    (w.y = (T.y + T.h / 2 + y.y + y.h / 2) / 2 - w.h / 2),
    (glyphFlight.lineA = smoothBetween(2, 24, w.w)),
    (glyphFlight.clear =
      !playMorph.done && _ ? Math.min(1, glyphFlight.clear + i / 0.12) : Math.max(0, glyphFlight.clear - i / 0.12)),
    (glyphFlight.bar = !playMorph.done && _ && glyphFlight.clear >= 1),
    glyphFlight.bar &&
      filmBar.shown &&
      uiInk.quiet(filmUiEl) &&
      (glyphFlight.ready = Math.min(1, glyphFlight.ready + i / 0.12)),
    press.morph(o, playMorph.a, f, d, m, paperLevel(isLight ? 1 : 0), playMorph.at, playMorph.done ? 0 : 1, u),
    press.pieces(
      playGlyphCapture.tex,
      glyphFlight.now,
      playGlyphPieces.from,
      p,
      glyphFlight.turned,
      playMorph.done ? 0 : 1,
    );
}
function pillRect(i, e, t) {
  let n = easeOutCubic(clamp01(e / PILL_TIMING.dot)),
    s = easeOpenUpright(clamp01((e - PILL_TIMING.dot * 0.6) / PILL_TIMING.run)),
    r = i.h * n,
    a = r + Math.max(0, i.w - i.h) * s;
  return {
    x: t === "left" ? i.x + ((i.h - r) / 2) * (1 - s) : i.x + (i.w - a) / 2,
    y: i.y + (i.h - r) / 2,
    w: a,
    h: r,
  };
}
function stepFilmPlayer(i) {
  let e = activeFilm(),
    t = pageTurning || swipe.on || swipe.back,
    n =
      films.some((m) => m.on && !m.going && !m.page && !m.leaving && m.e >= PILL_TIMING.at) &&
      !landscape.on &&
      (!landscape.phase || (landscape.phase === "turn" && landscape.t > TURN_TUNING.turn * 0.55)) &&
      !t;
  t && (filmBar.a > 0 || playPill.a > 0) && (filmBar.through = !0),
    (playPill.a =
      landscape.on && landscape.phase
        ? 0
        : Math.abs(+n - playPill.a) < 0.004
          ? +n
          : playPill.a + (+n - playPill.a) * damp(n ? 14 : 18, i)),
    (playPill.t = n
      ? playPill.t + i
      : playPill.a > 0 || filmBar.through || landscape.on || landscape.phase
        ? playPill.t
        : 0),
    (filmUi.on = playPill.a > 0),
    press.pill(filmUiEl.hidden || hasCloseTag ? null : filmUi.ui, pillRect(filmUi.ui, playPill.t, "left"), playPill.a);
  let s = playMorph.on && !playMorph.done,
    r =
      !!e &&
      e.e >= 0.96 &&
      !e.going &&
      !e.page &&
      !pageTurning &&
      !swipe.on &&
      !swipe.back &&
      (!isDriving() || driveTag === "film"),
    a = r && !s ? 1 : 0;
  (filmBar.a = s ? 0 : Math.abs(a - filmBar.a) < 0.004 ? a : filmBar.a + (a - filmBar.a) * damp(r ? 14 : 16, i)),
    r && filmBar.a >= 1 && playPill.a >= 1 && (filmBar.through = !1),
    landscape.phase || (filmBar.t = r ? filmBar.t + i : filmBar.a > 0 || filmBar.through ? filmBar.t : 0);
  let o = filmBar.a > 0 || (s && glyphFlight.bar) || (inkSheets && filmBar.through && anyFilm());
  if (
    (o !== filmBar.shown &&
      ((filmBar.shown = o),
      (filmBar.bar.style.opacity = o ? "1" : "0"),
      (filmBar.bar.style.visibility = o ? "visible" : "hidden")),
    filmBar.bar.inert === filmBar.a > 0 && (filmBar.bar.inert = !(filmBar.a > 0)),
    s
      ? press.bar(glyphFlight.clear > 0 ? filmUi.bar : null, filmUi.bar, 1 - glyphFlight.clear)
      : press.bar(
          filmBar.a > 0 && !landscape.strip ? filmUi.bar : null,
          landscape.phase === "lay"
            ? growRect2(filmUi.bar, easeOpenUpright(landscape.lay) * 1.35)
            : pillRect(filmUi.bar, filmBar.t, "mid"),
          filmBar.a,
        ),
    press.lay(landscape.phase === "lay" ? easeOpenUpright(landscape.lay) * 1.35 : null),
    (filmBar.grow += ((filmBar.over || filmBar.run ? 1 : 0) - filmBar.grow) * damp(14, i)),
    !e)
  )
    return press.scrub(null, 0, 0, 0, isLight ? 0.949 : 0.071);
  filmBar.of !== e && ((filmBar.of = e), (filmBar.sec = -1), syncFilmButtons(e)),
    (reelState.a = showReel(e.reel) ? Math.min(1, reelState.a + i / 0.35) : 0),
    press.reelShown(smooth(reelState.a));
  let l = e.video,
    c = Number.isFinite(l.duration) && l.duration > 0 ? l.duration : 0,
    h = Math.floor(l.currentTime);
  h !== filmBar.sec &&
    ((filmBar.sec = h), setText(filmBar.time, formatClock(h)), setAttr(filmBar.track, "aria-valuenow", String(h))),
    s
      ? press.scrub(glyphFlight.line, c ? l.currentTime / c : 0, glyphFlight.lineA, 0, isLight ? 0.949 : 0.071)
      : press.scrub(
          filmUi.track,
          c ? l.currentTime / c : 0,
          landscape.strip ? 0 : filmBar.a,
          filmBar.grow,
          isLight ? 0.949 : 0.071,
          isTurnedPortrait(),
        );
  let u = filmBar.jelly;
  (u.rate += (u.push / Math.max(i, 0.001) - u.rate) * damp(20, i)),
    (u.push = 0),
    (u.v +=
      ((clamp(u.rate * BAR_JELLY.k, -BAR_JELLY.max, BAR_JELLY.max) - u.s) * BAR_JELLY.stiff - u.v * BAR_JELLY.damp) *
      i),
    (u.s += u.v * i),
    Math.abs(u.s) < 2e-4 && Math.abs(u.v) < 0.002 && Math.abs(u.rate) < 0.01 && (u.s = u.v = u.rate = 0);
  let f = filmUi.track,
    d = c ? l.currentTime / c : 0;
  isTurnedPortrait()
    ? press.jelly(filmBar.a > 0 ? u.s : 0, f.y + f.h * d, filmUi.bar.h * BAR_JELLY.reach, !0)
    : press.jelly(filmBar.a > 0 ? u.s : 0, f.x + f.w * d, filmUi.bar.w * BAR_JELLY.reach);
}
function scrubFilmToPointer(i, e) {
  let t = activeFilm(),
    n = t?.video,
    s = filmUi.track;
  if (!n || !Number.isFinite(n.duration) || !s.w) return;
  let r = clamp01(isTurnedPortrait() ? (e - s.y) / s.h : (i - s.x) / s.w);
  (filmBar.jelly.push += r - n.currentTime / n.duration),
    (n.currentTime = r * n.duration),
    t.tex && (t.tex.needsUpdate = !0);
}
filmBar.play.addEventListener("click", () => {
  let i = activeFilm();
  i && (i.video.paused ? i.video.play().catch(() => {}) : i.video.pause(), syncFilmButtons(i));
});
filmBar.land.addEventListener("click", () => {
  !activeFilm() || landscape.phase || filmBar.a < 1 || setFilmFullscreen(!landscape.on);
});
filmBar.sound.addEventListener("click", () => {
  let i = activeFilm();
  i && ((i.video.muted = !i.video.muted), syncFilmButtons(i), duckMusic());
});
filmBar.track.addEventListener("pointerenter", () => void (filmBar.over = !0));
filmBar.track.addEventListener("pointerleave", () => void (filmBar.over = !1));
filmBar.track.addEventListener("pointerdown", (i) => {
  let e = activeFilm()?.video;
  !e ||
    filmBar.a < 0.5 ||
    (i.stopPropagation(),
    filmBar.track.setPointerCapture(i.pointerId),
    (filmBar.run = {
      id: i.pointerId,
      play: !e.paused,
    }),
    (press.calm = !0),
    e.pause(),
    scrubFilmToPointer(i.clientX, i.clientY));
});
filmBar.track.addEventListener("pointermove", (i) => {
  filmBar.run?.id === i.pointerId && scrubFilmToPointer(i.clientX, i.clientY);
});
for (let i of ["pointerup", "pointercancel"])
  filmBar.track.addEventListener(i, (e) => {
    let t = filmBar.run;
    if (t?.id !== e.pointerId) return;
    (filmBar.run = null), (press.calm = !1);
    let n = activeFilm()?.video;
    n && t.play && n.play().catch(() => {});
  });
filmBar.track.addEventListener("keydown", (i) => {
  let e = activeFilm()?.video;
  if (!e || !Number.isFinite(e.duration)) return;
  let t = {
    ArrowLeft: e.currentTime - 5,
    ArrowRight: e.currentTime + 5,
    Home: 0,
    End: e.duration,
  }[i.key];
  t !== void 0 &&
    (i.preventDefault(),
    i.stopPropagation(),
    (filmBar.jelly.push += (clamp(t, 0, e.duration) - e.currentTime) / e.duration),
    (e.currentTime = clamp(t, 0, e.duration)));
});
for (let i of films) {
  for (let e of ["play", "pause", "volumechange", "durationchange"])
    i.video.addEventListener(e, () => {
      i === activeFilm() && syncFilmButtons(i), duckMusic();
    });
  i.video.addEventListener("loadedmetadata", () => {
    i === activeFilm() && Math.abs(filmAspect(i) - filmUi.va) > 0.001 && layoutFilmUi(i);
    let e = resumeTimes.get(i.primed) ?? 0;
    e > 0 && i.video.currentTime < 0.05 && e < i.video.duration && (i.video.currentTime = e);
  });
}
filmCloseButton.addEventListener("click", afterDrive(closeFilm));
for (let i of films) i.video.addEventListener("loadeddata", () => void (i.tex && (i.tex.needsUpdate = !0)));
window.addEventListener(
  "keydown",
  (i) => {
    !activeFilm() || i.key !== "Escape" || (i.stopImmediatePropagation(), afterDrive(closeFilm)());
  },
  !0,
);
var filmTapStart = null;
window.addEventListener("pointerdown", (i) => {
  let e = activeFilm();
  filmTapStart =
    e && !e.going && !isDriving() && !i.target.closest?.("button, a, .fv-bar")
      ? {
          x: i.clientX,
          y: i.clientY,
        }
      : null;
});
window.addEventListener("pointerup", (i) => {
  let e = filmTapStart;
  filmTapStart = null;
  let t = activeFilm(),
    n = sheet.rect;
  !e ||
    !t ||
    t.going ||
    isDriving() ||
    Math.hypot(i.clientX - e.x, i.clientY - e.y) > 8 ||
    i.clientX < n.x ||
    i.clientX > n.x + n.w ||
    i.clientY < n.y ||
    i.clientY > n.y + n.h ||
    (t.video.paused ? t.video.play().catch(() => {}) : t.video.pause());
});
function stepRibbonBy(i) {
  state !== "featured" ||
    (isDriving() && !isLeavingPane()) ||
    (ribbon.halt(), (ribbon.sc.target -= i * ribbon.pitch), (ribbon.intro.t = 1), (ribbon.last = performance.now()));
}
queryOne("#ui-prev").addEventListener("click", () => stepRibbonBy(-1));
queryOne("#ui-next").addEventListener("click", () => stepRibbonBy(1));
function fillPaneTexts() {
  for (let [i, e] of [
    [ringPanes.newsletter, "newsText"],
    [ringPanes.profile, "profileText"],
  ])
    revertSplitsIn(i), (i.querySelector(".pane-text").textContent = textFor(e));
  (ringPanes.profile.querySelector(".pane-tags").textContent = textFor("profileTags")),
    (ringPanes.newsletter.querySelector(".pane-note").textContent = "");
  for (let i of document.querySelectorAll(".pane-credit span")) i.textContent = textFor("madeBy");
  for (let i of document.querySelectorAll(".pane-credit a"))
    i.setAttribute("aria-label", `${textFor("madeBy")} VLADYONE, Instagram`);
}
(function () {
  let e = ringPanes.newsletter,
    t = e.querySelector("form"),
    n = e.querySelector(".pane-note");
  t.addEventListener("submit", (a) => {
    a.preventDefault();
    let o = t.querySelector("input");
    if (!o.value || !o.checkValidity()) {
      (n.textContent = textFor("badEmail")), fitPane("newsletter"), soundtrack.form(!1), o.focus();
      return;
    }
    (n.textContent = textFor("demoForm")), fitPane("newsletter"), soundtrack.form(!0);
  });
  let s = ringPanes.profile;
  fillPaneTexts();
  let r = s.querySelector(".pane-links");
  for (let a of CONTACT_LINKS) {
    let o = makeLink(a.href, `${a.name}: ${a.handle}`);
    (o.innerHTML = `${svgIcon(ICON_PATHS[a.icon])}<span>${a.icon === "mail" ? a.handle : `${a.name} / ${a.handle}`}</span>`),
      o.setAttribute("data-fade", ""),
      r.appendChild(o);
  }
  for (let a of Object.values(ringPanes)) {
    let o = makeCredit();
    o.setAttribute("data-fade", ""), a.appendChild(o);
  }
  for (let a of document.querySelectorAll(".sh-social"))
    for (let o of CONTACT_LINKS) {
      let l = makeLink(o.href, o.name);
      (l.dataset.fade = "0.2"), (l.innerHTML = svgIcon(ICON_PATHS[o.icon])), a.appendChild(l);
    }
})();
function makeCredit() {
  let i = CONTACT_LINKS.find((n) => n.icon === "instagram"),
    e = document.createElement("p");
  (e.className = "pane-credit"), (e.innerHTML = `${svgIcon(ICON_PATHS.screen)}<span>${textFor("madeBy")}</span>`);
  let t = makeLink(i.href, `${textFor("madeBy")} VLADYONE, Instagram`);
  return (t.textContent = "VLADYONE"), e.appendChild(t), e;
}
function makeLink(i, e) {
  let t = document.createElement("a");
  return (
    (t.href = i),
    i.startsWith("mailto:") || ((t.target = "_blank"), (t.rel = "noopener")),
    t.setAttribute("aria-label", e),
    t
  );
}
function svgIcon(i, e = "") {
  return `<svg${e && ` class="${e}"`} viewBox="0 0 24 24" aria-hidden="true">${i.map((t) => `<path d="${t}" />`).join("")}</svg>`;
}
var relabelProjectButtons = () =>
  queryOne("#sr-projects")
    .querySelectorAll("button")
    .forEach((i, e) => {
      let t = localizedProject(PROJECTS[e]);
      i.textContent = `${t.title}, ${t.place}`;
    });
(function () {
  let e = queryOne("#sr-projects");
  PROJECTS.forEach((t, n) => {
    let s = document.createElement("button");
    (s.type = "button"),
      (s.textContent = `${localizedProject(t).title}, ${localizedProject(t).place}`),
      s.addEventListener("focus", () => state === "featured" && !isDriving() && ribbon.centreOn(n)),
      s.addEventListener("click", () => openProject(n)),
      e.appendChild(s);
  });
})();
var stageEl = queryOne("#stage"),
  cursor = {
    el: queryOne("#cursor"),
    x: -100,
    y: -100,
    tx: -100,
    ty: -100,
    wx: NaN,
    wy: NaN,
    seen: !1,
    out: !1,
  },
  magnetEnabled = !COARSE && !REDUCED,
  magnetTargets = [navButtons.logo, navButtons.profile, navButtons.news, navButtons.featured.parentElement].map(
    (i) => ({
      el: i,
      x: gsap.quickTo(i, "x", {
        duration: 0.55,
        ease: "power3",
      }),
      y: gsap.quickTo(i, "y", {
        duration: 0.55,
        ease: "power3",
      }),
      gx: 0,
      gy: 0,
    }),
  ),
  magnetLast = {
    x: NaN,
    y: NaN,
    seen: !1,
    state: "",
    w: 0,
    h: 0,
  };
function stepMagnet() {
  if (!magnetEnabled) return;
  let i = magnetLast;
  if (
    !(i.x === cursor.tx && i.y === cursor.ty && i.seen === cursor.seen && i.state === state && i.w === W && i.h === H4)
  ) {
    (i.x = cursor.tx), (i.y = cursor.ty), (i.seen = cursor.seen), (i.state = state), (i.w = W), (i.h = H4);
    for (let e of magnetTargets) {
      let t = 0,
        n = 0;
      if (cursor.seen && state !== "sheet") {
        let s = e.el.getBoundingClientRect(),
          r = cursor.tx - (s.left + s.width / 2 - Number(gsap.getProperty(e.el, "x"))),
          a = cursor.ty - (s.top + s.height / 2 - Number(gsap.getProperty(e.el, "y"))),
          o = Math.max(s.width, s.height) / 2 + 64,
          l = smooth(clamp01((o - Math.hypot(r, a)) / (o * 0.5)));
        (t = clamp(r * 0.24 * l, -8, 8)), (n = clamp(a * 0.34 * l, -6, 6));
      }
      Math.abs(t - e.gx) > 0.05 && e.x((e.gx = t)), Math.abs(n - e.gy) > 0.05 && e.y((e.gy = n));
    }
  }
}
window.addEventListener(
  "pointermove",
  (i) => {
    (cursor.tx = i.clientX),
      (cursor.ty = i.clientY),
      (cursor.out = !1),
      cursor.seen || ((cursor.seen = !0), (cursor.x = cursor.tx), (cursor.y = cursor.ty)),
      ribbon.move(i);
  },
  {
    passive: !0,
  },
);
window.addEventListener("pointerdown", (i) => i.button === 0 && press.tap(i.clientX, i.clientY), {
  passive: !0,
});
var TAG_SPRING = {
    stiff: 240,
    damp: 15,
    stretch: 1 / 2200,
    most: 0.3,
    wob: 1050,
    wobDamp: 6.5,
    kick: 0.022,
  },
  tag = {
    el: queryOne("#film-tag"),
    box: EMPTY_RECT,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    w: 0,
    wv: 0,
    e: 0,
    a: 0,
    hw: 0,
    hh: 0,
    shown: !1,
    last: "",
    bare: !1,
  };
function isOverFilmTag(i, e) {
  let t = activeFilm();
  if (!hasCloseTag || !t || t.going || t.e < 0.96 || state !== "sheet" || playMorph.on || filmBar.run) return !1;
  let n = tag.box;
  if (i < n.x || e < n.y || i > n.x + n.w || e > n.y + n.h) return !1;
  let s = (o, l) => o.w > 0 && i > o.x - l && e > o.y - l && i < o.x + o.w + l && e < o.y + o.h + l,
    r = t.keepAt,
    a = t.sh?.rect;
  return (
    !s(filmUi.bar, 10) &&
    !(
      a &&
      s(
        {
          x: a.x + r.x,
          y: a.y + r.y,
          w: r.w,
          h: r.h,
        },
        10,
      )
    )
  );
}
function tagStep(i) {
  if (!hasCloseTag) return;
  let e = cursor.seen && !cursor.out && isOverFilmTag(cursor.tx, cursor.ty),
    t = tag.el;
  if (
    (e &&
      !tag.shown &&
      ((tag.shown = !0),
      (t.style.visibility = "visible"),
      (tag.hw = t.offsetWidth / 2),
      (tag.hh = t.offsetHeight / 2),
      tag.a <= 0 && ((tag.x = cursor.tx), (tag.y = cursor.ty), (tag.vx = tag.vy = tag.w = tag.wv = 0))),
    e !== tag.bare && ((tag.bare = e), document.documentElement.classList.toggle("on-film", e)),
    (tag.a = REDUCED || Math.abs(+e - tag.a) < 0.004 ? +e : tag.a + (+e - tag.a) * damp(e ? 12 : 16, i)),
    !tag.shown)
  )
    return;
  let n = cursor.tx,
    s = cursor.ty;
  if (REDUCED) (tag.x = n), (tag.y = s);
  else {
    for (let c = Math.min(i, 0.1); c > 1e-6; ) {
      let h = Math.min(c, 0.008333333333333333);
      (c -= h),
        (tag.vx += ((n - tag.x) * TAG_SPRING.stiff - tag.vx * TAG_SPRING.damp) * h),
        (tag.vy += ((s - tag.y) * TAG_SPRING.stiff - tag.vy * TAG_SPRING.damp) * h),
        (tag.x += tag.vx * h),
        (tag.y += tag.vy * h);
      let u = Math.min(TAG_SPRING.most, Math.hypot(tag.vx, tag.vy) * TAG_SPRING.stretch);
      (tag.wv +=
        (-tag.w * TAG_SPRING.wob - tag.wv * TAG_SPRING.wobDamp) * h - (u - tag.e) * TAG_SPRING.kick * TAG_SPRING.wob),
        (tag.w += tag.wv * h),
        (tag.e = u);
    }
    tag.w = clamp(tag.w, -0.14, 0.14);
  }
  let r = Math.atan2(tag.vy, tag.vx),
    a = 0.25 + 0.75 * smooth(tag.a),
    o = `translate3d(${(tag.x - tag.hw).toFixed(1)}px, ${(tag.y - tag.hh).toFixed(1)}px, 0) rotate(${r.toFixed(3)}rad) scale(${(1 + tag.e).toFixed(3)}, ${(1 - 0.45 * tag.e).toFixed(3)}) rotate(${(-r).toFixed(3)}rad) scale(${(a * (1 + tag.w)).toFixed(3)}, ${(a * (1 - tag.w)).toFixed(3)})`;
  o !== tag.last && ((tag.last = o), (t.style.transform = o));
  let l = tag.a.toFixed(3);
  t.style.opacity !== l && (t.style.opacity = l),
    tag.a <= 0 && !e && ((tag.shown = !1), (t.style.visibility = "hidden"));
}
var FilmTexture = class extends THREE.VideoTexture {
    constructor() {
      super(...arguments);
      this.fresh = !1;
    }
    set needsUpdate(t) {
      t && (this.fresh = !0);
    }
    send() {
      (this.fresh = !1), (super.needsUpdate = !0);
    }
  },
  FILM_UPLOADS_PER_FRAME = COARSE ? 2 : 3,
  FILM_UPLOAD_ORDER = [0, 1, -1, 2, -2],
  cardFilms = PROJECTS.map(() => null),
  FILM_KEEP_RANGE = 2,
  filmUploadTick = 0,
  renderCount = 0,
  autoplayBlocked = !1,
  openFilmShownIndex = -1,
  anyCardFilmPlaying = () => cardFilms.some((i) => !!i?.tex && !i.video.paused),
  playCardFilm = (i) =>
    void i.play().catch((e) => {
      e?.name === "NotAllowedError" && (autoplayBlocked = !0);
    });
window.addEventListener("pointerdown", () => (autoplayBlocked = !1), !0);
// (round 118) a film the browser would not start (power saving, some Android browsers) is started inside the
// tap itself (touchend, pointerup, click, a key): from the frame after it the browser refuses it again
for (const type of ["touchend", "pointerup", "click", "keydown"])
  window.addEventListener(
    type,
    () => {
      autoplayBlocked = !1;
      for (const f of cardFilms) f && f.want && !f.video.error && f.video.paused && playCardFilm(f.video);
    },
    !0,
  );
document.addEventListener("visibilitychange", () => !document.hidden && (autoplayBlocked = !1));
addEventListener("pagehide", () => {
  for (let i of cardFilms) i && (i.video.pause(), i.video.removeAttribute("src"), i.video.load());
});
function makeCardFilm(i) {
  let e = document.createElement("video"),
    t = {
      video: e,
      tex: null,
      shown: !1,
      sentAt: 0,
    };
  (e.muted = !0), (e.loop = !0), (e.playsInline = !0), (e.preload = "auto");
  for (let s of ["muted", "playsinline", "webkit-playsinline"]) e.setAttribute(s, "");
  e.addEventListener(
    "loadedmetadata",
    () => (e.currentTime = Math.min(PROJECTS[i].loopAt, Math.max(0, e.duration - 0.5))),
    {
      once: !0,
    },
  );
  let n = () => {
    if (t.tex || !e.videoWidth) return;
    let s = new FilmTexture(e);
    (s.colorSpace = THREE.NoColorSpace), (s.fresh = !0), (t.tex = s);
  };
  return (
    e.addEventListener("playing", () => {
      (autoplayBlocked = !1), "requestVideoFrameCallback" in e ? e.requestVideoFrameCallback(n) : n();
    }),
    (e.src = PROJECTS[i].loop),
    (cardFilms[i] = t)
  );
}
function updateCardFilms() {
  if (!ribbon.ready) return;
  let i = PROJECTS.length,
    e = pageOpen && sheet.project ? PROJECTS.indexOf(sheet.project) : -1,
    t = e >= 0 ? e : listOpen && list.hovered >= 0 ? list.hovered : ribbon.active,
    // (round 118) spared: the active film and its neighbours, then the active film only; never none
    n = spared ? FILM_KEEP_RANGE - spared : FILM_KEEP_RANGE;
  for (let o = 0; o < i; o++) {
    let l = Math.abs(o - t),
      c = Math.min(l, i - l) <= n,
      h = cardFilms[o] ?? (c ? makeCardFilm(o) : null);
    !h ||
      ((h.want = c), h.video.error) ||
      c !== h.video.paused ||
      (c ? autoplayBlocked || playCardFilm(h.video) : h.video.pause());
  }
  let s = cadence.half ? 2 * FILM_UPLOADS_PER_FRAME : FILM_UPLOADS_PER_FRAME;
  for (filmUploadTick++; s-- > 0; ) {
    let o = -1;
    for (let c of FILM_UPLOAD_ORDER) {
      let h = (((t + c) % i) + i) % i,
        u = cardFilms[h];
      if (u?.tex?.fresh && ((o < 0 || u.sentAt < cardFilms[o].sentAt) && (o = h), c === 0)) break;
    }
    if (o < 0) break;
    let l = cardFilms[o];
    l.tex.send(), (l.sentAt = filmUploadTick), l.shown || ((l.shown = !0), ribbon.picture(o, l.tex));
  }
  if (listOpen && list.hovered >= 0) {
    let o = cardFilms[list.hovered];
    o?.tex && o.shown && list.film(list.hovered, o.tex);
  }
  let r = e >= 0 ? cardFilms[e] : null,
    a = r?.tex && r.shown ? e : -1;
  a !== openFilmShownIndex &&
    ((openFilmShownIndex = a),
    (sheet.film0 = sheet2.film0 =
      r?.tex && r.shown
        ? {
            slug: PROJECTS[e].slug,
            tex: r.tex,
          }
        : null));
}
var TILT = {
    lean: 0.7,
    span: 20,
    rest: 4,
    roll: 1,
    across: 30,
    follow: 6,
    shake: 2.2,
    kick: 0.9,
    ring: 4.5,
  },
  tilt = {
    on: !1,
    a: NaN,
    rest: 0,
    lean: 0,
    x: 0,
    xRest: NaN,
    roll: 0,
    kick: 0,
  };
if (COARSE && !REDUCED && typeof DeviceOrientationEvent < "u") {
  let i = () => {
      tilt.on ||
        ((tilt.on = !0),
        addEventListener("deviceorientation", (t) => {
          let n = ribbon.vert ? t.beta : t.gamma,
            s = ribbon.vert ? t.gamma : t.beta;
          n === null || s === null || (Number.isNaN(tilt.a) && (tilt.rest = n), (tilt.a = n), (tilt.x = s));
        }),
        addEventListener("devicemotion", (t) => {
          let n = t.acceleration;
          if (!n || n.x === null) return;
          let s = Math.hypot(n.x, n.y ?? 0, n.z ?? 0);
          s > TILT.shake &&
            (tilt.kick =
              Math.max(Math.abs(tilt.kick), Math.min(1.5, (s - TILT.shake) / 8)) *
              ((ribbon.vert ? (n.y ?? 0) : n.x) < 0 ? -1 : 1));
        }));
    },
    e = DeviceOrientationEvent.requestPermission;
  if (typeof e == "function") {
    let t = !1,
      n = () => {
        removeEventListener("touchend", s, !0), removeEventListener("click", s, !0);
      },
      s = () => {
        if (t || tilt.on) return;
        (t = !0),
          e.call(DeviceOrientationEvent).then(
            (a) => {
              (t = !1), a === "granted" && i(), n();
            },
            () => (t = !1),
          );
        let r = DeviceMotionEvent.requestPermission;
        typeof r == "function" && r.call(DeviceMotionEvent).catch(() => {});
      };
    addEventListener("touchend", s, !0), addEventListener("click", s, !0);
  } else i();
}
function stepTilt(i) {
  if (!tilt.on || Number.isNaN(tilt.a)) return;
  tilt.rest += (tilt.a - tilt.rest) * (1 - Math.exp(-i / TILT.rest));
  let e = Math.max(-1, Math.min(1, (tilt.a - tilt.rest) / TILT.span));
  (tilt.lean += (e - tilt.lean) * damp(TILT.follow, i)),
    Number.isNaN(tilt.xRest) && (tilt.xRest = ribbon.vert ? 0 : tilt.x),
    ribbon.vert || (tilt.xRest += (tilt.x - tilt.xRest) * (1 - Math.exp(-i / TILT.rest)));
  let t = Math.max(-1, Math.min(1, (tilt.x - (ribbon.vert ? 0 : tilt.xRest)) / TILT.across));
  (tilt.roll += (t - tilt.roll) * damp(TILT.follow, i)),
    (tilt.kick *= Math.exp(-i * TILT.ring)),
    ribbon.held(tilt.lean * TILT.lean, tilt.kick * TILT.kick, tilt.roll * TILT.roll);
}
window.addEventListener("click", (i) => {
  i.button === 0 && isOverFilmTag(i.clientX, i.clientY) && afterDrive(closeFilm)();
});
var isPaneOpen = () => state === "newsletter" || state === "profile" || state === "full",
  isLeavingPane = () => driveTag === "unring" || driveTag === "fromFull";
function leavePane() {
  isDriving() ||
    (state === "full"
      ? closeFullList(-1, W / 2, H4 / 2)
      : (state === "newsletter" || state === "profile") && closeRing());
}
var paneDrag = null;
function startPaneDrag(i) {
  i.button === 0 &&
    isPaneOpen() &&
    !isDriving() &&
    (paneDrag = {
      id: i.pointerId,
      x: i.clientX,
      y: i.clientY,
    });
}
list.el.addEventListener("pointerdown", startPaneDrag);
window.addEventListener(
  "pointermove",
  (i) => {
    let e = paneDrag;
    !e ||
      e.id !== i.pointerId ||
      Math.hypot(i.clientX - e.x, i.clientY - e.y) < 10 ||
      ((paneDrag = null),
      leavePane(),
      state === "featured" && (ribbon.down(i), stageEl.setPointerCapture?.(i.pointerId)));
  },
  {
    passive: !0,
  },
);
window.addEventListener("pointerup", () => (paneDrag = null));
stageEl.addEventListener("pointerdown", (i) => {
  startPaneDrag(i),
    !(isDriving() || i.button !== 0) &&
      state === "featured" &&
      (ribbon.down(i), stageEl.setPointerCapture?.(i.pointerId));
});
var SWIPE = {
    reach: 125,
    at: 200,
    tension: 1.2,
    follow: 30,
    followZ: 0.8,
    back: 16,
    backZ: 0.36,
  },
  swipe = {
    px: 0,
    to: 0,
    v: 0,
    on: !1,
    back: !1,
    bow: 0,
  },
  BOW_SPRING = {
    w: 16,
    z: 0.25,
    land: 0.42,
  },
  EDGE_STRETCH_SPRING = {
    w: 10.5,
    z: 0.15,
    px: 0.35,
  },
  NEIGHBOUR_FLIGHT = {
    w: 12.5,
    z: 0.64,
    dur: 0.85,
    bow: 0.2,
  },
  bow = {
    x: 0,
    v: 0,
  };
function stepBow(i, e, t = BOW_SPRING.z, n = BOW_SPRING.w) {
  if (REDUCED) return (bow.x = bow.v = 0);
  let s = Math.max(1, Math.ceil(e * 120));
  for (let r = 0; r < s; r++)
    (bow.v += (n * n * (i - bow.x) - 2 * t * n * bow.v) * (e / s)), (bow.x += bow.v * (e / s));
  return bow.x;
}
function swipeSheet(i) {
  if (!(state !== "sheet" || isDriving() || isTurning())) {
    if ((takeOverEdgeStretch() && (swipe.bow = bow.x), (swipe.on = !0), (swipe.back = !1), Math.abs(i) >= SWIPE.at))
      return commitSwipe(i < 0 ? 1 : -1);
    swipe.to = Math.sign(i) * SWIPE.reach * (1 - Math.exp(-Math.abs(i) / SWIPE.reach));
  }
}
var edgeStretch = {
  on: !1,
  dir: 1,
};
function stepEdgeStretch(i) {
  if (!edgeStretch.on) return;
  let e = ribbon.row,
    t = neighbourPageRect(0);
  e.stretch = -edgeStretch.dir * (i > 0 ? stepBow(0, i, EDGE_STRETCH_SPRING.z, EDGE_STRETCH_SPRING.w) : bow.x);
  let n = t.w * 0.085 * 0.65;
  if (Math.abs(e.stretch) * n < EDGE_STRETCH_SPRING.px && Math.abs(bow.v) * n < 20 * EDGE_STRETCH_SPRING.px)
    return endEdgeStretch();
  if (state !== "sheet") {
    sheet.clip && ((sheet.clip = null), clipInkTo(sheetEl, null));
    return;
  }
  let s = bowedClipRect(t, e.stretch);
  (sheet.clip = s), clipInkTo(sheetEl, s, 22);
}
function endEdgeStretch() {
  edgeStretch.on &&
    ((edgeStretch.on = !1),
    (bow.x = bow.v = 0),
    (ribbon.row.stretch = 0),
    (sheet.clip = null),
    clipInkTo(sheetEl, null));
}
function takeOverEdgeStretch() {
  return edgeStretch.on ? ((edgeStretch.on = !1), (bow.x *= -edgeStretch.dir), (bow.v *= -edgeStretch.dir), !0) : !1;
}
function stepSwipe(i) {
  if (!swipe.on && !swipe.back) return;
  if (state !== "sheet" || isDriving()) return void (swipe.on = swipe.back = !1);
  let e = swipe.back ? SWIPE.back : SWIPE.follow,
    t = swipe.back ? SWIPE.backZ : SWIPE.followZ,
    n = Math.ceil(i * 120);
  for (let s = 0; s < n; s++)
    (swipe.v += (e * e * (swipe.to - swipe.px) - 2 * t * e * swipe.v) * (i / n)), (swipe.px += swipe.v * (i / n));
  if (
    swipe.back &&
    Math.abs(swipe.px) < 0.25 &&
    Math.abs(swipe.v) < 8 &&
    Math.abs(bow.x) < 0.01 &&
    Math.abs(bow.v) < 0.2
  ) {
    (swipe.back = !1),
      (swipe.px = swipe.v = swipe.bow = bow.x = bow.v = 0),
      (sheet.clip = null),
      clipInkTo(sheetEl, null),
      (ribbon.row.pos = ribbon.fly.card),
      (ribbon.row.stretch = 0);
    return;
  }
  followSwipe(i);
}
var bowedClipRect = (i, e) => ({
  x: i.x + 1,
  y: i.y,
  w: Math.max(0, i.w - 2),
  h: i.h,
  bow: e * i.w * 0.085 * 0.65,
});
function followSwipe(i) {
  let e = -swipe.px / (pageBox(W, H4).w + ribbonGap.gap);
  ribbon.row.pos = ribbon.fly.card + e;
  let t = Math.min(1, Math.abs(swipe.px) / SWIPE.reach);
  (swipe.bow = stepBow(Math.sign(swipe.px) * SWIPE.tension * (1 - (1 - t) ** 2), i)), (ribbon.row.stretch = swipe.bow);
  let n = bowedClipRect(neighbourPageRect(-e), swipe.bow);
  (sheet.clip = n), clipInkTo(sheetEl, n, 22);
}
function commitSwipe(i) {
  let e = pageBox(W, H4).w + ribbonGap.gap,
    t = Math.abs(swipe.px) / e;
  turnPage(i, t, Math.max(0, -i * swipe.v) / e);
}
function releaseSwipe() {
  swipe.on && ((swipe.on = !1), (swipe.back = !0), (swipe.to = 0));
}
var mouseSwipe = null,
  swipeEndedRecently = !1;
window.addEventListener("pointerdown", (i) => {
  (swipeEndedRecently = !1),
    !(state !== "sheet" || isDriving() || i.button !== 0 || i.pointerType !== "mouse") &&
      (i.target.closest?.("button, a, input, .fv-bar") ||
        ((mouseSwipe = {
          x: i.clientX,
          y: i.clientY,
          axis: "",
        }),
        sheet.touchStart(i.clientY, i.timeStamp)));
});
window.addEventListener("pointermove", (i) => {
  let e = mouseSwipe;
  if (!e) return;
  let t = i.clientX - e.x,
    n = i.clientY - e.y;
  !e.axis &&
    Math.hypot(t, n) > 6 &&
    ((e.axis = Math.abs(t) > Math.abs(n) ? "x" : "y"), document.documentElement.classList.add("grabbing")),
    e.axis === "y" ? activeFilm() || sheet.touchMove(i.clientY, i.timeStamp) : e.axis === "x" && swipeSheet(t);
});
window.addEventListener(
  "click",
  (i) => {
    !swipeEndedRecently || i.detail === 0 || ((swipeEndedRecently = !1), i.stopPropagation(), i.preventDefault());
  },
  !0,
);
var sideOfSheet = (i) => {
  let e = sheet.rect;
  return i < e.x ? -1 : i > e.x + e.w ? 1 : 0;
};
window.addEventListener("pointerup", (i) => {
  let e = mouseSwipe;
  if (
    ((mouseSwipe = null),
    !e ||
      (sheet.touchEnd(i.timeStamp),
      document.documentElement.classList.remove("grabbing"),
      (swipeEndedRecently = !!e.axis),
      state !== "sheet" || isDriving() || e.axis === "y"))
  )
    return;
  let t = i.clientX - e.x,
    n = i.clientY - e.y;
  swipe.on
    ? Math.abs(t) > 70 && Math.abs(t) > 1.5 * Math.abs(n)
      ? commitSwipe(t < 0 ? 1 : -1)
      : releaseSwipe()
    : Math.hypot(t, n) < 8 && sideOfSheet(i.clientX) !== 0 && turnPage(sideOfSheet(i.clientX));
});
var wheelSwipeSum = 0,
  wheelLastAt = 0,
  wheelLockUntil = 0,
  wheelReleaseTimer = 0;
window.addEventListener("pointerup", (i) => {
  if (!ribbon.drag) return;
  let e = ribbon.up(i);
  e >= 0 && state === "featured" && !isDriving() && openProject(e);
});
window.addEventListener("pointercancel", (i) => ribbon.up(i));
document.addEventListener("pointerleave", () => {
  ribbon.leave(), (cursor.out = !0);
});
window.addEventListener(
  "wheel",
  (i) => {
    if ((i.preventDefault(), !!veil.hidden)) {
      if ((isPaneOpen() && leavePane(), state === "featured" && (!isDriving() || isLeavingPane())))
        return ribbon.wheel(i);
      if (!isDriving() && state === "sheet")
        if (Math.abs(i.deltaX) > Math.abs(i.deltaY)) {
          let e = performance.now();
          if ((e - wheelLastAt > 300 && (wheelSwipeSum = 0), (wheelLastAt = e), e < wheelLockUntil)) return;
          (wheelSwipeSum += i.deltaX * (i.deltaMode === 1 ? 16 : 1)),
            swipeSheet(-wheelSwipeSum),
            swipe.on || ((wheelSwipeSum = 0), (wheelLockUntil = e + 450)),
            clearTimeout(wheelReleaseTimer),
            (wheelReleaseTimer = window.setTimeout(releaseSwipe, 160));
        } else activeFilm() || sheet.wheel(i);
    }
  },
  {
    passive: !1,
  },
);
var touchSwipe = null;
window.addEventListener(
  "touchstart",
  (i) => {
    if (((touchSwipe = null), state !== "sheet" || isDriving() || i.target.closest?.(".fv-bar"))) return;
    let e = i.touches[0];
    (touchSwipe = {
      x: e.clientX,
      y: e.clientY,
      axis: "",
    }),
      sheet.touchStart(e.clientY, i.timeStamp, !0);
  },
  {
    passive: !0,
  },
);
window.addEventListener(
  "touchmove",
  (i) => {
    if (!touchSwipe) return;
    let e = i.touches[0],
      t = e.clientX - touchSwipe.x,
      n = e.clientY - touchSwipe.y;
    !touchSwipe.axis && Math.hypot(t, n) > 14 && (touchSwipe.axis = Math.abs(t) > 1.6 * Math.abs(n) ? "x" : "y"),
      touchSwipe.axis === "y"
        ? activeFilm() || sheet.touchMove(e.clientY, i.timeStamp)
        : touchSwipe.axis === "x" && swipeSheet(t);
  },
  {
    passive: !0,
  },
);
window.addEventListener("touchend", (i) => {
  if (!touchSwipe) return;
  let e = i.changedTouches[0],
    t = e.clientX - touchSwipe.x,
    n = e.clientY - touchSwipe.y;
  swipe.on
    ? Math.abs(t) > 50 && Math.abs(t) > 1.5 * Math.abs(n)
      ? commitSwipe(t < 0 ? 1 : -1)
      : releaseSwipe()
    : !touchSwipe.axis && sideOfSheet(e.clientX) !== 0 && turnPage(sideOfSheet(e.clientX)),
    sheet.touchEnd(i.timeStamp),
    (touchSwipe = null);
});
window.addEventListener("touchcancel", (i) => {
  touchSwipe && (swipe.on && releaseSwipe(), sheet.touchEnd(i.timeStamp), (touchSwipe = null));
});
window.addEventListener("keydown", (i) => {
  let e = i.target?.matches?.("input, textarea");
  if (i.key === "Escape") return afterDrive(closeAnything)();
  if (!e && state === "sheet" && !isDriving()) {
    i.key === "ArrowRight" && turnPage(1), i.key === "ArrowLeft" && turnPage(-1);
    return;
  }
  let t = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ...(ribbon.vert && {
      ArrowDown: 1,
      ArrowUp: -1,
    }),
  }[i.key];
  !e && isPaneOpen() && t && leavePane(),
    !(e || state !== "featured" || (isDriving() && !isLeavingPane())) &&
      (t && stepRibbonBy(t),
      i.key === "Enter" && document.activeElement === document.body && openProject(ribbon.active));
});
var lastWidth = 0,
  lastHeight = 0;
function resizeRenderTargets() {
  sceneTarget.setSize(Math.round(W * dprMax), Math.round(H4 * dprMax)),
    compositeTarget.setSize(Math.round(W * dprMax), Math.round(H4 * dprMax)),
    compositeTargetPlain !== compositeTarget &&
      compositeTargetPlain.setSize(Math.round(W * dprInitial), Math.round(H4 * dprInitial));
}
function applySize(i = !1) {
  if (
    (!i && lastWidth === window.innerWidth && lastHeight === window.innerHeight) ||
    !window.innerWidth ||
    !window.innerHeight
  )
    return;
  (W = window.innerWidth),
    (H4 = window.innerHeight),
    lastWidth && W !== lastWidth && !isDriving() && revertSplitsIn(sheetEl),
    lastWidth && (W !== lastWidth || H4 !== lastHeight) && revertSplitsIn(ringEl),
    (lastWidth = W),
    (lastHeight = H4),
    renderer.setPixelRatio(dprInitial),
    renderer.setSize(W, H4),
    resizeRenderTargets(),
    press.resize(W, H4),
    themeWipe.resize(W, H4, dprInitial),
    veilOrb?.resize(W, H4);
  for (let t of allInks) t.resize(W, H4, dprInitial);
  printSheetInk?.resize(W, H4, dprInitial), printSheet?.resize(W, H4);
  for (let t of [uiReveal, ...sheetSlots.map((n) => n.un)]) t.resize(W, H4);
  ribbon.resize(W, H4);
  let e = document.documentElement.classList.contains("upright");
  document.documentElement.classList.toggle("upright", ribbon.vert),
    unveiled && e !== ribbon.vert && !REDUCED && playTextReveal(navButtons.root, 60, 0),
    list.resize(W, H4, dprInitial),
    sheet.resize(W, H4),
    sheet2.resize(W, H4),
    layoutRibbon(),
    (compositor.u.uQuality.value = COARSE || Math.min(W, H4) < 600 ? 0 : 1),
    ringEl.style.setProperty("--ring", `${Math.round(2 * ringGeometry2().rin)}px`),
    (state === "newsletter" || state === "profile") && fitPane(state);
}
var resizeRafId = 0,
  lastResizeAt = 0,
  resizeTimer = 0,
  settleResize = () => {
    (lastResizeAt = performance.now()), applySize(), unveiled && frame(0, !0);
  };
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer),
    (resizeTimer = window.setTimeout(settleResize, 140)),
    !(resizeRafId || performance.now() - lastResizeAt < 90) &&
      (resizeRafId = requestAnimationFrame(() => {
        (resizeRafId = 0), settleResize();
      }));
});
applySize(!0);
var cadence = {
    t: 0,
    n: 0,
    sum: 0,
    ups: 0,
    wait: COARSE ? 2.5 : 3.5,
    step: 0,
    down: !1,
    beat: 1 / 60,
    last: -1,
    was: !1,
    bad: 0,
    held: !1,
    on: 0,
    half: !1,
    skip: 0,
    halfAt: 0,
    halfFor: 6,
  },
  MAX_RATIO_UPS = COARSE ? 0 : 2,
  trial = {
    done: !COARSE || QA,
    n: 0,
    sum: 0,
    worst: 0,
    last: -1,
    appear: -1,
    again: !1,
    films: 0,
  },
  TRIAL_FILM_WAIT = 3,
  trialFilmWaiting = () => cardFilms.some((i) => !!i && !i.video.paused && !i.shown);
function trialStep(i) {
  let e = trial,
    t = e.last < 0 ? 0 : now - e.last;
  if (
    ((e.last = now),
    (ribbon.forceSpeed = 0.7 * Math.sin(now * 2.1)),
    e.appear < 0 && (e.appear = ribbon.appear),
    (ribbon.appear = 1),
    press.feign(W * (0.5 + 0.12 * Math.sin(now * 1.3)), H4 * (0.5 + 0.3 * Math.sin(now * 6.5))),
    ++e.n <= 8)
  )
    return;
  let n = t / (cadence.beat * i);
  // (round 118, from the watches site's V49.74) a trial that plainly fails (13 of its first 14 judged frames over
  // 1.1 of the beat) is decided at once, by the same rule as at the end of its 20: a near miss is still tried again
  if (
    ((e.sum += n),
    (e.worst = Math.max(e.worst, n)),
    n > 1.1 && (e.late = (e.late || 0) + 1),
    !(e.n < 28) || (e.n >= 22 && e.late >= 13))
  ) {
    if ((e.sum / (e.n - 8) < 1.025 && e.worst < 1.4) || dprMax <= dprMin) {
      (e.done = !0), (ribbon.forceSpeed = null), (ribbon.appear = e.appear), press.lift(), rememberDprMax();
      return;
    }
    if (!e.again && e.sum / (e.n - 8) < 1.25)
      return (
        (e.again = !0),
        void Object.assign(e, {
          n: 0,
          sum: 0,
          worst: 0,
          last: -1,
          late: 0,
        })
      );
    (e.again = !1),
      (dprMax = Math.max(dprMin, dprMax - 0.25)),
      resizeRenderTargets(),
      Object.assign(e, {
        n: 0,
        sum: 0,
        worst: 0,
        last: -1,
        late: 0,
      });
  }
}
function endTrial() {
  (trial.done = !0),
    trial.appear >= 0 && ((ribbon.forceSpeed = null), (ribbon.appear = trial.appear), press.lift()),
    (dprMax = restDpr()),
    resizeRenderTargets();
}
var restDpr = () => dprRemembered || Math.min(dprMax, 1.5),
  frameGaps = [],
  lastFrameDrew = !0,
  displayLooksCapped = () =>
    frameGaps.length < 20 ? !1 : [...frameGaps].sort((e, t) => e - t)[Math.floor(frameGaps.length * 0.2)] > 1.6 / 60;
function cadenceStep(i, e) {
  if (QA || !unveiled || !veil.hidden || cadence.held || (__BETA__ && bench.on)) return;
  if (cadence.wait > 0) return void (cadence.wait -= Math.min(i, 0.1));
  if (cadence.skip > 0) return void cadence.skip--;
  let t = i / (cadence.beat * e);
  if (t > 4) return;
  (cadence.t += i), cadence.n++, (cadence.sum += t);
  let n = cadence.sum / cadence.n,
    s = cadence.t > (COARSE ? 0.6 : 0.8) && n > (COARSE ? 1.1 : 1.18) && dprMax > dprMin;
  if (cadence.t > 0.8 && n > 1.18 && !COARSE && !cadence.half && cadence.beat < 1 / 100) {
    (cadence.half = !0),
      Object.assign(cadence, {
        t: 0,
        n: 0,
        sum: 0,
      });
    return;
  }
  let r = COARSE && cadence.t > 0.6 && n > 1.1 && dprMax <= dprMin && !themeWipe.lite;
  if (r && ++cadence.bad >= 2)
    return (
      (themeWipe.lite = !0),
      markStop("lite"),
      void Object.assign(cadence, {
        t: 0,
        n: 0,
        sum: 0,
        bad: 0,
      })
    );
  if (r)
    return void Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
    });
  let a =
    COARSE &&
    !cadence.half &&
    cadence.beat > 1 / 100 &&
    cadence.t > 0.6 &&
    n > 1.1 &&
    dprMax <= dprMin &&
    themeWipe.lite;
  if (a && ++cadence.bad >= 2)
    return (
      Object.assign(cadence, {
        half: !0,
        halfAt: now,
      }),
      report?.note("rate", 0, "half"),
      void Object.assign(cadence, {
        t: 0,
        n: 0,
        sum: 0,
        bad: 0,
      })
    );
  if (a)
    return void Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
    });
  s && (!COARSE || ++cadence.bad >= 2)
    ? markDprDown()
    : s
      ? Object.assign(cadence, {
          t: 0,
          n: 0,
          sum: 0,
        })
      : cadence.t > (COARSE ? 0.6 : 0.8) && COARSE && cadence.bad
        ? ((cadence.bad = 0),
          Object.assign(cadence, {
            t: 0,
            n: 0,
            sum: 0,
          }))
        : cadence.t > 4 &&
          (n < 1.03 && dprMax < dprDevice && cadence.ups < MAX_RATIO_UPS && ((cadence.step = 1), cadence.ups++),
          Object.assign(cadence, {
            t: 0,
            n: 0,
            sum: 0,
          }));
}
function markDprDown() {
  (cadence.down = !0),
    (cadence.ups = MAX_RATIO_UPS),
    Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
      bad: 0,
    });
}
function applyDprDown() {
  !cadence.down ||
    !isQuietForTuning() ||
    ((cadence.down = !1),
    (dprMax = Math.max(dprMin, dprMax - 0.25)),
    report?.note("size", 0, `down to ${dprMax}`),
    rememberDprMax(),
    Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
      bad: 0,
    }),
    markStop("res"),
    resizeRenderTargets());
}
var isQuietForTuning = () =>
  !isDriving() &&
  !edgeStretch.on &&
  !ribbon.drag &&
  ribbon.sc.speed < 0.05 &&
  sheet.sc.touchY === null &&
  (!pageOpen || (Math.abs(sheet.sc.vel) < 2 && Math.abs(sheet.pull) < 0.002)) &&
  (!listOpen || !list.moving());
function restoreFullRate() {
  !COARSE ||
    !cadence.half ||
    now - cadence.halfAt < cadence.halfFor ||
    !isQuietForTuning() ||
    ((cadence.half = !1),
    (cadence.halfFor *= 2),
    report?.note("rate", 0, "full"),
    Object.assign(cadence, {
      t: 0,
      n: 0,
      sum: 0,
      bad: 0,
    }));
}
function applyDprUp() {
  !cadence.step ||
    !isQuietForTuning() ||
    (COARSE && idle.t < 3) ||
    ((dprMax = Math.min(dprDevice, dprMax + 0.25)),
    report?.note("size", 0, `up to ${dprMax}`),
    (cadence.step = 0),
    rememberDprMax(),
    markStop("res"),
    resizeRenderTargets());
}
document.fonts?.ready.then(() => {
  list.paint();
  for (let i of allInks) i.refresh();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) for (let i of allInks) i.refresh();
});
var veil = queryOne("#veil"),
  veilCount = veil.querySelector(".v-count"),
  veilCredit = makeCredit();
veilCredit.classList.add("v-credit");
veil.appendChild(veilCredit);
function veilPointer(i) {
  let e = veilOrb ? veilOrb.lip : 44,
    t = i.clientX - W / 2,
    n = H4 / 2 - i.clientY,
    s = Math.exp(-(((Math.hypot(t, n) / e - 1) / 0.7) ** 2)),
    r = i.pointerType !== "mouse" || i.buttons > 0;
  orbBand.touch(
    Math.atan2(n, t),
    i.type === "pointerup" || i.type === "pointercancel" || i.type === "pointerleave" ? 0 : s * (r ? 1 : 0.4),
  );
}
for (let i of ["pointerdown", "pointermove", "pointerup", "pointercancel", "pointerleave"])
  veil.addEventListener(i, veilPointer, {
    passive: !0,
  });
var loadShown = 0,
  loaderTime = 0,
  loaderRush = !1;
function loaderStep(i) {
  (loaderTime += i),
    !picturesSettled && warmedUp && (picturesSettled = picturesAllReady() || (pictureWaitSeconds += i) > 6);
  let e = warmedUp && veilFrames >= 6 && trial.done,
    t = REDUCED ? 0.3 : 1.3;
  COARSE && e && loaderTime > t && (loaderRush = !0);
  let n = 1 - Math.pow(1 - clamp01((loaderTime - 0.6) / 6), 3),
    s = COARSE ? (loaderRush ? 1 : 0.97 * n) : Math.min(ribbon.loaded / PROJECTS.length, (loaderTime - 0.25) / t);
  (loadShown += (Math.max(s, 0) - loadShown) * damp(loaderRush ? 12 : 5, i)),
    s >= 1 && loadShown > 0.985 && (loadShown = 1);
  let r = `${Math.round(loadShown * 100)}%`;
  veilCount.textContent !== r && (veilCount.textContent = r), e && loadShown >= 1 && tryUnveil();
}
var unveilRetryQueued = !1;
function tryUnveil() {
  if (!unveiled) {
    if (QA) return unveil();
    if (frameGaps.length < 20) {
      unveilRetryQueued ||
        ((unveilRetryQueued = !0),
        requestAnimationFrame(() => {
          (unveilRetryQueued = !1), tryUnveil();
        }));
      return;
    }
    (cadence.held = displayLooksCapped()), unveil();
  }
}
var wakePictureLoader = () => {},
  pictureLoaderStarted = !1;
async function loadPictures() {
  if (pictureLoaderStarted) return;
  pictureLoaderStarted = !0;
  let i = () =>
      new Promise((p) =>
        "requestIdleCallback" in window
          ? window.requestIdleCallback(() => p(), {
              timeout: 600,
            })
          : setTimeout(p, 90),
      ),
    e = -1,
    t = () => {
      if (!unveiled) return !0;
      let p = ribbon.intro.t >= 1 && ribbon.appear >= 1;
      return (
        p && e < 0 && (e = now),
        p &&
          now - e > (COARSE ? 4 : 1) &&
          !ribbon.drag &&
          ribbon.sc.speed < 0.01 &&
          performance.now() - ribbon.last > 700 &&
          Math.abs(sheet.pull) < 0.01
      );
    },
    n = (p) => pageOpen && !!sheet.project?.takes.some((v) => v.src === p),
    s = PROJECTS.length,
    r = (p, v) => Math.min((((p - v) % s) + s) % s, (((v - p) % s) + s) % s),
    a = Math.max(
      0,
      PROJECTS.findIndex((p) => p.slug === initialHash),
    ),
    o = () => (pageOpen && sheet.project ? PROJECTS.indexOf(sheet.project) : unveiled ? ribbon.active : a),
    l = new Map(PROJECTS.flatMap((p, v) => p.takes.map((_) => [_.src, v]))),
    c = (p) => !unveiled || r(l.get(p) ?? 0, o()) <= 1,
    h = PROJECTS.map((p) => maskPathFor(p.takes[0].src)).filter((p) => !!p);
  if (!unveiled) {
    let p = PROJECTS.flatMap((v) => v.takes.map((_) => _.src));
    for (let v of h) loadPicture(v);
    picturesAllReady = () => [...p, ...h].every((v) => pictureNow(v)) && uploadsIdle();
  }
  let u = [];
  wakePictureLoader = () => {
    for (let p of u.splice(0)) p();
  };
  let f = Promise.resolve(),
    d = (p) => async () => {
      if (!n(p)) {
        for (; !c(p) && !n(p) && !pictureNow(p); ) await new Promise((v) => u.push(v));
        await (f = f.then(async () => {
          for (await new Promise((v) => setTimeout(v, unveiled ? 350 : 0)); !n(p) && !pictureNow(p); ) {
            if ((await i(), !isDriving() && t())) return;
            await whenDriveDone();
          }
        }));
      }
    },
    m = PROJECTS.map((p) => p.takes.map((v) => v.src)),
    g = new Set();
  for (;;) {
    let p = o(),
      v = -1;
    for (let y = 0; y < s; y++) m[y].length && (v < 0 || r(y, p) < r(v, p)) && (v = y);
    if (v < 0) return;
    if (COARSE && unveiled && r(v, p) > 2) {
      await new Promise((y) => u.push(y));
      continue;
    }
    // (round 118) on a phone a picture starts only when the page is quiet, except the open project's own
    if (COARSE && !t() && !n(m[v][0])) {
      await i();
      continue;
    }
    let _ = m[v].shift();
    loadPicture(_, d(_));
    let T = pictureTurn(_).then(() => void g.delete(T));
    g.add(T), g.size >= (COARSE ? 2 : 3) && (await Promise.race(g));
  }
}
var unveiled = !1;
function hideVeil() {
  (veil.hidden = !0), document.documentElement.classList.remove("veiled"), report?.start();
}
function openVeilRing() {
  let i = (getComputedStyle(veil).backgroundColor.match(/[\d.]+/g) ?? ["0", "0", "0"])
    .slice(0, 3)
    .map((e) => parseFloat(e) / 255);
  themeWipe.openVeil(W / H4, i, veilOrb ? veilOrb.lip / H4 : 0.055, orbBand),
    veilOrb?.ride(),
    requestAnimationFrame(() => void (veil.style.background = "transparent")),
    gsap.to(themeWipe, {
      wipe: 1,
      duration: 2,
      ease: "power2.inOut",
      onComplete: () => {
        themeWipe.veilOpened(), hideVeil(), soundtrack.ahead();
      },
    });
}
function unveil() {
  if (unveiled) return;
  if (((unveiled = !0), (glSettledSince = performance.now()), !introEnabled))
    (ribbon.hold = !1),
      (ribbon.appear = 1),
      gsap.to(veil, {
        opacity: 0,
        duration: 0.7,
        ease: "power1.inOut",
        onComplete: () => (hideVeil(), loadPictures(), void soundtrack.ahead()),
      }),
      playTextReveal(navButtons.root, 300, 0);
  else {
    let t = gsap.timeline();
    orbBand.burst();
    for (let n of [veilCount, veilCredit])
      n.animate(
        [
          {
            opacity: 1,
            transform: "none",
          },
          {
            opacity: 0,
            transform: "translateY(6px)",
          },
        ],
        {
          duration: 400,
          easing: "ease-in",
          fill: "forwards",
        },
      );
    t.call(openVeilRing, [], BAND_BURST_SECONDS),
      t
        .call(() => void loadPictures(), [], 0)
        .call(() => void (ribbon.hold = !1), [], 0.45)
        .to(
          ribbon,
          {
            appear: 1,
            duration: 2.1,
            ease: "power1.out",
          },
          0.45,
        ),
      introInkHidden
        ? gsap.to(press, {
            inkIn: 1,
            duration: 1.4,
            ease: "power2.out",
            delay: 1.65,
          })
        : playTextReveal(navButtons.root, 1650, 0);
  }
  let i = initialHash,
    e = PROJECTS.findIndex((t) => t.slug === i);
  i && ribbon.centreOn(Math.max(0, e), !0),
    i === "full" ? openFullList() : i === "newsletter" || i === "profile" ? openRing(i) : e >= 0 && openProject(e);
}
var now = 0,
  coarseQuery = window.matchMedia("(hover: none), (pointer: coarse)"),
  hoverCapable = {
    on: !coarseQuery.matches,
  };
coarseQuery.addEventListener("change", () => (hoverCapable.on = !coarseQuery.matches));
var lastRibbonIds = {
    active: -1,
    hover: -1,
  },
  idle = {
    t: 0,
    x: 0,
    y: 0,
    skip: !1,
    dt: 1 / 60,
  },
  TIMER_BEAT_OFFSET = 0.5,
  MAX_TIMER_FRAMES = 2,
  regulator = {
    on: !1,
    k: 0,
    drawn: 0,
    owed: 0,
    timers: [0, 0],
    raf: 0,
    gap: 0,
    late: 0,
    off: 0,
    n: 0,
  };
function timerFrame(i) {
  if (((regulator.timers[i - 1] = 0), !cadence.held)) return;
  let e = performance.now(),
    t = e - regulator.raf >= cadence.beat * (i - 1 + 0.85) * 1e3;
  if ((unveiled && (regulator.late = t ? regulator.late + 1 : 0), t)) {
    regulator.late >= 3 && (regulator.off = e + 2e3);
    return;
  }
  (regulator.on = !0), (regulator.k = regulator.drawn = i), regulator.n++, gsap.ticker.tick(), (regulator.on = !1);
}
function scheduleTimerFrames(i) {
  for (let e = 1; e <= MAX_TIMER_FRAMES; e++)
    regulator.timers[e - 1] = window.setTimeout(
      timerFrame,
      Math.max(0, i + cadence.beat * (e - 1 + TIMER_BEAT_OFFSET) * 1e3 - performance.now()),
      e,
    );
}
function recordFrameGap(i) {
  unveiled ||
    lastFrameDrew ||
    i <= 0 ||
    (frameGaps.push(i),
    frameGaps.length > 30 && frameGaps.shift(),
    frameGaps.length === 20 &&
      ((cadence.held = displayLooksCapped()),
      cadence.held && !trial.done && dprMax !== restDpr() && ((dprMax = restDpr()), resizeRenderTargets())));
}
function watchCapRecovery(i) {
  !cadence.held ||
    i <= 0 ||
    ((cadence.on = i < 1.6 / 60 ? cadence.on + 1 : 0),
    cadence.on >= 12 &&
      Object.assign(cadence, {
        held: !1,
        wait: 1,
        t: 0,
        n: 0,
        sum: 0,
      }));
}
// ---- beta only: what the report files each frame under
var sectionLabel = () =>
  `${unveiled ? "" : "veil "}${state}${driveTag ? " " + driveTag : ""}${landscape.phase ? " full-" + landscape.phase : ""}${activeFilm() ? " film" : ""}${pageTurning ? " sliding" : ""} @${dprMax}`;
function frame(i, e) {
  if (
    (i > 0 &&
      !cadence.held &&
      (cadence.beat =
        i < cadence.beat * 1.3
          ? cadence.beat + (i - cadence.beat) * 0.02
          : i > cadence.beat * 1.8
            ? cadence.beat
            : cadence.beat * 1.001),
    applyDprDown(),
    applyDprUp(),
    restoreFullRate(),
    (now += i),
    unveiled || loaderStep(i),
    themeWipe.step(i),
    veil.hidden || ((orbBand.progress = loadShown), orbBand.step(i)),
    veilOrb && (veilOrb.update(i, themeWipe.wipe), (veilOrb.done || veil.hidden) && (veilOrb.free(), (veilOrb = null))),
    __BETA__ && benchStep(i),
    updateSoundBars(i),
    !isDriving())
  ) {
    if (state === "sheet") {
      if (ribbonLayoutStamp.w !== W || ribbonLayoutStamp.h !== H4 || ribbonLayoutStamp.card !== ribbon.fly.card) {
        Object.assign(ribbonLayoutStamp, {
          w: W,
          h: H4,
          card: ribbon.fly.card,
        });
        let x = pageBox(W, H4);
        (ribbon.fly.rect = rectToClip(x)), ribbon.setFlyRadius(ribbon.fly.card, 1, x.w, x.h, 22);
      }
    } else if (state === "newsletter" || state === "profile") {
      let x = ringGeometry2();
      (compositorState.c = x.c), (compositorState.r = x.rin * (1 + ringBreath(now)));
    }
  }
  stepSwipe(i),
    stepEdgeStretch(i),
    pageOpen && sheet.update(i, now),
    pageTurning && sheet2.update(i, now),
    stepPlayMorph(i),
    updateFilms(i),
    planReels(),
    primeFilm(),
    (ribbon.fly.squeeze = state === "sheet" && !isDriving() ? sheet.squeeze : ribbon.fly.squeeze * (1 - damp(6.3, i))),
    ribbonLive && !wipeCapture.frozen && ribbon.update(i, now),
    listOpen && list.update(i),
    wipeCapture.frozen && (frozenTime += i),
    (liveTimeUniform.value = now - frozenTime),
    ribbon.active !== lastRibbonIds.active &&
      (state === "featured" &&
        unveiled &&
        ribbon.intro.t >= 1 &&
        soundtrack.tick(ribbon.sc.speed, Math.sign(ribbon.sc.vel)),
      (lastRibbonIds.active = ribbon.active),
      wakePictureLoader()),
    ribbon.hovered !== lastRibbonIds.hover &&
      (ribbon.hovered >= 0 && soundtrack.hover(), (lastRibbonIds.hover = ribbon.hovered));
  let t = activeDrive ? Math.sin(Math.PI * activeDrive.progress()) * driveWeight : 0,
    n = Math.min(1, Math.max(t, ribbon.sc.speed * 0.8, pageOpen ? Math.abs(sheet.pull) * 0.6 : 0));
  themeWipe.energy += (n - themeWipe.energy) * damp(n > themeWipe.energy ? 10 : 4, i);
  let s = state === "full" && listOpen && list.open > 0.35 ? 1 : 0;
  (stillSmooth = Math.abs(s - stillSmooth) < 0.002 ? s : stillSmooth + (s - stillSmooth) * damp(3, i)),
    (press.still = stillSmooth),
    press.update(i);
  let r = damp(16, i);
  (cursor.x += (cursor.tx - cursor.x) * r),
    (cursor.y += (cursor.ty - cursor.y) * r),
    stepMagnet(),
    tagStep(i),
    updateCardFilms(),
    stepTilt(i);
  let a = Math.round(cursor.x * 10) / 10,
    o = Math.round(cursor.y * 10) / 10;
  hoverCapable.on &&
    (a !== cursor.wx || o !== cursor.wy) &&
    ((cursor.wx = a), (cursor.wy = o), (cursor.el.style.transform = `translate3d(${a}px, ${o}px, 0)`));
  let l = state === "sheet" && !isDriving() && cursor.seen ? sideOfSheet(cursor.tx) : 0,
    c = ribbon.fly;
  (c.peekL += ((l < 0 ? 1 : 0) - c.peekL) * damp(9, i)), (c.peekR += ((l > 0 ? 1 : 0) - c.peekR) * damp(9, i));
  let h = (state === "featured" && ribbon.hovered >= 0) || l !== 0 ? "pointer" : "";
  hoverCapable.on && stageEl.style.cursor !== h && (stageEl.style.cursor = h);
  let u =
      isDriving() ||
      cursor.tx !== idle.x ||
      cursor.ty !== idle.y ||
      !!ribbon.drag ||
      ribbon.sc.speed > 0.002 ||
      Math.abs(ribbon.sc.target - ribbon.sc.current) > 0.001 ||
      ribbon.appear < 1 ||
      ribbon.intro.t < 1 ||
      state === "newsletter" ||
      state === "profile" ||
      (pageOpen && (Math.abs(sheet.pull) > 0.002 || Math.abs(sheet.squeeze) > 0.005)) ||
      (listOpen && list.moving()),
    f = u || themeWipe.wipe < 1;
  (idle.x = cursor.tx), (idle.y = cursor.ty), (idle.t = f ? 0 : idle.t + i), (idle.dt += (i - idle.dt) * 0.05);
  let d = cadence.half || (COARSE && idle.dt < 1 / 100);
  if (!e || (!QA && (d || idle.t > 2.5) && (idle.skip = !idle.skip))) {
    uiInk.update(now);
    for (let x of sheetSlots) x.ink.pump();
    return;
  }
  if (
    (__BETA__ &&
      (probeFrame(d || idle.t > 2.5 ? 2 : 1, !f && !cadence.was, regulator.on ? regulator.k : 0),
      report?.frame(now, sectionLabel, d || idle.t > 2.5 ? cadence.beat : 0)),
    f && cadence.was && themeWipe.wipe >= 1 && cadenceStep(now - cadence.last, d ? 2 : 1),
    (cadence.was = f),
    (cadence.last = now),
    !warmedUp)
  ) {
    renderer.setRenderTarget(null), renderer.setClearColor(ribbon.bg, 1), renderer.clear(), (lastFrameDrew = !1);
    return;
  }
  if (__BETA__ && bench.on && BENCH_STEPS[bench.i] === "bare") {
    renderer.setRenderTarget(null), renderer.clear();
    return;
  }
  if (
    (!unveiled && !trial.done && picturesSettled && frameGaps.length >= 20 && displayLooksCapped() && endTrial(),
    !unveiled &&
      veilFrames++ >= 6 &&
      (!picturesSettled || (trial.done && !COARSE) || (!trial.done && frameGaps.length < 20)))
  ) {
    lastFrameDrew = !1;
    return;
  }
  (lastFrameDrew = !0),
    !unveiled && !trial.done && (!trialFilmWaiting() || (trial.films += i) > TRIAL_FILM_WAIT) && trialStep(d ? 2 : 1);
  let m = !isDriving() && filmCovering(),
    g = compositorState.on >= 0.5 || (pageTurning && sheet2.showing) || (pageOpen && sheet.showing && !m),
    p = COARSE && ribbonLive && !listOpen && compositorState.on < 0.5,
    v = () => {
      if ((renderCount++, ribbonLive && ribbon.render(sceneTarget), listOpen && list.render(), g)) {
        let x = p ? sceneTarget : currentCompositeTarget();
        p || compositor.render(renderer, W, H4, now, x), pageTurning && sheet2.render(x), pageOpen && sheet.render(x);
      }
      return g
        ? (p ? sceneTarget : currentCompositeTarget()).texture
        : compositorState.a === 1
          ? list.rt.texture
          : sceneTarget.texture;
    },
    _ = !ringEl.hidden && compositorState.on >= 0.5 && (!ringPanes.newsletter.hidden || !ringPanes.profile.hidden);
  if ((press.hole(_ ? compositorState : null, now, paneBox, uiReveal.lift), inkSheets)) {
    press.reveal(uiReveal);
    let E = !ringEl.hidden && !ringPanes.newsletter.hidden ? newsletterField.getBoundingClientRect() : null;
    if (
      (press.neon(
        E && {
          x: E.left,
          y: E.top + uiReveal.lift,
          w: E.width,
          h: E.height,
        },
        dashStyle.lw,
        dashStyle.glow,
        ((now % 5) / 5) * Math.PI * 2,
        ((now % 2.4) / 2.4) * Math.PI * 2,
        uiReveal.fade,
      ),
      press.ui(ribbonLabelFade.a, ribbonLabelFade.lift),
      press.squeeze(ribbon.fly.squeeze),
      sheetSlots.forEach((R, I) => {
        let L = !R.el.hidden;
        L && R.live && R.ink.update(now);
        let D = R.el === sheet.el ? sheet : sheet2;
        L && ((R.prog = D.progress), (R.ring = D.stacked ? null : ringGeometry(R.el))),
          press.layer(I ? 1 : 0, L ? R : null, D.rect);
      }),
      themeWipe.wipe >= 1 && stalePrintTextures.length)
    )
      for (let R of stalePrintTextures.splice(0)) R.dispose();
    if (unveiled && idle.t > 1.2 && !isDriving() && !pageTurning) {
      if (pendingPrint)
        pendingPrint.key === printKey() && storePrint(pendingPrint.p, pendingPrint.at, pendingPrint.key),
          (pendingPrint = null);
      else if (now - markedAt > 1) {
        let R = nextProjectToPrint(),
          I = R && capturePrint(R);
        R &&
          I &&
          (pendingPrint = {
            p: R,
            at: I,
            key: printKey(),
          }),
          (markedAt = now);
      }
    }
  }
  urlSync.want !== null &&
    !urlSync.due &&
    !isDriving() &&
    now - urlSync.at > 0.3 &&
    ((urlSync.due = !0), setTimeout(flushUrl)),
    unveiled &&
      idle.t > 1.2 &&
      !isDriving() &&
      themeWipe.wipe >= 1 &&
      state === "featured" &&
      now - lastIdleCheckAt > 0.5 &&
      ((lastIdleCheckAt = now), allocateTargetStep()),
    unveiled &&
      state === "sheet" &&
      idle.t > 0.6 &&
      !isDriving() &&
      themeWipe.wipe >= 1 &&
      !anyFilm() &&
      playGlyphPieces.key !== playGlyphKey() &&
      capturePlayGlyph();
  let T = !1,
    y = !1,
    b = !1,
    w = null;
  if (themeWipe.wipe < 1 && wipeCapture.ink) {
    let x = COARSE && !!wipeCapture.scene && !u && !listOpen && !ribbon.easing && isQuietForTuning(),
      E = anyCardFilmPlaying();
    (b = x && E && wipeCapture.tongue), (y = x && E && !wipeCapture.tongue && !!wipeCapture.now);
    let R = x && !E;
    (T = R),
      (wipeCapture.turn = !wipeCapture.turn),
      (R || (y && !wipeCapture.turn)) && wipeCapture.kept && wipeCapture.scene
        ? (w = wipeCapture.scene.texture)
        : (applyThemeColours(wipeCapture.from),
          list.showOld(!0),
          (w = v()),
          list.showOld(!1),
          applyThemeColours(isLight ? 1 : 0),
          (R || y) && wipeCapture.scene && (themeWipe.copy(w, wipeCapture.scene), (w = wipeCapture.scene.texture)),
          (wipeCapture.kept = R || y)),
      COARSE && press.eqTint(soundIconBox.was),
      press.render(w, wipeCapture.ink.texture, themeWipe.old, wipeCapture.old, paperLevel(wipeCapture.from)),
      COARSE && press.eqTint(soundIconBox.c);
  }
  let M;
  b && w
    ? ((M = w), (wipeCapture.nowKept = !1))
    : (T || (y && wipeCapture.turn)) && wipeCapture.nowKept && wipeCapture.now
      ? (M = wipeCapture.now.texture)
      : ((M = v()),
        (wipeCapture.nowKept = !1),
        (T || y) &&
          wipeCapture.now &&
          (themeWipe.copy(M, wipeCapture.now), (M = wipeCapture.now.texture), (wipeCapture.nowKept = !0))),
    (wipeCapture.frozen = T && wipeCapture.nowKept),
    uiInk.update(now),
    (pendingRingPane || ringJustClosed) &&
      uiInk.quiet(ringEl) &&
      (pendingRingPane && state === pendingRingPane
        ? showRingPane(pendingRingPane)
        : ringJustClosed && state !== "newsletter" && state !== "profile" && uiReveal.clear(),
      (pendingRingPane = null),
      (ringJustClosed = !1)),
    press.render(M, uiInk.tex, themeWipe.target),
    themeWipe.render(i);
}
var frameProbe = null;
// ---- beta only: the bench (hands-off timing of each variant, 4 s each)
var bench = {
    want: !1,
    on: !1,
    i: 0,
    t: 0,
    n: 0,
    sum: 0,
    late: 0,
    main: 0,
    stalls: 0,
    res: [],
    last: 0,
  },
  BENCH_STEPS = ["as it is", "sound off", "no lens", "no dent", "res 1.0", "bare"],
  benchDprSaved = 0,
  benchApply = (i) => {
    soundtrack.benchOff(BENCH_STEPS[i] === "sound off"),
      (themeWipe.glowOff = themeWipe.lensOff = BENCH_STEPS[i] === "no lens");
    let e = BENCH_STEPS[i] === "res 1.0";
    e !== !!benchDprSaved &&
      (e ? ([benchDprSaved, dprMax] = [dprMax, dprMin]) : ([dprMax, benchDprSaved] = [benchDprSaved, 0]),
      resizeRenderTargets());
  };
function benchStep(i) {
  let e = bench;
  if (
    (e.want && unveiled && veil.hidden && state === "featured" && !isDriving() && !cadence.held
      ? (Object.assign(e, {
          want: !1,
          on: !0,
          i: 0,
          t: 0,
          n: 0,
          sum: 0,
          late: 0,
          main: 0,
          stalls: 0,
          res: [],
          last: 0,
        }),
        benchApply(0),
        frameProbe?.note([`bench: hands off, ${BENCH_STEPS.length * 4} s`]))
      : e.want &&
        frameProbe?.note([
          cadence.held ? "bench: tap the page once, then wait" : "bench: waiting for the band at rest",
        ]),
    !e.on ||
      ((e.t += i),
      (ribbon.forceSpeed = 0.7 * Math.sin(now * 2.1)),
      ribbon.drive(-i * ribbon.pitch * 1.2),
      BENCH_STEPS[e.i] === "no dent"
        ? press.lift()
        : press.feign(W * (0.5 + 0.12 * Math.sin(now * 1.3)), H4 * (0.5 + 0.3 * Math.sin(now * 6.5))),
      e.t < 4))
  )
    return;
  let t = Math.max(1, e.n);
  if (
    (e.res.push(
      `${BENCH_STEPS[e.i]}: ${((1e3 * e.sum) / t).toFixed(1)} ms late ${Math.round((100 * e.late) / t)}% main ${e.main.toFixed(0)}${e.stalls ? ` (${e.stalls}x>20)` : ""}`,
    ),
    frameProbe?.note([
      `bench at res ${(benchDprSaved || dprMax).toFixed(2)}, screen ${Math.round(1 / cadence.beat)} Hz`,
      ...e.res,
    ]),
    Object.assign(e, {
      i: e.i + 1,
      t: 0,
      n: 0,
      sum: 0,
      late: 0,
      main: 0,
      stalls: 0,
      last: 0,
    }),
    e.i < BENCH_STEPS.length)
  )
    return benchApply(e.i);
  (e.on = !1), benchApply(0), (ribbon.forceSpeed = null), press.lift();
}
function probeFrame(i, e, t) {
  let n = frameProbe ? frameProbe.drawn(i, e, t) : -1,
    s = bench;
  if (!s.on) return;
  let r = performance.now() / 1e3,
    a = s.last ? r - s.last : 0;
  (s.last = r),
    s.t > 0.5 &&
      a > 0 &&
      (s.n++,
      (s.sum += a),
      a > cadence.beat * i * 1.5 && s.late++,
      (s.main = Math.max(s.main, n)),
      n > 20 && s.stalls++);
}
setState("featured");
if (__BETA__)
  betaPanel({
    feel: {
      label: "Paper",
      values: [
        ["soft", "Soft"],
        ["medium", "Medium"],
        ["deep", "Deep"],
      ],
      initial: "medium",
      set: (i) => press.setFeel(i),
    },
    background: {
      label: "Page",
      values: [
        ["white", "White"],
        ["black", "Black"],
      ],
      initial: isLight ? "white" : "black",
      set: (i) => setTheme(i === "white"),
      kept: !1,
    },
    tempo: {
      label: "Tempo",
      values: [
        ["calm", "Calm"],
        ["reference", "Reference"],
      ],
      initial: "calm",
      set: (i) => (durationScale = i === "reference" ? 0.55 : 1),
    },
    tongue: {
      label: "Language",
      values: [
        ["emboss", "Emboss"],
        ["water", "Water"],
        ["dent", "Dent"],
        ["relief", "Relief"],
        ["matte", "Matte"],
        ["neon", "Neon"],
        ["band", "Band"],
      ],
      initial: themeWipe.tongueNow,
      set: (i) => {
        let e = themeWipe.tongue(i);
        e && compileShaderVariants(renderer, compositeTarget, [], [e]);
      },
    },
    probe: {
      label: "Frames",
      values: [
        ["on", "On"],
        ["off", "Off"],
        ["bench", "Bench"],
      ],
      initial: "on",
      set: (i) => {
        document.documentElement.classList.toggle("probe-off", i === "off"),
          frameProbe?.pause(i === "off"),
          i === "bench" &&
            document.getElementById("beta") &&
            ((bench.want = !0),
            setTimeout(() => {
              try {
                localStorage.setItem("holm-beta-probe", "on");
              } catch {}
            }));
      },
    },
  });
// QA (beta with ?qa): the tests step the frames themselves through window.__holm.advance; else the clock drives them
if (__BETA__ && QA) {
  let i = gsap.globalTimeline;
  i.pause(),
    (window.__holm = {
      ready: () => unveiled,
      cardFilms: () =>
        cardFilms
          .map((e, t) =>
            e
              ? {
                  i: t,
                  t: +e.video.currentTime.toFixed(2),
                  paused: e.video.paused,
                  rs: e.video.readyState,
                  tex: !!e.tex,
                }
              : null,
          )
          .filter(Boolean),
      film0: () => sheet.film0?.slug ?? null,
      tongue: (e) => void themeWipe.tongue(e),
      ring: () => ({
        r: compositorState.r,
        blob: compositorState.blob,
        c: compositorState.c,
      }),
      wipe: () => ({
        kept: wipeCapture.kept,
        now: wipeCapture.nowKept,
        frozen: wipeCapture.frozen,
        draws: renderCount,
      }),
      advance(e) {
        let t = Math.max(1, Math.round(e * 60));
        for (let n = 0; n < t; n++) {
          i.totalTime(i.totalTime() + 1 / 60);
          for (let s of document.getAnimations()) {
            if (s.playState === "finished") continue;
            s.pause();
            let r = (Number(s.currentTime) || 0) + 1e3 / 60,
              a = Number(s.effect?.getComputedTiming().endTime ?? 1 / 0);
            r >= a ? s.finish() : (s.currentTime = r);
          }
          frame(1 / 60, n === t - 1);
        }
        for (let n of document.getAnimations()) n.playState === "running" && n.pause();
      },
      state: () => state,
      busy: isDriving,
      perf: () => cadence,
      tune(e) {
        let t = !1;
        for (let n of Object.keys(e))
          n in RIBBON
            ? ((RIBBON[n] = e[n]), (t = !0))
            : n === "fov"
              ? ((ribbon.camera.fov = e[n]), (t = !0))
              : n === "white" && (ribbon.measureWhite = e[n]);
        return (
          t && applySize(!0),
          {
            ...RIBBON,
            fov: ribbon.camera.fov,
          }
        );
      },
      speed: (e) => (ribbon.forceSpeed = e),
      passes: {
        press: press,
        grade: themeWipe,
        ink: uiInk,
      },
      ribbon: ribbon,
      sheet: sheet,
      page: () => sheet,
      orb: () => veilOrb,
      band: () => orbBand,
      sound: soundtrack,
      resizeNow: applySize,
    });
}
else {
  if (__BETA__) {
    window.__holm = {
      state: () => state,
      busy: isDriving,
      ready: () => unveiled,
      pace: () => ({
        half: cadence.half,
        halfFor: cadence.halfFor,
        lite: themeWipe.lite,
        dpr: dprMax,
        least: dprMin,
      }),
      cardFilms: () =>
        cardFilms.flatMap((i, e) =>
          i
            ? [
                {
                  i: e,
                  paused: i.video.paused,
                  tex: !!i.tex,
                  sent: i.tex?.version ?? 0,
                },
              ]
            : [],
        ),
      half: () =>
        void Object.assign(cadence, {
          half: !0,
          halfAt: now,
          halfFor: 1e9,
        }),
    };
    frameProbe = makeFrameProbe(
      () => dprMax,
      () => allInks.reduce((i, e) => i + e.sent.px, 0),
      () => cadence.held,
      () => !unveiled,
    );
    /[?&]probe\b/.test(location.search) &&
      Object.assign(window.__holm, {
        printed: () => [...pagePrints.values()].filter((i) => i.key === printKey()).length,
        ribbon: ribbon,
        ink: uiInk,
        inks: allInks,
        press: press,
        grade: themeWipe,
        renderer: renderer,
        sound: soundtrack,
        sheet: () => sheet,
        dpr: () => dprMax,
        veil: () => veil.hidden,
        bench: () => bench,
        between: () => ({
          ...regulator,
          held: cadence.held,
        }),
        trial: () => ({
          ...trial,
          gaps: frameGaps.length,
          held: cadence.held,
          heldBack: displayLooksCapped(),
          booted: unveiled,
          dpr: dprMax,
        }),
      });
  }
  gsap.ticker.add((i, e) => {
    let t = Math.min(Math.max(e / 1e3, 0), 0.05);
    if (regulator.on) {
      (regulator.owed += cadence.beat - t), (t = cadence.beat), frame(t, !0);
      return;
    }
    let n = performance.now();
    (regulator.gap = regulator.raf ? (n - regulator.raf) / 1e3 : 0),
      (regulator.raf = n),
      recordFrameGap(regulator.gap),
      watchCapRecovery(regulator.gap),
      frameProbe?.raf();
    for (let a = 0; a < MAX_TIMER_FRAMES; a++) clearTimeout(regulator.timers[a]);
    let s = Math.round(regulator.gap / cadence.beat),
      r = regulator.drawn > 0 && regulator.drawn >= s;
    (regulator.drawn = 0),
      r ? (regulator.owed -= t) : ((t = Math.max(0, t - regulator.owed)), (regulator.owed = 0), frame(t, !0)),
      cadence.held && n >= regulator.off && scheduleTimerFrames(n);
  });
}
soundtrack.listen();
