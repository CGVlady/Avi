/**
 * PART 2. Sound engine: constants for music/UI sounds and per-language voices, sample generators, SoundEngine class (music with dim/far space, tones, hiss, ticks, wind, lamp, tongue, portal, note, form sounds, offline bake). Then the portal (black-hole) pass: fullscreen vertex shader, horizon SDF helper, portal fragment shader (lensing, stars, neon ring, SHUT variant), tints, default state, and PortalPass class that sets its uniforms and renders.
 */
var SOUND_STORAGE_KEY = "holm-music",
  MUSIC_URL = "music/forest.mp3",
  MUSIC_VOLUME = 0.14,
  MUSIC_FADE_IN_SECONDS = 1.1,
  MUSIC_FIRST_FADE_IN_SECONDS = 0.28,
  MUSIC_FADE_OUT_SECONDS = 0.9,
  MUSIC_PAUSE_DELAY = 2.4,
  NOTE_SCALE_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24],
  NOTE_ROOT_HZ = 392,
  MOUTH_GAIN = 0.085,
  TICK_BASE_HZ = 480,
  TICK_BASE_GAIN = 0.045,
  PORTAL_SOUND_VARIANTS = [
    [3, !0, "full"],
    [1.4, !1, "full"],
    [1.2, !0, "cold"],
    [1.2, !0, "pink"],
    [1, !1, "cold"],
    [1, !1, "pink"],
  ],
  TONGUE_VOICES = {
    en: {
      root: 392,
      notes: [0, 4, 7, 11, 14, 18],
      vowels: [
        [300, 2300],
        [730, 1100],
      ],
    },
    ru: {
      root: 293.66,
      notes: [15, 14, 10, 7, 3, 0],
      vowels: [
        [500, 900],
        [730, 1100],
      ],
    },
    he: {
      root: 329.63,
      notes: [0, 1, 4, 7, 8, 12],
      vowels: [
        [530, 1850],
        [730, 1100],
      ],
    },
  },
  SOUND_SAMPLE_RATE = 48e3;
