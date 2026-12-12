// The early part of the program: imported first, so it runs before three.js and GSAP, as on the live page.
// It matters for the beta: its probe wraps requestAnimationFrame and the timers here, and GSAP keeps the
// requestAnimationFrame it finds when it wakes its ticker while loading. The names the rest uses are exported at the end.
function blackBox(i, e) {
  let t = performance.now(),
    n = [],
    s = [],
    r = {},
    a = (g) => {
      s.push(`${Math.round(performance.now() - t)} ${g}`), s.length > 16 && s.shift();
    },
    o = new Map(),
    l = new Map(),
    c = "-",
    h = 0,
    u = (g) => {
      n.push(`${Math.round(performance.now() - t)} ${g}`), n.length > 30 && n.shift();
    },
    f = i,
    d = (g, p) => {
      let v = f[g];
      typeof v == "function" && (f[g] = (..._) => (p(_), v.apply(i, _)));
    },
    m = (g) => {
      let p = g;
      return p
        ? `${p.constructor?.name ?? "?"} ${p.videoWidth ?? p.width ?? "?"}x${p.videoHeight ?? p.height ?? "?"}`
        : "none";
    };
  d("shaderSource", (g) =>
    o.set(g[0], /#define SHADER_NAME (\S+)/.exec(String(g[1]))?.[1] ?? `${String(g[1]).length}ch`),
  ),
    d("compileShader", (g) => u(`compile ${o.get(g[0])}`)),
    d("attachShader", (g) => l.set(g[0], [l.get(g[0]), o.get(g[1])].filter(Boolean).join("+"))),
    d("linkProgram", (g) => u(`link ${l.get(g[0])}`)),
    d("useProgram", (g) => void (c = l.get(g[0]) ?? "?")),
    d("drawArrays", () => void h++),
    d("drawElements", () => void h++),
    d("texStorage2D", (g) => u(`texStorage ${g[3]}x${g[4]} f${g[2]}`)),
    d("texImage2D", (g) => u(`texImage ${g.length > 6 ? `${g[3]}x${g[4]}` : m(g[5])}`)),
    d("renderbufferStorageMultisample", (g) => u(`msaa ${g[1]} ${g[3]}x${g[4]}`)),
    d("renderbufferStorage", (g) => u(`renderbuffer ${g[2]}x${g[3]}`)),
    d("readPixels", (g) => u(`readPixels ${g[2]}x${g[3]}`));
  for (let g of [
    "texSubImage2D",
    "blitFramebuffer",
    "bufferData",
    "fenceSync",
    "clientWaitSync",
    "getBufferSubData",
    "copyTexSubImage2D",
  ])
    d(g, (p) => {
      (r[g] = (r[g] ?? 0) + 1),
        a(
          g === "texSubImage2D"
            ? `texSub ${p.length > 7 ? `${p[4]}x${p[5]}` : m(p[6])}`
            : g === "blitFramebuffer"
              ? `blit ${p[2]}x${p[3]}`
              : g,
        );
    });
  return {
    mark(g) {
      u(`step ${g} err ${i.getError()}`);
    },
    dump: () =>
      `${e} || ${n.join(" | ")} || each frame: ${s.join(" | ")} || ${JSON.stringify(r)} || last drawn with ${c}, ${h} draws`,
  };
}
var clamp01 = (i) => Math.min(1, Math.max(0, i)),
  clamp = (i, e, t) => Math.min(t, Math.max(e, i)),
  mix = (i, e, t) => i + (e - i) * t,
  ramp = (i, e, t) => clamp01((i - e) / t),
  easeOutExpo = (i) => (i >= 1 ? 1 : 1 - Math.pow(2, -10 * i)),
  easeOutCubic = (i) => 1 - (1 - i) ** 3,
  smooth = (i) => i * i * (3 - 2 * i),
  smoothBetween = (i, e, t) => smooth(clamp01((t - i) / (e - i))),
  wobble = (i, e = 5, t = 16) => (i <= 0 || i >= 1 ? 0 : Math.exp(-e * i) * Math.sin(t * i));
function bezier(i, e, t, n) {
  let s = 3 * i - 3 * t + 1,
    r = 3 * t - 6 * i,
    a = 3 * i,
    o = 3 * e - 3 * n + 1,
    l = 3 * n - 6 * e,
    c = 3 * e,
    h = (f) => ((s * f + r) * f + a) * f,
    u = (f) => (3 * s * f + 2 * r) * f + a;
  return (f) => {
    if (f <= 0) return 0;
    if (f >= 1) return 1;
    let d = f;
    for (let m = 0; m < 6; m++) {
      let g = u(d);
      if (Math.abs(g) < 1e-6) break;
      d -= (h(d) - f) / g;
    }
    return (d = clamp01(d)), ((o * d + l) * d + c) * d;
  };
}
var easeInOut = bezier(0.76, 0, 0.24, 1),
  easeOpen = bezier(0.2, 0, 0.25, 1),
  easeClose = bezier(0.5, 0, 0.2, 1),
  easeOpenUpright = bezier(0.36, 0.04, 0.2, 1),
  damp = (i, e) => 1 - Math.exp(-i * e),
  REDUCED = typeof window < "u" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  COARSE = typeof window < "u" && window.matchMedia("(pointer: coarse)").matches,
  CHROMIUM_DESK = typeof window < "u" && !COARSE && /Chrome\//.test(navigator.userAgent);
// ---- beta only (left out of the main build): the visit report — each visit's late frames, notes and errors,
// written to the beta artifact's database (collection "visits")
var REPORT_CAPS = {
    notes: 300,
    errors: 60,
  },
  REPORT_FLUSH_S = 20,
  VisitReport = class {
    constructor(e) {
      this.build = e;
      this.notes = [];
      this.errors = [];
      this.counts = {};
      this.doc = null;
      this.starting = null;
      this.gpu = "";
      this.dirty = !1;
      this.writing = null;
      this.last = -1;
      this.t0 = performance.now();
      this.id = `${new Date().toISOString().replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
      window.addEventListener("error", (t) =>
        this.error(`${t.message} @ ${(t.filename || "").split("/").pop()}:${t.lineno}`),
      ),
        window.addEventListener("unhandledrejection", (t) =>
          this.error(`unhandled: ${String(t.reason?.message ?? t.reason)}`),
        );
      for (let t of ["error", "warn"]) {
        let n = console[t].bind(console);
        console[t] = (...s) => {
          this.error(
            `console.${t}: ${s
              .map((r) => (r instanceof Error ? r.message : String(r)))
              .join(" ")
              .slice(0, 1200)}`,
          ),
            n(...s);
        };
      }
      document.addEventListener("visibilitychange", () => document.hidden && this.flush()),
        window.addEventListener("pagehide", () => this.flush()),
        setInterval(() => this.flush(), REPORT_FLUSH_S * 1e3);
    }
    start() {
      return this.starting ?? (this.starting = this.begin());
    }
    async begin() {
      let e = window.claude;
      if (!e?.use) return;
      let t = await e.use("user");
      if (!t || !(await t.canEdit())) return;
      let n = await e.use("permissions");
      n && (await n.state("db")) === "prompt" && (await n.request(["db"]));
      let s = await e.use("db");
      s && ((this.doc = s.collection("visits").doc(this.id)), (this.dirty = !0), this.flush());
    }
    frame(e, t, n = 0) {
      var l;
      let s = this.last < 0 ? 0 : e - this.last;
      if (((this.last = e), s <= 0 || s > 4)) return;
      let r = t(),
        a =
          (l = this.counts)[r] ??
          (l[r] = {
            frames: 0,
            over33: 0,
            over50: 0,
            over100: 0,
            worst: 0,
          }),
        o = Math.max(0, s - n) * 1e3;
      a.frames++,
        o > 33 && a.over33++,
        o > 50 && a.over50++,
        o > 100 && a.over100++,
        o > a.worst && (a.worst = Math.round(o)),
        o >= 0.1 * 1e3 && this.note("late", o, r);
    }
    note(e, t, n = "") {
      this.notes.length < REPORT_CAPS.notes &&
        this.notes.push([Math.round(performance.now() - this.t0), e, Math.round(t), n]),
        (this.dirty = !0);
    }
    error(e) {
      this.errors.length < REPORT_CAPS.errors &&
        this.errors.push(`${Math.round((performance.now() - this.t0) / 1e3)} s: ${e.slice(0, 1200)}`),
        (this.dirty = !0);
    }
    async flushNow() {
      this.writing && (await this.writing.catch(() => {})),
        (this.dirty = !0),
        this.flush(),
        this.writing && (await this.writing.catch(() => {}));
    }
    flush() {
      if (!this.doc || !this.dirty || this.writing) return;
      this.dirty = !1;
      let e = this.doc;
      this.writing = e
        .set({
          build: this.build,
          at: new Date(Date.now() - (performance.now() - this.t0)).toISOString(),
          seconds: Math.round((performance.now() - this.t0) / 1e3),
          device: {
            ua: navigator.userAgent,
            gpu: this.gpu,
            w: innerWidth,
            h: innerHeight,
            dpr: devicePixelRatio,
            touch: matchMedia("(pointer: coarse)").matches,
          },
          counts: this.counts,
          notes: this.notes,
          errors: this.errors,
        })
        .catch(() => {
          this.doc = null;
        })
        .finally(() => {
          this.writing = null;
        });
    }
  };
// ---- beta only: what the frame probe counts between two frames (ms in rAF callbacks, events, timers; the worst event)
var probeRafMs = 0,
  probeEventMs = 0,
  probeTimerMs = 0,
  probeWorstEventMs = 0,
  probeWorstEvent = "";
var rafBound = window.requestAnimationFrame.bind(window),
  setTimerBound = window.setTimeout.bind(window),
  setIntervalBound = window.setInterval.bind(window);
// ---- beta only: the frame probe (the strip of frame bars at the top left, its notes, the bench)
var eventLabel = (i) => {
  let e = i.currentTarget,
    t =
      e && "id" in e
        ? e.id
          ? `#${e.id}`
          : typeof e.className == "string" && e.className
            ? `.${e.className.split(" ")[0]}`
            : e.nodeName.toLowerCase()
        : "window";
  return `${i.type} ${t}`;
};
if (__BETA__) {
  window.requestAnimationFrame = (r) =>
    rafBound((a) => {
      let o = performance.now();
      try {
        r(a);
      } finally {
        probeRafMs += performance.now() - o;
      }
    });
  let i = (r) =>
    typeof r == "function"
      ? function (...a) {
          let o = performance.now();
          try {
            return r.apply(this, a);
          } finally {
            probeTimerMs += performance.now() - o;
          }
        }
      : r;
  if (
    ((window.setTimeout = (r, a, ...o) => setTimerBound(i(r), a, ...o)),
    (window.setInterval = (r, a, ...o) => setIntervalBound(i(r), a, ...o)),
    "requestIdleCallback" in window)
  ) {
    let r = window.requestIdleCallback.bind(window);
    window.requestIdleCallback = (a, o) => r(i(a), o);
  }
  let e = EventTarget.prototype.addEventListener,
    t = EventTarget.prototype.removeEventListener,
    n = new WeakMap(),
    s = (r) => {
      if (typeof r != "function") return r;
      let a = n.get(r);
      return (
        a ||
          ((a = function (o) {
            let l = performance.now();
            try {
              return r.call(this, o);
            } finally {
              let c = performance.now() - l;
              (probeEventMs += c),
                c > probeWorstEventMs && ((probeWorstEventMs = c), (probeWorstEvent = eventLabel(o)));
            }
          }),
          n.set(r, a)),
        a
      );
    };
  (EventTarget.prototype.addEventListener = function (r, a, o) {
    return e.call(this, r, s(a), o);
  }),
    (EventTarget.prototype.removeEventListener = function (r, a, o) {
      return t.call(this, r, (typeof a == "function" && n.get(a)) || a, o);
    });
}
function makeFrameProbe(i, e, t, n) {
  let s = !1,
    r = [],
    a = [],
    o = 1 / 60,
    l = -1,
    c = (he) => {
      if (s) return void (l = -1);
      if (l >= 0) {
        let Ie = (he - l) / 1e3;
        Ie < o * 1.3 ? (o += (Ie - o) * 0.02) : !t() && Ie < o * 1.8 && (o *= 1.001);
      }
      (l = he), rafBound(c);
    };
  rafBound(c);
  let h = 0,
    u = 0,
    f = "",
    d = i(),
    m = e(),
    g = [],
    p = [],
    v = 0,
    _ = 0,
    T = () => {
      if (s) return void (v = 0);
      let he = performance.now();
      v && (_ = Math.max(_, he - v)), (v = he + 8), setTimerBound(T, 8);
    };
  T();
  let y = WebGL2RenderingContext.prototype;
  for (let he of ["texImage2D", "texSubImage2D"]) {
    let Ie = y[he];
    y[he] = function (...Ne) {
      let Y = Ne[Ne.length - 1];
      return (
        Y && typeof Y == "object" && "width" in Y && Y.width
          ? (h += (Y.width || 0) * (Y.height || 0))
          : Ne.length >= 9 && (h += Ne[3] * Ne[4]),
        Ie.apply(this, Ne)
      );
    };
  }
  let b = y.linkProgram;
  y.linkProgram = function (...he) {
    return u++, b.apply(this, he);
  };
  let w = document.createElement("canvas");
  w.id = "probe";
  let M = 236,
    x = 140,
    E = Math.min(window.devicePixelRatio || 1, 2);
  (w.width = M * E),
    (w.height = x * E),
    Object.assign(w.style, {
      position: "fixed",
      left: "8px",
      top: "44px",
      width: `${M}px`,
      height: `${x}px`,
      zIndex: "60",
      pointerEvents: "none",
      borderRadius: "8px",
    }),
    document.body.appendChild(w);
  let R = w.getContext("2d");
  R.scale(E, E);
  let I = -1,
    L = 1,
    D = -1,
    F = 0,
    N = -1,
    B = 0,
    H = !1,
    J = performance.now(),
    C = (he, Ie, Ne = 0) => {
      let Y = -1;
      if (s) return Y;
      let j = performance.now();
      if (Ne && !(D >= 0 && j - D < o * (Ne - 1 + 0.85) * 1e3)) return Y;
      if ((Ne && (F = Ne), (H = Ne > 0 || B > 0), I >= 0)) {
        let de = Ne ? o : B ? Math.max(0, (D - N) / 1e3 - B * o) : (j - I) / 1e3,
          Le = t(),
          Ae = o * Math.max(he, L) * (Le && !H ? 2 : 1),
          rt = e(),
          Be = i();
        Be !== d && (f = `res ${d.toFixed(2)}\u2192${Be.toFixed(2)}`);
        let Je = n(),
          nt = Je && (h > 0 || u > 0 || rt > m),
          Rt = {
            t: (j - J) / 1e3,
            gap: de,
            beat: Ae,
            js: probeRafMs,
            ev: probeEventMs,
            tm: probeTimerMs,
            who: probeWorstEvent,
            main: Le ? -1 : Math.min(_, de * 1e3),
            px: Math.max(0, rt - m),
            tex: h,
            prog: u,
            held: Le,
            filled: H,
            veil: Je,
            load: nt,
            still: Ie,
            note: [f, ...p].filter(Boolean).join(" "),
          };
        (Y = Rt.main),
          (m = rt),
          (d = Be),
          r.push(Rt),
          r.length > 180 && r.shift(),
          !nt && !Ie && de > Ae * 1.6 && de < 1 && (a.push(Rt), a.length > 40 && a.shift());
      }
      return (
        (L = he),
        (probeRafMs = 0),
        (probeEventMs = 0),
        (probeTimerMs = 0),
        (p = []),
        (probeWorstEventMs = 0),
        (probeWorstEvent = ""),
        (_ = 0),
        (h = 0),
        (u = 0),
        (f = ""),
        (I = j),
        Y
      );
    },
    V = () => {
      (N = D), (B = F), (D = performance.now()), (F = 0);
    },
    $ = (he) => (he >= 1e6 ? `${(he / 1e6).toFixed(1)}M` : he >= 1e3 ? `${Math.round(he / 1e3)}k` : `${he}`),
    ae = () => {
      R.clearRect(0, 0, M, x), (R.fillStyle = "rgba(10,10,10,0.82)"), R.fillRect(0, 0, M, x);
      let he = r.length,
        Ie = M / 180;
      for (let Be = 0; Be < he; Be++) {
        let Je = r[Be],
          nt = Je.gap / Je.beat;
        R.fillStyle = Je.load
          ? "#6e6e6e"
          : Je.still
            ? "#1f7a4d"
            : Je.held && !Je.filled && nt < 1.6
              ? "#5b8cff"
              : nt < 1.3
                ? "#3ddc84"
                : nt < 2.5
                  ? "#ffb84d"
                  : "#ff4d6a";
        let Rt = Math.min(34, nt * 10);
        R.fillRect(Be * Ie, 40 - Rt, Math.max(1, Ie - 0.3), Rt);
      }
      (R.fillStyle = "rgba(255,255,255,0.25)"), R.fillRect(0, 30, M, 0.5);
      let Ne = he ? r[he - 1] : null,
        Y = a.filter((Be) => Ne && Be.t > Ne.t - 10);
      (R.fillStyle = "#fff"), (R.font = "600 9px ui-monospace, Menlo, monospace");
      let j = r.filter((Be) => !Be.load),
        de = j.length ? j.length / j.reduce((Be, Je) => Be + Je.gap, 0) : 0,
        Le = Math.round(1 / o),
        Ae = Ne && Ne.beat > o * 1.5 ? " every 2nd" : "";
      if (
        (R.fillText(`${de.toFixed(0)} fps  screen ${Le} Hz${Ae}  res ${i().toFixed(2)}`, 4, 52),
        (R.font = "500 8.5px ui-monospace, Menlo, monospace"),
        (R.fillStyle = "#bbb"),
        R.fillText(`stumbles in 10 s: ${Y.length}   t ${Ne ? Ne.t.toFixed(0) : 0} s`, 4, 62),
        Ne?.veil
          ? ((R.fillStyle = "#bbb"), R.fillText("loading: grey = a picture, type, shader", 4, 134))
          : Ne?.held &&
            ((R.fillStyle = "#9db8ff"),
            R.fillText(
              Ne.filled ? "held by Safari: the site draws between" : "Safari in a window: 30 fps till a tap",
              4,
              134,
            )),
        g.length)
      ) {
        (R.fillStyle = "#9ad0ff"), g.slice(0, 7).forEach((Be, Je) => R.fillText(Be, 4, 74 + Je * 9));
        return;
      }
      a.slice(-6)
        .reverse()
        .forEach((Be, Je) => {
          let nt = [
            `${Be.t.toFixed(1)}s`,
            `${Math.round(Be.gap * 1e3)}ms`,
            `js ${Be.js.toFixed(0)}`,
            `main ${Be.main < 0 ? "-" : Be.main.toFixed(0)}`,
          ];
          Be.ev >= 1 && nt.push(`ev ${Be.ev.toFixed(0)} ${Be.who}`),
            Be.tm >= 1 && nt.push(`tm ${Be.tm.toFixed(0)}`),
            Be.tex && nt.push(`gpu ${$(Be.tex)}`),
            Be.px && nt.push(`type ${$(Be.px)}`),
            Be.prog && nt.push(`prog ${Be.prog}`),
            Be.note && nt.push(Be.note),
            (R.fillStyle = Be.gap / Be.beat < 2.5 ? "#ffd59a" : "#ff9aa9"),
            R.fillText(nt.join(" "), 4, 74 + Je * 9);
        });
    },
    le = setIntervalBound(ae, 250);
  return {
    drawn: C,
    raf: V,
    pause(he) {
      if (he !== s) {
        if (((s = he), s)) return clearInterval(le);
        (r.length = 0), (a.length = 0), (I = -1), T(), rafBound(c), (le = setIntervalBound(ae, 250));
      }
    },
    mark: (he) => void p.push(he),
    note: (he) => void (g = he),
  };
}
export { CHROMIUM_DESK, COARSE, REDUCED, VisitReport, blackBox, clamp, clamp01, damp, easeClose, easeInOut, easeOpen, easeOpenUpright, easeOutCubic, easeOutExpo, makeFrameProbe, mix, ramp, smooth, smoothBetween, wobble };