function makeSoundSamples(i = SOUND_SAMPLE_RATE) {
  let e = Math.round(i * 3.6),
    t = [new Float32Array(e), new Float32Array(e)];
  for (let a of t) {
    let o = 0;
    for (let l = Math.round(i * 0.03); l < e; l++) {
      let c = l / i;
      (o += (Math.random() * 2 - 1 - o) * (0.22 - 0.17 * (l / e))),
        (a[l] = o * Math.min(1, c / 0.16) * Math.exp(-c * 1.25));
    }
  }
  let n = Math.round(i * 2.2),
    s = [new Float32Array(n), new Float32Array(n)];
  for (let a of s) {
    let o = 0;
    for (let l = 0; l < n; l++) {
      let c = l / n;
      (o += (Math.random() * 2 - 1 - o) * (0.55 - 0.47 * c)), (a[l] = o * Math.pow(1 - c, 3));
    }
  }
  let r = new Float32Array(i * 2);
  for (let a = 0; a < r.length; a++) r[a] = Math.random() * 2 - 1;
  return {
    room: s,
    noise: r,
    space: t,
    rate: i,
  };
}
function trimSilentTail(i, e) {
  let t = 0;
  for (let s = 0; s < e.numberOfChannels; s++) {
    let r = e.getChannelData(s),
      a = r.length - 1;
    for (; a > t && Math.abs(r[a]) < 1e-4; ) a--;
    t = Math.max(t, a + 1);
  }
  if (t >= e.length - 1) return e;
  let n = i.createBuffer(e.numberOfChannels, Math.max(1, t), e.sampleRate);
  for (let s = 0; s < e.numberOfChannels; s++) n.copyToChannel(e.getChannelData(s).subarray(0, t), s);
  return n;
}
var SoundEngine = class {
  constructor() {
    this.on = !1;
    this.samples = null;
    this.c = null;
    this.lastTick = 0;
    this.lastHover = 0;
    this.music = null;
    this.away = !1;
    this.wired = !1;
    this.unwire = 0;
    this.heard = !1;
    this.woke = -1e9;
    this.firstAt = -1;
    this.hush = 0;
    this.live = null;
    this.onStart = () => {};
    this.onWoke = () => {};
    this.baking = null;
    this.benched = !1;
    this.ducked = !1;
    this.roomOff = 0;
    this.baked = new Map();
    this.bus = null;
    try {
      this.on = localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
    } catch {}
    this.session(),
      (this.wake = (e) => {
        if (e.type === "pointerdown" && e.pointerType !== "mouse") return;
        let t = (!this.heard || (this.on && !!this.music?.el.paused)) && !document.hidden;
        t && this.onStart(), this.ensure(), this.live?.state !== "running" && (this.woke = performance.now());
        let n = performance.now();
        this.resume();
        let s = performance.now();
        (this.heard = !0),
          this.on && this.music?.el.paused && !document.hidden && this.tune(),
          t && this.onWoke(s - n, performance.now() - s);
      }),
      document.addEventListener("visibilitychange", () => {
        this.c && (this.resume(), this.tune());
      });
  }
  listen() {
    for (let e of ["pointerdown", "pointerup", "touchend", "click"])
      window.addEventListener(e, this.wake, {
        passive: !0,
        capture: !0,
      });
    window.addEventListener("keydown", this.wake, {
      capture: !0,
    });
  }
  prepare() {
    return (
      this.baking ??
      (this.baking = (async () => {
        this.samples ?? (this.samples = makeSoundSamples()),
          await new Promise((e) => requestAnimationFrame(e)),
          this.ensure(),
          await new Promise((e) => requestAnimationFrame(e)),
          await this.bake();
      })())
    );
  }
  resume() {
    let e = this.live;
    e && e.state !== "running" && !document.hidden && e.resume().catch(() => {});
  }
  session() {
    let e = navigator.audioSession;
    e && (e.type = this.on ? "playback" : "ambient");
  }
  get playing() {
    let e = this.music?.el;
    return !!e && this.on && !e.paused && !document.hidden;
  }
  benchOff(e) {
    e !== this.benched &&
      ((this.benched = e), e ? (this.music?.el.pause(), this.live?.suspend()) : (this.resume(), this.tune()));
  }
  space(e) {
    this.away !== e && ((this.away = e), this.distance(e ? 0.5 : 0.35));
  }
  distance(e) {
    let t = this.music;
    if (!t || !this.c) return;
    let n = this.c.ac.currentTime,
      s = this.away;
    clearTimeout(this.unwire), s && !this.wired && (t.far.connect(t.space), (this.wired = !0));
    for (let [r, a] of [
      [t.dim.frequency, s ? 620 : 2e4],
      [t.near.gain, s ? 0.38 : 1],
      [t.far.gain, s ? 1.15 : 0],
    ])
      r.cancelScheduledValues(n), r.setValueAtTime(r.value, n), e ? r.setTargetAtTime(a, n, e) : r.setValueAtTime(a, n);
    !s &&
      this.wired &&
      (this.unwire = window.setTimeout(
        () => {
          this.away || !this.wired || (t.far.disconnect(t.space), (this.wired = !1));
        },
        (e * 7 + 3.8) * 1e3,
      ));
  }
  duck(e) {
    (this.ducked = e), this.tune();
  }
  set(e) {
    this.on = e;
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, e ? "on" : "off");
    } catch {}
    this.session(), this.ensure(), this.resume(), this.tune();
  }
  tune() {
    let e = this.c,
      t = this.music;
    if (!e || !t) return;
    clearTimeout(this.hush);
    let n = e.ac.currentTime,
      s = this.on && this.heard && !document.hidden && !this.ducked,
      r = !t.el.paused && t.el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
    for (let { gain: a } of t.gains)
      a.cancelScheduledValues(n),
        a.setValueAtTime(a.value, n),
        s
          ? r &&
            a.setTargetAtTime(
              Math.sqrt(MUSIC_VOLUME),
              n,
              this.firstAt < 0 || n - this.firstAt < 1.5 ? MUSIC_FIRST_FADE_IN_SECONDS : MUSIC_FADE_IN_SECONDS,
            )
          : a.setTargetAtTime(0, n, MUSIC_FADE_OUT_SECONDS);
    if ((s && r && this.firstAt < 0 && (this.firstAt = n), s)) {
      t.el.paused && t.el.play().catch(() => {});
      return;
    }
    this.hush = window.setTimeout(() => {
      t.el.pause(), document.hidden && this.live?.suspend();
    }, MUSIC_PAUSE_DELAY * 1e3);
  }
  ensure() {
    if (this.c) return this.c;
    let e = window.AudioContext || window.webkitAudioContext;
    if (!e) return null;
    let t;
    try {
      t = new e({
        latencyHint: "interactive",
        sampleRate: SOUND_SAMPLE_RATE,
      });
    } catch {
      t = new e({
        latencyHint: "interactive",
      });
    }
    t.addEventListener("statechange", () => t.state === "running" && this.tune());
    let n = t.createDynamicsCompressor();
    (n.threshold.value = -14),
      (n.knee.value = 8),
      (n.ratio.value = 6),
      (n.attack.value = 0.003),
      (n.release.value = 0.2);
    let s = t.createGain();
    (s.gain.value = 0.75), n.connect(s).connect(t.destination);
    let r = t.createGain();
    r.connect(n);
    let a = this.samples?.rate === t.sampleRate ? this.samples : makeSoundSamples(t.sampleRate),
      o = t.createBuffer(2, a.room[0].length, a.rate);
    o.copyToChannel(a.room[0], 0), o.copyToChannel(a.room[1], 1);
    let l = t.createConvolver();
    l.buffer = o;
    let c = t.createGain();
    (c.gain.value = 0.34), c.connect(l);
    let h = t.createBuffer(1, a.noise.length, a.rate);
    h.copyToChannel(a.noise, 0),
      (this.c = {
        ac: t,
        dry: r,
        wet: c,
        verb: l,
        lim: n,
        heard: !1,
        noise: h,
      }),
      (this.live = t),
      (this.bus = t.createGain()),
      this.bus.connect(n);
    let u = new Audio();
    (u.preload = "none"), (u.loop = !0), (u.src = MUSIC_URL), u.addEventListener("playing", () => this.tune());
    let f = [t.createGain(), t.createGain()];
    for (let _ of f) _.gain.value = 0;
    let d = t.createBiquadFilter();
    (d.type = "lowpass"), (d.frequency.value = 2e4), (d.Q.value = 0.5);
    let m = t.createGain(),
      g = t.createGain();
    g.gain.value = 0;
    let p = t.createConvolver(),
      v = t.createBuffer(2, a.space[0].length, a.rate);
    return (
      v.copyToChannel(a.space[0], 0),
      v.copyToChannel(a.space[1], 1),
      (p.buffer = v),
      t.createMediaElementSource(u).connect(f[0]).connect(f[1]).connect(d),
      d.connect(m).connect(s),
      d.connect(g),
      p.connect(s),
      (this.music = {
        el: u,
        gains: f,
        dim: d,
        near: m,
        far: g,
        space: p,
      }),
      this.distance(0),
      this.c
    );
  }
  ready() {
    let e = this.c;
    return e && (e.ac.state === "running" || (performance.now() - this.woke < 500 && !document.hidden)) ? e : null;
  }
  ahead() {
    this.music && this.on && (this.music.el.preload = "auto");
  }
  voice(e, t = 0.3, n = 0) {
    let s = e.ac.createGain(),
      r = s;
    if (n && e.ac.createStereoPanner) {
      let a = e.ac.createStereoPanner();
      (a.pan.value = Math.max(-1, Math.min(1, n))), s.connect(a), (r = a);
    }
    if ((r.connect(e.dry), t > 0)) {
      let a = e.ac.createGain();
      (a.gain.value = t), r.connect(a).connect(e.wet), this.room(e);
    }
    return s;
  }
  room(e) {
    e.baked ||
      (e.heard || e.verb.connect(e.lim),
      (e.heard = !0),
      clearTimeout(this.roomOff),
      (this.roomOff = window.setTimeout(() => {
        e.verb.disconnect(), (e.heard = !1);
      }, 5e3)));
  }
  tone(e, t, n, s, r, a = "sine", o = 0.3, l = 0.004, c = 0, h = 0) {
    let u = e.ac.createOscillator();
    (u.type = a), u.frequency.setValueAtTime(t, n), h && u.frequency.exponentialRampToValueAtTime(t * h, n + s);
    let f = this.voice(e, o, c);
    f.gain.setValueAtTime(0, n),
      f.gain.linearRampToValueAtTime(r, n + l),
      f.gain.exponentialRampToValueAtTime(1e-4, n + s),
      u.connect(f),
      u.start(n),
      u.stop(n + s + 0.05);
  }
  hiss(e, t, n, s, r, a, o, l = 1, c = 0.4, h = 0.005, u = 0) {
    let f = e.ac.createBufferSource();
    f.buffer = e.noise;
    let d = e.ac.createBiquadFilter();
    (d.type = r), (d.Q.value = l), d.frequency.setValueAtTime(a, t), d.frequency.exponentialRampToValueAtTime(o, t + n);
    let m = this.voice(e, c, u);
    m.gain.setValueAtTime(0, t),
      m.gain.linearRampToValueAtTime(s, t + h),
      m.gain.exponentialRampToValueAtTime(1e-4, t + n),
      f.connect(d).connect(m),
      f.start(t, Math.random() * 1.5),
      f.stop(t + n + 0.05);
  }
  click(e, t, n, s, r = 0, a = 0) {
    this.hiss(e, t, 0.012 + 0.01 * (1 - n), s, "bandpass", 2600 + 3200 * n, 1900 + 2400 * n, 2.6, 0.08, 8e-4, r),
      a > 0 && this.tone(e, 140 + 60 * n, t, 0.05, s * a, "sine", 0.05, 0.001, r, 0.6);
  }
  paper(e, t, n, s, r = 0) {
    this.hiss(e, t, n, 0.05, "bandpass", s ? 900 : 2600, s ? 2800 : 700, 0.7, 0.3, n * 0.35, r),
      this.hiss(e, t, n * 0.8, 0.02, "highpass", 5e3, 3500, 0.5, 0.2, n * 0.3, r),
      s || this.tone(e, 85, t + n * 0.75, 0.12, 0.08, "sine", 0.1, 0.004, r, 0.7);
  }
  recipes() {
    let e = [
      ["hover", 2.4, (t, n) => this.click(t, n, 0.9, 0.018)],
      ["press", 2.5, (t, n) => this.pressAt(t, n)],
      ["shutter", 3.4, (t, n) => this.shutterAt(t, n)],
      ["close", 3, (t, n) => this.paper(t, n, 0.55, !1)],
      ["note", 3.3, (t, n) => this.noteAt(t, n, NOTE_ROOT_HZ)],
    ];
    for (let t of [-1, 0, 1]) e.push([`tick${t}`, 2.5, (n, s) => this.tickAt(n, s, TICK_BASE_HZ, TICK_BASE_GAIN, t)]);
    for (let t of [-1, 1]) e.push([`wind${t}`, 3.2, (n, s) => this.windAt(n, s, t)]);
    for (let t of [!0, !1]) e.push([`lamp${+t}`, 4.2, (n, s) => this.lampAt(n, s, t)]);
    for (let t in TONGUE_VOICES) e.push([`tongue-${t}`, 4, (n, s) => this.tongueAt(n, s, TONGUE_VOICES[t])]);
    for (let t of [!0, !1]) e.push([`form${+t}`, 3.4, (n, s) => this.formAt(n, s, t)]);
    for (let t of ["cold", "pink"]) e.push([`swap-${t}`, 3.5, (n, s) => this.swapAt(n, s, t)]);
    for (let [t, n, s] of PORTAL_SOUND_VARIANTS)
      e.push([`portal-${t}-${+n}-${s}`, t * 1.2 + 3.5, (r, a) => this.portalAt(r, a, t, n, s)]);
    return e;
  }
  async bake() {
    let e = this.samples,
      t = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!(!e || !t || this.baked.size))
      for (let [n, s, r] of this.recipes()) {
        let a = new t(2, Math.ceil(s * e.rate), e.rate),
          o = a.createBuffer(2, e.room[0].length, e.rate);
        o.copyToChannel(e.room[0], 0), o.copyToChannel(e.room[1], 1);
        let l = a.createConvolver();
        (l.buffer = o), l.connect(a.destination);
        let c = a.createGain();
        (c.gain.value = 0.34), c.connect(l);
        let h = a.createGain();
        h.connect(a.destination);
        let u = a.createBuffer(1, e.noise.length, e.rate);
        u.copyToChannel(e.noise, 0),
          r(
            {
              ac: a,
              dry: h,
              wet: c,
              verb: l,
              lim: a.destination,
              heard: !0,
              noise: u,
              baked: !0,
            },
            0,
          );
        try {
          this.baked.set(n, trimSilentTail(a, await a.startRendering()));
        } catch {
          return;
        }
      }
  }
  play(e, t = 1, n = 1) {
    let s = this.ready(),
      r = this.baked.get(e);
    if (!s || !r || !this.bus) return !1;
    let a = s.ac.createBufferSource();
    if (((a.buffer = r), (a.playbackRate.value = t), n === 1)) a.connect(this.bus);
    else {
      let o = s.ac.createGain();
      (o.gain.value = n), a.connect(o).connect(this.bus);
    }
    return a.start(), !0;
  }
  sound(e, t, n = 1, s = 1) {
    let r = this.ready();
    !r || this.play(e, n, s) || t(r, r.ac.currentTime);
  }
  hover() {
    let e = this.ready();
    if (!e) return;
    let t = e.ac.currentTime;
    t - this.lastHover < 0.035 || ((this.lastHover = t), this.sound("hover", (n, s) => this.click(n, s, 0.9, 0.018)));
  }
  press() {
    this.sound("press", (e, t) => this.pressAt(e, t));
  }
  pressAt(e, t) {
    this.click(e, t, 0.45, 0.06, 0, 0.5), this.click(e, t + 0.055, 0.7, 0.03);
  }
  tick(e, t = 0) {
    let n = this.ready();
    if (!n || REDUCED) return;
    let s = n.ac.currentTime,
      r = s - this.lastTick;
    if (r < 0.06) return;
    this.lastTick = s;
    let a = Math.min(1, Math.max(0, e)),
      o = TICK_BASE_HZ + 160 * a + Math.random() * 12,
      l = (TICK_BASE_GAIN - 0.015 * a) * Math.min(1, r / 0.18 + 0.4),
      c = Math.sign(t);
    this.sound(`tick${c}`, (h, u) => this.tickAt(h, u, o, l, c), o / TICK_BASE_HZ, l / TICK_BASE_GAIN);
  }
  tickAt(e, t, n, s, r) {
    let a = e.ac.createBiquadFilter();
    (a.type = "lowpass"), (a.frequency.value = 1400);
    let o = this.voice(e, 0.18, r * 0.2);
    a.connect(o);
    for (let [l, c] of [
      [1, 1],
      [2.01, 0.25],
    ]) {
      let h = e.ac.createOscillator();
      (h.type = "sine"),
        h.frequency.setValueAtTime(n * l, t),
        h.frequency.exponentialRampToValueAtTime(n * l * 0.92, t + 0.08);
      let u = e.ac.createGain();
      u.gain.setValueAtTime(0, t),
        u.gain.linearRampToValueAtTime(s * c, t + 0.003),
        u.gain.exponentialRampToValueAtTime(1e-4, t + 0.09),
        h.connect(u).connect(a),
        h.start(t),
        h.stop(t + 0.12);
    }
    o.gain.value = 1;
  }
  shutter() {
    this.sound("shutter", (e, t) => this.shutterAt(e, t));
  }
  shutterAt(e, t) {
    this.tone(e, 95, t, 0.09, 0.14, "sine", 0.1, 0.002, 0, 0.55),
      this.hiss(e, t, 0.05, 0.09, "bandpass", 1500, 900, 1.6, 0.15, 0.001),
      this.click(e, t + 0.07, 1, 0.09),
      this.click(e, t + 0.1, 0.8, 0.06, 0, 0.4);
    let n = t + 0.2,
      s = e.ac.createOscillator();
    (s.type = "sawtooth"), s.frequency.setValueAtTime(180, n), s.frequency.linearRampToValueAtTime(240, n + 0.28);
    let r = e.ac.createBiquadFilter();
    (r.type = "lowpass"), (r.frequency.value = 900);
    let a = this.voice(e, 0.1);
    a.gain.setValueAtTime(0, n),
      a.gain.linearRampToValueAtTime(0.014, n + 0.04),
      a.gain.setValueAtTime(0.014, n + 0.24),
      a.gain.exponentialRampToValueAtTime(1e-4, n + 0.34),
      s.connect(r).connect(a),
      s.start(n),
      s.stop(n + 0.4);
    for (let o = 0; o < 6; o++) this.click(e, n + 0.02 + o * 0.05, 0.6, 0.012);
    this.paper(e, t + 0.15, 0.7, !0);
  }
  wind(e) {
    let t = e < 0 ? -1 : 1;
    this.sound(`wind${t}`, (n, s) => this.windAt(n, s, t));
  }
  windAt(e, t, n) {
    let s = t;
    for (let r = 0; r < 7; r++)
      this.click(e, s, 0.5 + r * 0.05, 0.022 + r * 0.002, -n * 0.3 + n * r * 0.08), (s += 0.05 - r * 0.004);
    this.click(e, s + 0.02, 0.9, 0.05, n * 0.3, 0.5), this.paper(e, t + 0.05, 0.6, !0, n * 0.4);
  }
  close() {
    this.sound("close", (e, t) => this.paper(e, t, 0.55, !1));
  }
  portal(e, t, n = "cold") {
    this.sound(`portal-${e}-${+t}-${n}`, (s, r) => this.portalAt(s, r, e, t, n));
  }
  portalAt(e, t, n, s, r) {
    let a = Math.max(0.5, n),
      o = e.ac.createOscillator();
    (o.type = "sine"),
      o.frequency.setValueAtTime(s ? 44 : 64, t),
      o.frequency.exponentialRampToValueAtTime(s ? 66 : 38, t + a);
    let l = this.voice(e, 0.25);
    l.gain.setValueAtTime(1e-4, t),
      l.gain.exponentialRampToValueAtTime(0.17, t + a * 0.45),
      l.gain.exponentialRampToValueAtTime(1e-4, t + a * 1.15),
      o.connect(l),
      o.start(t),
      o.stop(t + a * 1.2),
      this.hiss(e, t, a, 0.075, "bandpass", s ? 180 : 1800, s ? 1800 : 160, 0.9, 0.5, a * 0.45);
    let c = r === "full" ? 220 : r === "pink" ? 261.63 : 329.63,
      h = r === "pink" ? [0, 4, 7, 11, 14, 19] : r === "full" ? [0, 7, 12, 14, 19, 24] : [0, 7, 9, 14, 16, 21],
      u = 9;
    for (let f = 0; f < u; f++) {
      let d = s ? f / (u - 1) : 1 - f / (u - 1),
        m = t + a * (0.12 + 0.75 * (f / (u - 1))) + Math.random() * 0.04,
        g = c * Math.pow(2, h[Math.floor(d * (h.length - 0.01))] / 12 + 1);
      this.tone(e, g, m, 1.1, 0.016 + 0.01 * Math.random(), "sine", 0.85, 0.003, Math.random() * 1.6 - 0.8),
        this.tone(e, g * 2.76, m, 0.4, 0.004, "sine", 0.85, 0.002);
    }
  }
  swap(e) {
    this.sound(`swap-${e}`, (t, n) => this.swapAt(t, n, e));
  }
  swapAt(e, t, n) {
    let s = n === "pink" ? 261.63 : 329.63;
    this.hiss(e, t, 0.6, 0.04, "bandpass", 500, 2400, 0.8, 0.5, 0.25),
      [0, 7, 12].forEach((r, a) =>
        this.tone(e, s * Math.pow(2, r / 12 + 1), t + 0.12 + a * 0.07, 0.9, 0.018, "sine", 0.8, 0.003, a - 1),
      );
  }
  lamp(e) {
    this.sound(`lamp${+e}`, (t, n) => this.lampAt(t, n, e));
  }
  lampAt(e, t, n) {
    this.click(e, t, n ? 0.8 : 0.4, 0.08, 0, 0.8),
      (n ? [523.25, 659.25, 783.99, 1046.5] : [440, 349.23, 261.63, 220]).forEach((r, a) => {
        let o = t + 0.05 + a * 0.065;
        this.tone(
          e,
          r,
          o,
          n ? 1.3 : 1.6,
          n ? 0.03 : 0.04,
          n ? "sine" : "triangle",
          0.6,
          n ? 0.004 : 0.02,
          (a - 1.5) * 0.25,
        ),
          n && this.tone(e, r * 2, o, 0.6, 0.006, "sine", 0.7, 0.003);
      });
  }
  tongue(e) {
    let t = e in TONGUE_VOICES ? e : "en";
    this.sound(`tongue-${t}`, (n, s) => this.tongueAt(n, s, TONGUE_VOICES[t]));
  }
  tongueAt(e, t, n) {
    this.click(e, t, 0.55, 0.05, 0.3, 0.45),
      this.click(e, t + 0.05, 0.85, 0.028, 0.3),
      this.sweep(e, t + 0.03, 0.46, 0.07, 1100, 3400, 0.35, -0.45),
      this.sweep(e, t + 0.36, 0.16, 0.045, 2600, 900, -0.45, -0.55),
      this.mouth(e, t + 0.06, 0.62, n.root / 2, n.vowels),
      n.notes.forEach((s, r) => {
        let a = t + 0.1 + r * 0.058,
          o = n.root * Math.pow(2, s / 12),
          l = 0.35 - r * 0.16;
        this.tone(e, o, a, 1 - r * 0.08, 0.026, "sine", 0.7, 0.003, l),
          this.tone(e, o * 2.76, a, 0.32, 0.004, "sine", 0.8, 0.002, l);
      });
  }
  sweep(e, t, n, s, r, a, o, l) {
    let c = e.ac.createBufferSource();
    c.buffer = e.noise;
    let h = e.ac.createBiquadFilter();
    (h.type = "bandpass"),
      (h.Q.value = 0.8),
      h.frequency.setValueAtTime(r, t),
      h.frequency.exponentialRampToValueAtTime(a, t + n);
    let u = e.ac.createGain();
    u.gain.setValueAtTime(0, t),
      u.gain.linearRampToValueAtTime(s, t + n * 0.35),
      u.gain.exponentialRampToValueAtTime(1e-4, t + n);
    let f = this.voice(e, 0.3);
    if ((c.connect(h).connect(u), e.ac.createStereoPanner)) {
      let d = e.ac.createStereoPanner();
      d.pan.setValueAtTime(o, t), d.pan.linearRampToValueAtTime(l, t + n), u.connect(d).connect(f);
    } else u.connect(f);
    c.start(t, Math.random() * 1.5), c.stop(t + n + 0.05);
  }
  mouth(e, t, n, s, [r, a]) {
    let o = e.ac.createOscillator();
    (o.type = "sawtooth"), o.frequency.setValueAtTime(s, t), o.frequency.linearRampToValueAtTime(s * 1.02, t + n);
    let l = this.voice(e, 0.5);
    l.gain.setValueAtTime(0, t),
      l.gain.linearRampToValueAtTime(MOUTH_GAIN, t + 0.09),
      l.gain.exponentialRampToValueAtTime(1e-4, t + n);
    for (let c = 0; c < 2; c++) {
      let h = e.ac.createBiquadFilter();
      (h.type = "bandpass"),
        (h.Q.value = 5 + c * 4),
        h.frequency.setValueAtTime(r[c], t),
        h.frequency.exponentialRampToValueAtTime(a[c], t + n * 0.7),
        o.connect(h).connect(l);
    }
    o.start(t), o.stop(t + n + 0.05);
  }
  note(e) {
    let t = NOTE_ROOT_HZ * Math.pow(2, NOTE_SCALE_STEPS[e % NOTE_SCALE_STEPS.length] / 12);
    this.sound("note", (n, s) => this.noteAt(n, s, t), t / NOTE_ROOT_HZ);
  }
  noteAt(e, t, n) {
    this.tone(e, n, t, 0.9, 0.028, "sine", 0.6, 0.006), this.tone(e, n * 3, t, 0.25, 0.006, "sine", 0.6, 0.003);
  }
  form(e) {
    this.sound(`form${+e}`, (t, n) => this.formAt(t, n, e));
  }
  formAt(e, t, n) {
    n
      ? [783.99, 1174.66, 1567.98].forEach((s, r) => this.tone(e, s, t + r * 0.08, 0.9, 0.03, "sine", 0.6))
      : this.tone(e, 196, t, 0.35, 0.05, "triangle", 0.2, 0.01);
  }
};
var fullscreenQuadVert = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  horizonGlsl = `
float wob(float a, float t) {
  return 0.42 * sin(3.0 * a + t * 1.3) + 0.3 * sin(5.0 * a - t * 1.7 + 1.0)
       + 0.18 * sin(2.0 * a + t * 0.9 + 2.0) + 0.1 * sin(7.0 * a + t * 2.3 + 4.0);
}
// (p and h.xy px, y down; h.z its radius, h.w its wobble; t its clock):
// 1 deeper in than soft px, 0 past it
float horizonIn(vec2 p, vec4 h, float t, float soft) {
  vec2 d = p - h.xy;
  float Rh = h.z * (1.0 + h.w * wob(atan(d.y, d.x), t));
  return clamp((Rh - length(d)) / soft, 0.0, 1.0);
}
`,
  portalFrag = `
precision highp float;
uniform sampler2D tRibbon;
uniform sampler2D tList;
uniform int   uA;        // outside: the page (0 the ribbon, 1 the list)
uniform int   uB;        // inside the hole: a page, or space (2)
uniform vec2  uRes;      // CSS px
uniform float uTime;
uniform float uOn;       // 0: layer A as it is
uniform vec2  uC;        // centre (px, y down)
uniform float uR;        // horizon radius (px)
uniform float uBlob;     // organic wobble of the horizon (share of the radius)
uniform float uMass;     // Einstein radius as a share of the horizon
uniform float uReach;    // how far out the lensing carries (in radii)
uniform float uSpin;     // swirl at the horizon (rad)
uniform float uWave;     // breathing of the swirl (rad)
uniform float uRipple;   // (round 89) waves running out from it over the page (1: as at rest)
uniform float uChroma;   // colour split of the lensing
uniform float uGlow;     // photon ring and halo
uniform vec3  uTint;     // their colour
uniform float uIris;     // oil-slick colours in the ring
uniform float uZoom;     // inside: the next page seen from closer (<1)
uniform float uShade;    // inside: dark band along the horizon (px)
uniform float uVoidFade; // space shows (0..1)
uniform float uWarp;     // flight speed through the stars (rest ~0.03)
uniform float uFlight;   // how far we have flown (the speed, integrated)
uniform float uQuality;  // 1: four star layers and the nebula's detail; 0: two
uniform float uLight;    // the light page: space is pearl, its specks ink, the ring a dark oil-slick line
uniform vec3  uBg;       // the page
uniform float uNeon;     // the neon palette: 0 cold (teal, cyan, blue, green), 1 pink (magenta, violet, rose)
varying vec2 vUv;

vec2 toUv(vec2 p) { return vec2(p.x / uRes.x, 1.0 - p.y / uRes.y); }

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
}

// NEON: the colours of the stars, the dust and the rim
vec3 pal(float i) {
  vec3 c0 = i < 0.5 ? vec3(0.0, 1.0, 0.78) : i < 1.5 ? vec3(0.05, 0.78, 1.0) : i < 2.5 ? vec3(0.22, 0.42, 1.0) : vec3(0.35, 1.0, 0.42);
  vec3 c1 = i < 0.5 ? vec3(1.0, 0.22, 0.72) : i < 1.5 ? vec3(0.7, 0.3, 1.0) : i < 2.5 ? vec3(1.0, 0.42, 0.55) : vec3(0.45, 0.45, 1.0);
  return mix(c0, c1, uNeon);
}
vec3 neonAt(float x) {
  x = fract(x) * 4.0;
  float i = floor(x);
  return mix(pal(i), pal(mod(i + 1.0, 4.0)), smoothstep(0.0, 1.0, fract(x)));
}

// Stars flying towards you: each layer is a grid of cells, one star per
// cell (or none); a layer's scale shrinks as it comes closer (stars spread
// out from the centre and grow), and it fades in far and out near. Sizes
// are worked in pixels so a star stays a soft round point at any distance.
vec3 starsAt(vec2 q, float s) {
  vec3 c = vec3(0.0);
  float streak = clamp((uWarp - 0.04) * 3.0, 0.0, 3.0);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    if (fi >= 2.0 + 2.0 * uQuality) break;
    float depth = fract(fi * 0.25 + uFlight);
    float scale = mix(16.0, 1.2, depth);
    vec2 uv = q * scale + fi * 17.31;
    vec2 id = floor(uv);
    float n = h21(id + fi * 3.7);
    // (the light page keeps the brighter third of them: fewer, cleaner)
    if (n < 0.5 + 0.2 * uLight) continue;
    vec2 o = vec2(h21(id + 1.3), h21(id + 7.9)) - 0.5;
    vec2 dpx = (fract(uv) - 0.5 - o * 0.8) * s / scale;
    // in flight the star is drawn out along its way from the centre
    vec2 rad = normalize(q + 1e-4);
    float along = dot(dpx, rad);
    dpx += rad * along * (1.0 / (1.0 + streak * depth * 4.0) - 1.0);
    float r = mix(0.55, 1.6, (n - 0.5) * 2.0) * (0.8 + depth * 1.8);
    float d2 = dot(dpx, dpx);
    // a hot core and a neon glow around it
    float core = exp(-d2 / (r * r)) + 0.22 * exp(-d2 / (r * r * 10.0));
    float fade = smoothstep(0.0, 0.3, depth) * smoothstep(1.0, 0.82, depth);
    float tw = 0.65 + 0.35 * sin(uTime * (1.5 + n * 4.0) + n * 40.0);
    float hh = h21(id + 5.1);
    vec3 col = mix(mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.88, 0.74), hh), pal(floor(hh * 4.0)), 0.6 + 0.4 * uLight);
    c += col * core * fade * tw * 1.15;
  }
  return c;
}

// a faint nebula in the light of the ring, drifting
vec3 nebulaAt(vec2 q) {
  vec2 p = q * 2.2 + vec2(uTime * 0.012, -uTime * 0.008);
  float n = vnoise(p) * 0.6 + vnoise(p * 2.1 + 3.7) * 0.3;
  if (uQuality > 0.5) n += vnoise(p * 4.3 - 1.9) * 0.15;
  n = smoothstep(0.34, 0.95, n);
  vec3 tint = mix(neonAt(q.x * 0.6 + q.y * 0.4 + uTime * 0.01), vec3(0.45, 0.4, 0.9), 0.25 + 0.2 * sin(q.x * 3.0 + uTime * 0.05));
  // brighter towards the rim, quiet behind the type in the middle
  return tint * n * 0.3 * smoothstep(0.05, 0.45, length(q));
}

// a streak of light across the dark every few seconds
vec3 shootingAt(vec2 q) {
  float cyc = floor(uTime / 6.5);
  float k = fract(uTime / 6.5) / 0.14;
  if (k > 1.0) return vec3(0.0);
  vec2 a = vec2(h21(vec2(cyc, 1.0)), h21(vec2(cyc, 2.0))) - 0.5;
  vec2 dir = normalize(vec2(h21(vec2(cyc, 3.0)) - 0.5, h21(vec2(cyc, 4.0)) - 0.5) + 1e-3);
  vec2 head = a * 0.8 + dir * (k * 0.9);
  vec2 d = q - head;
  float t = dot(d, -dir);
  float w = length(d + dir * t);
  float tail = smoothstep(0.22, 0.0, t) * step(0.0, t);
  return vec3(0.9, 0.95, 1.0) * exp(-w * w / 1.2e-6) * tail * sin(3.14159 * k);
}

// Particles: fine coloured dust whirling slowly round the centre (faster
// near it, as if drawn in), twinkling; and now and then a four-pointed
// glint that swells and fades. Worked in pixels like the stars.
vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec3 dustAt(vec2 q, float s) {
  vec3 c = vec3(0.0);
  float r = length(q);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    if (fi >= 2.0 + uQuality) break;
    float ang = uTime * (0.04 + 0.025 * fi) + (0.32 + 0.1 * fi) / (r + 0.18) + uFlight * 0.6;
    vec2 w = rot2(q, ang);
    float scale = 20.0 + fi * 13.0;
    vec2 uv = w * scale + fi * 9.17 + vec2(0.0, uTime * 0.03 * (fi + 1.0));
    vec2 id = floor(uv);
    float n = h21(id + fi * 5.3);
    if (n > 0.38 - 0.2 * uLight) continue;
    vec2 o = vec2(h21(id + 2.1), h21(id + 8.3)) - 0.5;
    vec2 dpx = (fract(uv) - 0.5 - o * 0.7) * s / scale;
    float rr = 0.45 + 1.0 * h21(id + 3.3);
    float core = exp(-dot(dpx, dpx) / (rr * rr));
    float hue = h21(id + 4.4);
    vec3 col = pal(floor(hue * 4.0));
    float tw = 0.45 + 0.55 * sin(uTime * (1.6 + n * 9.0) + n * 60.0);
    c += col * core * tw * (0.55 + 0.35 * fi);
  }
  // glints
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float life = fract(uTime * (0.09 + 0.02 * fi) + fi * 0.37);
    float cyc = floor(uTime * (0.09 + 0.02 * fi) + fi * 0.37);
    vec2 pos = (vec2(h21(vec2(fi, cyc)), h21(vec2(cyc, fi + 3.0))) - 0.5) * vec2(1.3, 0.95);
    vec2 d = (q - pos) * s;
    // (round 83) off both its arms, further than 10 px from either, a glint
    // adds less than a tenth of a level of light: not worked out there (it
    // was, all six, for every pixel of space)
    if (min(abs(d.x), abs(d.y)) > 10.0) continue;
    float amp = pow(sin(3.14159 * life), 4.0);
    float g = exp(-dot(d, d) / 5.0) + 0.55 * (exp(-abs(d.x) / 1.1) * exp(-abs(d.y) / 16.0) + exp(-abs(d.y) / 1.1) * exp(-abs(d.x) / 16.0));
    c += mix(vec3(1.0), pal(mod(fi, 4.0)), 0.55) * g * amp * mix(0.9, 0.45, uLight);
  }
  return c;
}


// Space: the stars, the nebula, the dust
vec3 voidAt(vec2 p) {
  float s = min(uRes.x, uRes.y);
  vec2 q = (p - uC) / s;
  // the type of the newsletter and the profile sits in the middle: the
  // stars there are dimmer; on the light page (round 42) the block the type
  // takes (an oval about it) is clear of them, so they never run into a
  // letter, and they stand round it
  float calm = mix(0.45, 1.0, smoothstep(0.08, 0.36, length(q)));
  calm = mix(calm, smoothstep(0.85, 1.25, length(q / vec2(0.31, 0.21))), uLight);
  vec3 c = (starsAt(q, s) * calm + dustAt(q, s) * calm + nebulaAt(q) * (1.0 - 0.7 * uLight) + shootingAt(q)) * uVoidFade;
  if (uLight > 0.5) {
    // the light page: pale pearl space, a little deeper towards the rim;
    // the stars and the dust are drawn in ink (their colours kept, darker),
    // the nebula a faint wash of tint
    float r = length(q);
    vec3 pearl = mix(vec3(0.985, 0.982, 0.975), vec3(0.9, 0.905, 0.925), smoothstep(0.1, 0.75, r));
    pearl += 0.025 * (0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + r * 0.8 + uTime * 0.02)));
    // the stars and the dust as neon on pearl: the colour itself, a little
    // softened, crisp points (round 42: no wide glow round each, it read as
    // coloured smudges over the type)
    float lv = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
    vec3 hue = c / max(max(c.r, max(c.g, c.b)), 1e-3);
    vec3 neonC = mix(hue, vec3(1.0), 0.18);
    c = mix(pearl, neonC, smoothstep(0.1, 0.65, lv) * 0.85);
    c = mix(uBg, c, uVoidFade);
  }
  return c;
}

// a page: the ribbon (0) or the list (1)
// (round 83: space only ever lies inside the hole, src: main; it was worked
// in here as a third kind, and the program carried it four times over, once
// for each look outside)
vec3 page(int id, vec2 p) {
  vec2 uv = clamp(toUv(p), 0.001, 0.999);
  return id == 1 ? texture2D(tList, uv).rgb : texture2D(tRibbon, uv).rgb;
}

${horizonGlsl}

void main() {
  vec2 p = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y);
#ifdef SHUT
  // (round 116) shut (src: Portal shut): the page as it is, and nothing else
  // in the pass (the hole's work, never drawn, cost a computer's every pixel
  // ten times the page's one read: the software GPU, 502 ms against 45, all
  // the while a page lay open)
  gl_FragColor = vec4(page(uA, p), 1.0);
#else
  if (uOn < 0.5) { gl_FragColor = vec4(page(uA, p), 1.0); return; }

  vec2 d = p - uC;
  float L = max(length(d), 1e-3);
  vec2 dir = d / L;
  float ang = atan(d.y, d.x);
  float Rh = uR * (1.0 + uBlob * wob(ang, uTime));
  float e = L - Rh;                       // > 0 outside the horizon

  float inside = clamp(0.5 - e, 0.0, 1.0);
  vec3 A = vec3(0.0);
  vec3 B = vec3(0.0);
  // --- outside: the page, lensed and dragged round
  if (inside < 1.0) {
    float E = Rh * uMass;
    float fall = 1.0 / (1.0 + pow(max(e, 0.0) / (Rh * uReach + 1.0), 2.0));
    float shift = E * E / max(L, Rh) * fall;
    float sw = (uSpin + uWave * sin(uTime * 0.7) + 0.35 * uWave * sin(uTime * 1.9 + 1.0)) * pow(Rh / max(L, Rh), 2.0);
    float cs = cos(sw), sn = sin(sw);
    vec2 rd = vec2(cs * dir.x - sn * dir.y, sn * dir.x + cs * dir.y);
    // (round 89) WAVES: rings running out from the horizon over the page, the
    // page bent by them as water bends what lies under it, dying away with
    // the distance; waves only, nothing lit or shaded
    float ro = max(e, 0.0);
    shift -= uRipple * sin(ro / (Rh * 0.17 + 9.0) * 6.2832 - uTime * 3.4) * exp(-ro / (Rh * 0.85 + 40.0)) * (Rh * 0.024 + 2.0);
    // (the split shows twice as loud on white: half on the light page)
    float ch = uChroma * mix(1.0, 0.5, uLight);
    // (round 110: one read where the split parts them by under a quarter of
    // a pixel: the page far out, and all of it with no split)
    if (abs(shift * ch) < 0.25) A = page(uA, uC + rd * (L - shift));
    else A = vec3(
      page(uA, uC + rd * (L - shift * (1.0 - ch))).r,
      page(uA, uC + rd * (L - shift)).g,
      page(uA, uC + rd * (L - shift * (1.0 + ch))).b
    );
    // the shadow just outside the horizon
    // (on the light page a soft grey, not a pit of black)
    A *= 1.0 - min(uMass, 1.0) * mix(0.8, 0.38, uLight) * exp(-max(e, 0.0) / (Rh * 0.16 + 3.0)) * step(0.5, uR);
  }
  // --- inside: the next page (or space), coming through
  if (inside > 0.0) {
    B = uB == 2 ? voidAt(uC + d * uZoom) : page(uB, uC + d * uZoom);
    B = mix(B * mix(0.0, 0.55, uLight), B, smoothstep(0.0, max(uShade, 0.001), -e));
  }

  vec3 col = mix(A, B, inside);

  // --- the photon ring: a thin line of light on the horizon, streaked and
  // turning, and a faint halo wound into slow spiral arms
  // (round 110: only near it: beyond seven lengths of its widest glow from
  // the horizon all of its light together is under a fifth of one of 256
  // steps; worked out over all of a phone's screen, every frame it is open)
  float reach = 7.0 * (uLight > 0.5 ? Rh * 0.09 + 10.0 : max(Rh * 0.08 + 5.0, Rh * 0.045 + 6.0));
  if (abs(e) >= reach) { gl_FragColor = vec4(col, 1.0); return; }
  float streak = 0.55 + 0.45 * sin(ang * 6.0 - uTime * 2.2 + 2.0 * sin(ang * 3.0 + uTime * 0.9));
  vec3 irid = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + ang * 0.32 + uTime * 0.08));
  // the rim: a neon tube running round in the far side's colours
  vec3 neon = neonAt(ang / 6.2832 * 2.0 + uTime * 0.06);
  vec3 light = mix(mix(uTint, neon, 0.6), irid, uIris * 0.35) * (0.6 + 0.4 * streak);
  float line = exp(-pow(e / 2.0, 2.0));
  // its glow, both sides of the horizon
  float glowR = exp(-abs(e) / (Rh * 0.045 + 6.0));
  float arms = 0.5 + 0.5 * sin(ang * 3.0 + log(max(L, 1.0)) * 7.0 - uTime * 1.4);
  float halo = exp(-max(e, 0.0) / (Rh * 0.08 + 5.0)) * step(0.0, e) * (0.6 + 0.8 * arms);
  if (uLight > 0.5) {
    // on white light shows as colour: the rim a saturated neon line with a
    // thin bright core, its glow a tint breathing out round it, wound into
    // the arms
    // (lighter and wider than before: neon light, not a dark line)
    float glowW = exp(-abs(e) / (Rh * 0.09 + 10.0));
    col = mix(col, mix(neon, vec3(1.0), 0.25), clamp(glowW * 0.4 * uGlow, 0.0, 1.0));
    col = mix(col, neon, clamp(glowR * 0.42 * uGlow, 0.0, 1.0));
    col = mix(col, neon * (0.9 + 0.1 * streak), clamp(line * uGlow, 0.0, 1.0));
    col = mix(col, vec3(1.0), clamp(exp(-pow(e / 0.8, 2.0)) * 0.6 * uGlow, 0.0, 1.0));
    col = mix(col, mix(neon, vec3(1.0), 0.3), clamp(halo * 0.22 * streak * uGlow, 0.0, 1.0));
  } else {
    col += light * uGlow * (line * 1.5 + halo * 0.3 * streak) + neon * uGlow * glowR * 0.45;
  }
  gl_FragColor = vec4(col, 1.0);
#endif
}
`,
  PORTAL_TINTS = {
    cold: [0.86, 0.9, 1],
    pink: [1, 0.62, 0.74],
  },
  makePortalState = () => ({
    on: 0,
    a: 0,
    b: 2,
    c: [0, 0],
    r: 0,
    blob: 0,
    mass: 0,
    reach: 1.4,
    spin: 0,
    wave: 0,
    ripple: 0,
    chroma: 0.06,
    glow: 0,
    tint: PORTAL_TINTS.cold,
    iris: 0.6,
    zoom: 1,
    shade: 0,
    voidFade: 1,
    warp: 0.03,
  }),
  PortalPass = class {
    constructor(e, t) {
      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.s = makePortalState();
      this.flight = 0;
      this.lastTime = 0;
      this.u = {
        tRibbon: {
          value: e,
        },
        tList: {
          value: t,
        },
        uA: {
          value: 0,
        },
        uB: {
          value: 2,
        },
        uRes: {
          value: new THREE.Vector2(1, 1),
        },
        uTime: {
          value: 0,
        },
        uOn: {
          value: 0,
        },
        uC: {
          value: new THREE.Vector2(),
        },
        uR: {
          value: 0,
        },
        uBlob: {
          value: 0,
        },
        uMass: {
          value: 0,
        },
        uReach: {
          value: 1.4,
        },
        uSpin: {
          value: 0,
        },
        uWave: {
          value: 0,
        },
        uRipple: {
          value: 0,
        },
        uChroma: {
          value: 0.06,
        },
        uGlow: {
          value: 0,
        },
        uTint: {
          value: new THREE.Vector3(1, 1, 1),
        },
        uIris: {
          value: 0.6,
        },
        uZoom: {
          value: 1,
        },
        uShade: {
          value: 0,
        },
        uVoidFade: {
          value: 1,
        },
        uWarp: {
          value: 0.03,
        },
        uFlight: {
          value: 0,
        },
        uQuality: {
          value: 1,
        },
        uLight: {
          value: 0,
        },
        uBg: {
          value: new THREE.Vector3(),
        },
        uNeon: {
          value: 0,
        },
      };
      let n = (s = {}) =>
        new THREE.ShaderMaterial({
          vertexShader: fullscreenQuadVert,
          fragmentShader: portalFrag,
          uniforms: this.u,
          defines: s,
          depthTest: !1,
          depthWrite: !1,
        });
      (this.open = n()),
        (this.shut = n({
          SHUT: "",
        })),
        (this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.shut)),
        (this.quad.frustumCulled = !1),
        this.scene.add(this.quad);
    }
    get materials() {
      return [this.open, this.shut];
    }
    setTheme(e, t) {
      (this.u.uLight.value = t), this.u.uBg.value.set(e[0], e[1], e[2]);
    }
    render(e, t, n, s, r = null, a = Math.fround(this.s.on) >= 0.5) {
      let o = this.s,
        l = this.u;
      (this.flight = (this.flight + o.warp * Math.min(Math.max(s - this.lastTime, 0), 0.1)) % 1e3),
        (this.lastTime = s),
        (l.uFlight.value = this.flight),
        l.uRes.value.set(t, n),
        (l.uTime.value = s),
        (l.uOn.value = o.on),
        (l.uA.value = o.a),
        (l.uB.value = o.b),
        l.uC.value.set(o.c[0], o.c[1]),
        (l.uR.value = o.r),
        (l.uBlob.value = o.blob),
        (l.uMass.value = o.mass),
        (l.uReach.value = o.reach),
        (l.uSpin.value = o.spin),
        (l.uWave.value = o.wave),
        (l.uRipple.value = o.ripple),
        (l.uChroma.value = o.chroma),
        (l.uGlow.value = o.glow),
        l.uTint.value.set(...o.tint),
        (l.uNeon.value = Math.min(1, Math.max(0, (0.9 - o.tint[1]) / 0.28))),
        (l.uIris.value = o.iris),
        (l.uZoom.value = o.zoom),
        (l.uShade.value = o.shade),
        (l.uVoidFade.value = o.voidFade),
        (l.uWarp.value = o.warp),
        (this.quad.material = a ? this.open : this.shut),
        e.setRenderTarget(r),
        e.render(this.scene, this.camera);
    }
  };
