/**
 * PART 6. Veil orb (loader band/ring) class and its shader; theme storage helpers; ink reveal map (text rising from below); renderer creation, pixel-ratio budget, GL-loss and film-sparing recovery with reload; render targets, warm-up of all programs, sheet/ink slots and pre-printed page cache; sheet buttons reveal; theme state, theme wipe, theme icon and switch; language switch; sound button bars.
 */
var flipTimelines = new WeakMap();
function setFlipLabel(i, e) {
  i.setAttribute("aria-label", e);
  let t = i.querySelector(".flip");
  if (!t) {
    (i.textContent = ""),
      (t = document.createElement("span")),
      (t.className = "flip"),
      t.setAttribute("aria-hidden", "true"),
      (t.textContent = e),
      i.appendChild(t),
      (i.dataset.word = e);
    return;
  }
  if (i.dataset.word === e) return;
  if (((i.dataset.word = e), flipTimelines.get(i)?.kill(), REDUCED)) {
    (t.textContent = e),
      gsap.set(t, {
        scaleY: 1,
      });
    return;
  }
  let n = t;
  flipTimelines.set(
    i,
    gsap
      .timeline()
      .to(n, {
        scaleY: 0,
        duration: 0.11,
        ease: "hc.in",
      })
      .call(() => void (n.textContent = i.dataset.word ?? e))
      .to(n, {
        scaleY: 1,
        duration: 0.26,
        ease: "hc.out",
      }),
  );
}
// ---- beta only: the BETA toolbar (variants the owner can switch)
function betaPanel(i) {
  let e = document.createElement("div");
  (e.id = "beta"), e.setAttribute("role", "toolbar"), e.setAttribute("aria-label", "Beta variants");
  let t = document.createElement("span");
  (t.className = "beta-tag"), (t.textContent = "BETA"), e.appendChild(t);
  for (let [n, s] of Object.entries(i)) {
    let r = document.createElement("div");
    r.className = "beta-group";
    let a = document.createElement("span");
    (a.className = "beta-name"), (a.textContent = s.label), r.appendChild(a);
    let o = s.kept !== !1,
      l = s.initial;
    try {
      o ? (l = localStorage.getItem(`holm-beta-${n}`) ?? s.initial) : localStorage.removeItem(`holm-beta-${n}`);
    } catch {}
    let c = [],
      h = (u, f = !0) => {
        f && s.set(u), c.forEach((d) => d.setAttribute("aria-pressed", String(d.dataset.v === u)));
        try {
          o && localStorage.setItem(`holm-beta-${n}`, u);
        } catch {}
      };
    for (let [u, f] of s.values) {
      let d = document.createElement("button");
      (d.type = "button"),
        (d.dataset.v = u),
        (d.textContent = f),
        d.addEventListener("click", () => h(u)),
        r.appendChild(d),
        c.push(d);
    }
    e.appendChild(r), h(s.values.some(([u]) => u === l) ? l : s.initial, o);
  }
  document.body.appendChild(e);
}
var ORB_RISE_TIME = 0.9,
  ORB_RADIUS_PER_MIN_SIDE = 0.12,
  ORB_RADIUS_MIN = 44,
  ORB_RADIUS_MAX = 72,
  ORB_CANVAS_PER_RADIUS = 5,
  orbQuadVert = `
attribute vec2 aQ;
void main() {
  gl_Position = vec4(aQ, 0.0, 1.0);
}
`,
  orbBandSheetFrag =
    `
precision highp float;
uniform vec2 uC;       // its middle (the canvas's px, y up)
uniform float uR;      // the band's radius at rest (px)
uniform float uHalf;   // half the square (px)
uniform vec3 uBg;      // the sheet
uniform float uLight;  // 1: the light page; 0: the dark
uniform float uRad;    // where the band is now (its radius at rest 1)
uniform float uBlow;   // how blown up it is (1: at rest)
uniform float uAmp;    // how high it all stands (0: a flat sheet)
uniform float uFade;   // all of it (going)
uniform vec2 uHole;    // the opening in its middle (px; 0: none), and what is left inside it
` +
    bandAtGlsl +
    softReliefFinishGlsl +
    ripplesGlsl +
    `
// the sheet at p (the band's radius at rest 1): x its height, yz its slope
// (worked out with it, not read again a pixel to each side: four times the
// work)
vec3 sheet(vec2 p) {
  float r = length(p);
  float a = atan(p.y, p.x);
  vec2 rd = p / max(r, 1e-4);
  vec2 tg = vec2(-rd.y, rd.x);
  vec4 B = bandAt(a);
  // (its height along it, from below the sheet to well above; its line bent
  // out and in; fatter where it swells)
  // (round 114, the owner's word: on the dark page its dents too deep and too
  // sharp, not running into its swells) where it sinks below the sheet, on
  // the dark page, not as deep (its depth eased off towards a floor: v as it
  // is above the sheet, below it v / (1 - v / DENT)) and broader the deeper
  // it sinks, not narrower as a swell narrows going down: a sloping hollow,
  // its sides as soft as a swell's
  float v = 0.4 + B.x;
  float sink = uLight < 0.5 ? min(v, 0.0) : 0.0;
  float ease = 1.0 - sink / ${glslFloat(DENT_FLOOR_DEPTH)};
  float A = ${glslFloat(BAND_HEIGHT)} * v / ease * uBlow;
  float dA = ${glslFloat(BAND_HEIGHT)} * B.y / (ease * ease) * uBlow;
  float rs = min(uRad, 1.0);
  float r0 = uRad + rs * B.z;
  float dr0 = rs * B.w;
  float w0 = 0.19 * (0.6 + 0.4 * uBlow) * (0.4 + 0.6 * rs);
  // (broader from where it goes below the sheet: no kink in the sheet for it,
  // its height nought there)
  float w = w0 * (1.0 + 0.35 * B.x - ${glslFloat(DENT_BROADEN)} * sink);
  float dw = w0 * (0.35 - (sink < 0.0 ? ${glslFloat(DENT_BROADEN)} : 0.0)) * B.y;
  float x = (r - r0) / w;
  float e = exp(-x * x);
  // (and the sheet about it drawn with it, broadly, outwards only: up about
  // a swell, down about a sag; inside, the middle stays flat)
  float sk = x > 0.0 ? 2.6 : 1.0;
  float x2 = x / sk;
  float e2 = 0.3 * exp(-x2 * x2);
  float h = A * (e + e2);
  float de = e * (-2.0 * x) + e2 * (-2.0 * x2 / sk);
  float dhda = dA * (e + e2) - A * de * (dr0 + x * dw) / w;
  // (none of it at the very middle, where the angle's ways meet)
  float c = r * r / (r * r + 0.05);
  float dc = 0.1 * r / ((r * r + 0.05) * (r * r + 0.05));
  vec3 S = vec3(c * h, rd * (c * A * de / w + dc * h) + tg * c * dhda / max(r, 1e-3));
  // (round 100) and its own impulses running out over it beyond the band
  // (coming out from under its swell; gone softly at the square's reach)
  S += ripples(p, uRad) * c * smoothstep(uRad - 0.05, uRad + 0.35, r) * (1.0 - smoothstep(uRad + 1.5, uRad + 1.95, r));
  return S * uAmp;
}
void main() {
  vec2 px = gl_FragCoord.xy - uC;
  vec2 p = px / uR;
  // (far out from the band, and well inside it, the sheet lies flat:
  // nothing drawn)
  float lp = length(p);
  if (lp > uRad + 1.95 || lp < uRad - 0.65) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 s = sheet(p);
  vec3 n = normalize(vec3(-s.yz, 1.0));
  // its finish, src/band.ts: (round 105) soft relief, no colours; (round
  // 114) its shade on the dark page eased
  vec3 T = sheetFinish(uBg, n, uLight);
  // (a little noise against banding in its soft shading)
  T += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  T = clamp(T, 0.0, 1.0);
  // onto the page: the least cover that gives this colour over it (the
  // sheet itself left clear: the veil's own shows through, and the site,
  // as it opens)
  vec3 up = max(T - uBg, 0.0) / max(1.0 - uBg, 0.004);
  vec3 dn = max(uBg - T, 0.0) / max(uBg, 0.004);
  float al = clamp(max(max(max(up.r, up.g), up.b), max(max(dn.r, dn.g), dn.b)), 0.0, 1.0);
  // (the opening in its middle, its edge a little soft; what was in it not
  // gone at once; and nothing reaching the square's edge)
  float m = uFade * (1.0 - smoothstep(0.82, 0.98, length(px) / uHalf));
  if (uHole.x > 0.0) m *= mix(uHole.y, 1.0, smoothstep(uHole.x, uHole.x + 0.25 * uR, length(px)));
  gl_FragColor = vec4(T - uBg * (1.0 - al), al) * m;
}
`,
  VeilOrb = class {
    constructor(e, t, n) {
      this.band = n;
      this.bg = [0, 0, 0];
      this.prog = null;
      this.u = {};
      this.W = 1;
      this.H = 1;
      this.R = ORB_RADIUS_MIN;
      this.k = 1;
      this.t = 0;
      this.rode = -1;
      this.done = !1;
      (this.el = e), (this.light = t);
      let s = e.getContext("webgl", {
        alpha: !0,
        premultipliedAlpha: !0,
        antialias: !1,
        depth: !1,
        stencil: !1,
      });
      if (((this.gl = s), !s)) {
        this.done = !0;
        return;
      }
      e.addEventListener("webglcontextlost", (l) => {
        l.preventDefault(), (this.done = !0);
      });
      let r = getComputedStyle(e.parentElement ?? e).backgroundColor.match(/[\d.]+/g) ?? ["0", "0", "0"];
      this.bg = r.slice(0, 3).map((l) => parseFloat(l) / 255);
      let a = s.createProgram();
      for (let [l, c] of [
        [s.VERTEX_SHADER, orbQuadVert],
        [s.FRAGMENT_SHADER, orbBandSheetFrag],
      ]) {
        let h = s.createShader(l);
        s.shaderSource(h, c), s.compileShader(h), s.attachShader(a, h);
      }
      s.linkProgram(a), (this.prog = a);
      for (let l of [
        "uC",
        "uR",
        "uHalf",
        "uBg",
        "uLight",
        "uBH",
        "uBL",
        "uRad",
        "uBlow",
        "uAmp",
        "uFade",
        "uHole",
        "uImp",
      ])
        this.u[l] = s.getUniformLocation(a, l);
      s.bindBuffer(s.ARRAY_BUFFER, s.createBuffer()),
        s.bufferData(s.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), s.STATIC_DRAW);
      let o = s.getAttribLocation(a, "aQ");
      s.enableVertexAttribArray(o), s.vertexAttribPointer(o, 2, s.FLOAT, !1, 0, 0);
    }
    resize(e, t) {
      if (!this.gl || this.done) return;
      (this.W = e),
        (this.H = t),
        (this.R = Math.round(
          Math.min(Math.max(Math.min(e, t) * ORB_RADIUS_PER_MIN_SIDE, ORB_RADIUS_MIN), ORB_RADIUS_MAX),
        )),
        (this.k = Math.min(window.devicePixelRatio || 1, 2));
      let n = Math.round(this.R * ORB_CANVAS_PER_RADIUS),
        s = this.el.style;
      (s.width = s.height = `${n}px`),
        (s.left = `${Math.round((e - n) / 2)}px`),
        (s.top = `${Math.round((t - n) / 2)}px`),
        (this.el.width = this.el.height = Math.round(n * this.k));
    }
    get lip() {
      return this.R;
    }
    ride() {
      this.rode = 0;
    }
    update(e, t) {
      let n = this.gl;
      if (this.done || !n || !this.prog) return;
      if (this.rode >= 0 && ((this.rode += e), this.rode > VEIL_RIDE_SECONDS)) {
        this.done = !0;
        return;
      }
      REDUCED || (this.t += e);
      let s = this.band.quick,
        r = REDUCED ? 1 : smooth(clamp01(this.t / ORB_RISE_TIME)),
        a = 1 + (VEIL_RING_REST_RADIUS - 1) * s,
        o = 1,
        l = 0,
        c = 1;
      this.rode >= 0 &&
        ((l = t * (Math.hypot(this.W, this.H) / 2 + 0.25 * this.H)),
        (a = l / this.R + VEIL_RING_REST_RADIUS),
        (c = 1 - smooth(clamp01(this.rode / 0.25))),
        (o = 1 - smooth(clamp01(this.rode / VEIL_RIDE_SECONDS))));
      let h = this.el.width,
        u = this.k,
        f = this.u;
      n.viewport(0, 0, h, h),
        n.useProgram(this.prog),
        n.uniform2f(f.uC, h / 2, h / 2),
        n.uniform1f(f.uR, this.R * u),
        n.uniform1f(f.uHalf, h / 2),
        n.uniform3f(f.uBg, this.bg[0], this.bg[1], this.bg[2]),
        n.uniform1f(f.uLight, this.light ? 1 : 0),
        n.uniform2fv(f.uBH, this.band.blown),
        n.uniform2fv(f.uBL, this.band.line),
        n.uniform4fv(f.uImp, this.band.imp),
        n.uniform1f(f.uRad, a),
        n.uniform1f(f.uBlow, 1 + BAND_BLOW_GAIN * s),
        n.uniform1f(f.uAmp, r),
        n.uniform1f(f.uFade, o),
        n.uniform2f(f.uHole, l * u, c),
        n.drawArrays(n.TRIANGLE_STRIP, 0, 4);
    }
    free() {
      this.el.remove(), (this.gl = null);
    }
  };
var THEME_STORAGE_KEY = "theme",
  LIGHT_SCHEME_QUERY = "(prefers-color-scheme: light)",
  themeWord = (i) => (i ? "light" : "dark"),
  systemPrefersLight = () => window.matchMedia(LIGHT_SCHEME_QUERY).matches;
function rememberThemeChoice(i) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, `${themeWord(i)}/${themeWord(systemPrefersLight())}`);
  } catch {}
}
function onSystemThemeChange(i) {
  window.matchMedia(LIGHT_SCHEME_QUERY).addEventListener("change", (e) => {
    try {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } catch {}
    i(e.matches);
  });
}
var REVEAL_CELL_PX = 2,
  REVEAL_TIME_SCALE = 100,
  revealTimeToByte = (i) => Math.max(0, Math.min(255, Math.round(i * REVEAL_TIME_SCALE))),
  InkRevealMap = class {
    constructor() {
      this.data = new Uint8Array(4);
      this.w = 1;
      this.h = 1;
      this.t = 1e3;
      this.fade = 1;
      this.lift = 0;
      this.pace = 1;
      this.laid = !1;
      this.end = 0;
      this.tex = this.make();
    }
    make() {
      let e = new THREE.DataTexture(this.data, this.w, this.h, THREE.RGBAFormat, THREE.UnsignedByteType);
      return (
        (e.minFilter = e.magFilter = THREE.NearestFilter),
        (e.generateMipmaps = !1),
        (e.colorSpace = THREE.NoColorSpace),
        (e.flipY = !1),
        (e.needsUpdate = !0),
        e
      );
    }
    resize(e, t) {
      let n = Math.max(1, Math.ceil(e / REVEAL_CELL_PX)),
        s = Math.max(1, Math.ceil(t / REVEAL_CELL_PX));
      (n === this.w && s === this.h) ||
        ((this.w = n),
        (this.h = s),
        (this.data = new Uint8Array(n * s * 4)),
        this.tex.dispose(),
        (this.tex = this.make()),
        (this.laid = !1),
        (this.t = 1e3));
    }
    clear() {
      gsap.killTweensOf(this),
        (this.t = 1e3),
        (this.fade = 1),
        (this.lift = 0),
        this.laid && (this.data.fill(0), (this.tex.needsUpdate = !0), (this.laid = !1));
    }
    put(e, t, n, s, r, a, o, l, c) {
      let { w: h, h: u, data: f } = this,
        d = Math.max(0, Math.floor(e / REVEAL_CELL_PX)),
        m = Math.min(h, Math.ceil(n / REVEAL_CELL_PX)),
        g = Math.max(0, Math.floor(t / REVEAL_CELL_PX)),
        p = Math.min(u, Math.ceil(s / REVEAL_CELL_PX)),
        v = revealTimeToByte(o),
        _ = Math.max(0, Math.min(255, Math.round(l * 10))),
        T = Math.max(1, n - e);
      for (let y = d; y < m; y++) {
        let b = revealTimeToByte(r + (a * Math.max(0, (y + 0.5) * REVEAL_CELL_PX - e)) / T);
        for (let w = g; w < p; w++) {
          let M = (w * h + y) * 4;
          (f[M] = b), (f[M + 1] = v), (f[M + 2] = _), (f[M + 3] = c);
        }
      }
    }
    lay(e, t = 75, n = 0, s = 1, r = !1, a = []) {
      if ((this.clear(), (this.t = -1e3), (this.pace = s), (this.laid = !0), r)) {
        let m = e.getBoundingClientRect();
        this.put(m.left - 24, m.top - 24, m.right + 24, m.bottom + 24, 0, 0, 0, 0, 129);
      }
      let o = 0,
        l = 0,
        c = document.createRange(),
        h = [...(e.matches("[data-split]") ? [e] : []), ...e.querySelectorAll("[data-split]")];
      for (let m of h) {
        let g = parseFloat(getComputedStyle(m).fontSize) || 16,
          p = 0.18 * g;
        c.selectNodeContents(m);
        let v = [];
        for (let y of c.getClientRects()) {
          if (y.width < 0.5 || y.height < 0.5) continue;
          let b = v.find((w) => Math.abs(w[1] - y.top) < g * 0.4);
          b
            ? ((b[0] = Math.min(b[0], y.left)), (b[2] = Math.max(b[2], y.right)), (b[3] = Math.max(b[3], y.bottom)))
            : v.push([y.left, y.top, y.right, y.bottom]);
        }
        v.sort((y, b) => y[1] - b[1]);
        let _ = (m.textContent || "").replace(/\s+/g, "").length,
          T = v.reduce((y, b) => y + (b[2] - b[0]), 0) || 1;
        v.forEach((y, b) => {
          let w = (o * t + (o > 0 ? n : 0)) / 1e3,
            M = Math.max(1, Math.round((_ * (y[2] - y[0])) / T)),
            E = Math.min(0.022, 0.6 / M) * s * Math.max(0, M - 1),
            R = E + 0.5 * s,
            I = v[b + 1]?.[1] ?? 1 / 0;
          this.put(
            y[0] - 2,
            y[1] - 1,
            y[2] + 2,
            Math.min(y[3] + p + 1, I),
            w,
            E,
            w,
            p,
            Math.max(1, Math.min(127, Math.round(R / 0.02))),
          ),
            (l = Math.max(l, w + E + 0.42 * s, w + R)),
            o++;
        });
      }
      let u = [...e.querySelectorAll("[data-fade]")],
        f = (o * t + (o > 1 ? n : 0)) / 1e3,
        d = 0.7 * s;
      u.forEach((m, g) => {
        g > 0 && (f += (parseFloat(m.dataset.fade || "") || 0.06) * s);
        let p = m.getBoundingClientRect();
        p.width < 0.5 ||
          p.height < 0.5 ||
          (this.put(
            p.left - 3,
            p.top - 3,
            p.right + 3,
            p.bottom + 9,
            f,
            0,
            f,
            6,
            128 + Math.min(127, Math.round(d / 0.02)),
          ),
          (l = Math.max(l, f + d)));
      });
      for (let m of a) {
        let g = m.el.getBoundingClientRect();
        g.width < 0.5 ||
          g.height < 0.5 ||
          (this.put(
            g.left - 3,
            g.top - 3,
            g.right + 3,
            g.bottom + m.rise + 3,
            m.at,
            0,
            m.at,
            m.rise,
            128 + Math.min(127, Math.round(m.dur / 0.02)),
          ),
          (l = Math.max(l, m.at + m.dur)));
      }
      return (this.tex.needsUpdate = !0), (this.end = l);
    }
    play(e = 0) {
      if ((gsap.killTweensOf(this), REDUCED)) {
        (this.t = 1e3),
          gsap.fromTo(
            this,
            {
              fade: 0,
            },
            {
              fade: 1,
              duration: 0.2,
              delay: e,
              ease: "none",
            },
          );
        return;
      }
      (this.t = -e),
        gsap.to(this, {
          t: this.end + 0.05,
          duration: this.end + 0.05 + e,
          ease: "none",
          onComplete: () => void (this.t = 1e3),
        });
    }
    go(e = 260) {
      gsap.killTweensOf(this),
        gsap.to(this, {
          fade: 0,
          lift: -4,
          duration: (REDUCED ? 120 : e) / 1e3,
          ease: "power2.in",
        });
    }
  };
var queryOne = (i) => document.querySelector(i);
setLanguage(language);
translateDom();
var QA = __BETA__ && /[?&]qa\b/.test(location.search),
  report = __BETA__ ? new VisitReport(__BUILD__) : null,
  renderer = (() => {
    try {
      return new THREE.WebGLRenderer({
        antialias: !1,
        alpha: !1,
        depth: !1,
        powerPreference: "high-performance",
      });
    } catch (i) {
      if (report) {
        let e = "no reason given",
          t = document.createElement("canvas");
        t.addEventListener("webglcontextcreationerror", (s) => (e = s.statusMessage || e));
        let n = t.getContext("webgl2") ? "webgl2 ok" : t.getContext("webgl") ? "webgl1 only" : "no webgl";
        report.note("no 3D", 0, `${String(i?.message ?? i)} \xB7 ${n} \xB7 ${e}`), report.start();
      }
      throw i;
    }
  })();
renderer.autoClear = !1;
renderer.debug.checkShaderErrors = QA;
renderer.capabilities.getMaxAnisotropy();
var screenPixels = Math.max(1, window.innerWidth * window.innerHeight || screen.width * screen.height),
  dprForPixelBudget = (i) => Math.max(1, Math.floor(Math.sqrt(i / screenPixels) * 4) / 4),
  dprInitial = Math.min(window.devicePixelRatio || 1, 2, COARSE ? Math.max(1.5, Math.sqrt(32e5 / screenPixels)) : 2),
  dprDevice = Math.min(window.devicePixelRatio || 1, 2),
  dprMin = COARSE ? 1 : Math.max(1, dprDevice * 0.75),
  dprMax = COARSE ? Math.min(dprDevice, 1.75, dprForPixelBudget(24e5)) : dprDevice,
  DPR_STORAGE_KEY = "holm-dpr-105",
  dprRemembered = 0;
if (COARSE && !QA)
  try {
    let i = parseFloat(localStorage.getItem(DPR_STORAGE_KEY) || "");
    i >= dprMin && i <= dprMax && ((dprRemembered = i), (dprMax = Math.min(dprMax, i + 0.25))),
      localStorage.removeItem("holm-dpr-78"),
      localStorage.removeItem("holm-dpr-83");
  } catch {}
var rememberDprMax = () => {
  if (COARSE)
    try {
      localStorage.setItem(DPR_STORAGE_KEY, String(dprMax));
    } catch {}
};
renderer.setPixelRatio(dprInitial);
renderer.domElement.setAttribute("aria-hidden", "true");
queryOne("#gl").appendChild(renderer.domElement);
setUploadRenderer(renderer);
var GL_LOST = {
    key: "holm-gl-lost",
    wait: 1.5,
    most: 1,
    within: 6e5,
    settled: 8,
  },
  glLostNow = !1,
  SPARE = {
    key: "holm-films-spare-3",
    for: 864e5,
    most: 2,
  },
  spared = (() => {
    try {
      // (round 118) for this visit only (the reloads it makes keep it): a new visit starts with every film
      let i = JSON.parse(sessionStorage.getItem(SPARE.key) || "null");
      return i && Date.now() - i.at < SPARE.for ? Math.min(SPARE.most, i.n) : 0;
    } catch {
      return 0;
    }
  })(),
  sparing = !1;
function spareFilms() {
  if (spared >= SPARE.most || sparing) return sparing;
  try {
    sessionStorage.setItem(
      SPARE.key,
      JSON.stringify({
        n: spared + 1,
        at: Date.now(),
      }),
    ),
      (sparing = !0);
  } catch {}
  return sparing;
}
if (report) {
  let i = renderer.getContext(),
    e = i.getExtension("WEBGL_debug_renderer_info");
  (report.gpu = String(i.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : i.RENDERER))),
    spared && report.note("films spared", spared);
}
var glBox = report
    ? blackBox(renderer.getContext(), `r114-46-g536571f-dirty chromium-desk ${CHROMIUM_DESK} spare ${spared}`)
    : null,
  glSettledSince = 0;
function reload() {
  if (!report) return location.reload();
  report.note("reload", 0, sparing ? `films spared ${spared + 1}` : ""),
    Promise.race([report.start().then(() => report.flushNow()), new Promise((i) => setTimeout(i, 4e3))]).finally(() =>
      location.reload(),
    );
}
var reloadStarted = !1;
function afterGlLost() {
  if (reloadStarted) return;
  if (sparing) return (reloadStarted = !0), void reload();
  if (!glSettledSince || performance.now() - glSettledSince < GL_LOST.settled * 1e3) return;
  let i = [];
  try {
    if (
      ((i = JSON.parse(sessionStorage.getItem(GL_LOST.key) || "[]").filter((e) => Date.now() - e < GL_LOST.within)),
      i.length >= GL_LOST.most)
    )
      return;
    sessionStorage.setItem(GL_LOST.key, JSON.stringify([...i, Date.now()]));
  } catch {}
  (reloadStarted = !0), reload();
}
renderer.domElement.addEventListener("webglcontextlost", (i) => {
  i.preventDefault(),
    (glLostNow = !0),
    report?.note("gl lost", 0),
    glBox && report?.note("gl box", 0, glBox.dump()),
    report?.start(),
    !document.hidden &&
      cardFilms.some((e) => e && !e.video.paused) &&
      spareFilms() &&
      report?.note("films spared", spared + 1),
    document.hidden || setTimeout(() => glLostNow && afterGlLost(), GL_LOST.wait * 1e3);
});
renderer.domElement.addEventListener("webglcontextrestored", () => afterGlLost());
document.addEventListener("visibilitychange", () => {
  !document.hidden && glLostNow && setTimeout(() => glLostNow && afterGlLost(), GL_LOST.wait * 1e3);
});
var W = window.innerWidth,
  H4 = window.innerHeight,
  orbBand = new LoaderBand(REDUCED),
  veilOrb = new VeilOrb(queryOne(".v-orb"), document.documentElement.dataset.look === "light", orbBand);
queryOne(".v-orb").addEventListener("webglcontextlost", () => {
  report?.note("orb lost", 0), report?.start();
});
report && setTimeout(() => !unveiled && void report.start(), 8e3);
var sceneTarget = new THREE.WebGLRenderTarget(4, 4, {
    samples: COARSE ? 0 : dprDevice >= 1.75 ? 2 : 4,
  }),
  compositeTarget = new THREE.WebGLRenderTarget(4, 4, {
    samples: COARSE ? 0 : 2,
    depthBuffer: !1,
  }),
  compositeTargetPlain = COARSE
    ? new THREE.WebGLRenderTarget(4, 4, {
        samples: 0,
        depthBuffer: !1,
      })
    : compositeTarget,
  currentCompositeTarget = () => (listOpen ? compositeTargetPlain : compositeTarget),
  warmedUp = !1,
  veilFrames = 0,
  picturesSettled = !COARSE || QA,
  picturesAllReady = () => !1,
  pictureWaitSeconds = 0,
  ribbon = new RibbonScene(
    renderer,
    () =>
      void warmUpAll().then(() => {
        (warmedUp = !0), picturesSettled || loadPictures(), QA && unveil();
      }),
  ),
  nextFrame = () => new Promise((i) => requestAnimationFrame(() => i()));
async function warmUpAll() {
  await whenUploadsDrained();
  let i = themeWipe.materials;
  await compileShaderVariants(
    renderer,
    compositeTarget,
    [
      ...ribbon.materials,
      ...list.materials,
      ...compositor.materials,
      ...press.materials,
      ...sheet.materials,
      ...sheet2.materials,
      uploadMaterial(),
      ...i.toTarget,
    ],
    i.toScreen,
  ),
    glBox?.mark("compiled");
  let e = 0;
  for (let t of [
    () => list.render(),
    () => COARSE && ribbon.warm(sceneTarget),
    () => ribbon.warmPick(),
    () => compositor.render(renderer, W, H4, 0, compositeTarget, !0),
    () => compositor.render(renderer, W, H4, 0, compositeTarget, !1),
    () => compositeTargetPlain !== compositeTarget && compositor.render(renderer, W, H4, 0, compositeTargetPlain, !0),
    () => compositeTargetPlain !== compositeTarget && compositor.render(renderer, W, H4, 0, compositeTargetPlain, !1),
    () => sheet.warm(compositeTarget),
    () => COARSE && sheet.warm(sceneTarget),
    () =>
      press.warm(sceneTarget.texture, uiInk.tex, themeWipe.target, glBox ? (n) => glBox.mark(`press ${n}`) : void 0),
    () => themeWipe.copy(uiInk.tex, themeWipe.old),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => allocateTargetStep(),
    () => {
      for (let n of sheetSlots) {
        n.ink.update(0);
        for (let s of [n.ink.tex, n.un.tex]) renderer.initTexture(s), drawTextureOnce(s);
      }
      inkSheets && (renderer.initTexture(uiReveal.tex), drawTextureOnce(uiReveal.tex));
    },
    () => void soundtrack.prepare(),
  ])
    await nextFrame(), t(), glBox?.mark(`warm ${e++}`);
  if ((await Promise.race([soundtrack.prepare(), new Promise((t) => setTimeout(t, 4e3))]), inkSheets)) {
    await document.fonts?.ready;
    let t = Math.max(
        0,
        PROJECTS.findIndex((r) => r.slug === initialHash),
      ),
      n = PROJECTS.length,
      s = (r) => Math.min((((r - t) % n) + n) % n, (((t - r) % n) + n) % n);
    for (let r of [...PROJECTS].sort((a, o) => s(PROJECTS.indexOf(a)) - s(PROJECTS.indexOf(o))))
      await nextFrame(), preprintProject(r);
  }
}
var list = new FullListView(
    renderer,
    (i, e, t) => afterDrive(() => closeFullList(i, e, t))(),
    (i) => soundtrack.note(i),
  ),
  sheet = new SheetPage(renderer),
  sheet2 = new SheetPage(renderer, "sheet2"),
  pageTurning = !1,
  compositor = new PortalPass(sceneTarget.texture, list.rt.texture),
  press = new PageCompositor(renderer, COARSE),
  introEnabled = !REDUCED && (!QA || /[?&]intro\b/.test(location.search)),
  introInkHidden = introEnabled && COARSE;
introInkHidden && (press.inkIn = 0);
var themeWipe = new Grade(renderer),
  sheetRingEls = [...document.querySelectorAll(".sheet .sh-ring")],
  inkSheets = COARSE,
  uiInk = new InkPrinter(
    inkSheets
      ? [
          queryOne("#ring"),
          queryOne(".nl-field"),
          queryOne("#ui"),
          queryOne("#ui-look"),
          queryOne("#ui-sound"),
          queryOne("#film-ui"),
        ]
      : [
          queryOne("#ring"),
          queryOne("#sheet"),
          queryOne("#sheet2"),
          queryOne("#ui"),
          queryOne("#ui-sound"),
          ...sheetRingEls,
          queryOne("#film-ui"),
        ],
  ),
  sheetSlots = inkSheets
    ? [queryOne("#sheet"), queryOne("#sheet2")].map((i) => {
        let e = new InkPrinter([i, i.querySelector(".sh-ring")]);
        return (
          (e.budget = 3e5),
          {
            el: i,
            ink: e,
            tex: e.tex,
            un: new InkRevealMap(),
            clip: null,
            rad: 0,
            off: [0, 0],
            sub: [0, 0, 1, 1],
            ring: null,
            prog: 0,
            live: !0,
          }
        );
      })
    : [],
  slotOfSheet = (i) => sheetSlots.find((e) => e.el === i),
  uiReveal = new InkRevealMap(),
  allInks = [uiInk, ...sheetSlots.map((i) => i.ink)];
inkSheets && (uiInk.budget = 4e4);
uiInk.neon = !inkSheets;
var newsletterField = queryOne(".nl-field"),
  dashStyle = {
    lw: 1.5,
    glow: 1,
  };
if (!inkSheets) for (let i of [sheet, sheet2]) i.printRing = (e, t) => uiInk.dash(e, t);
for (let i of allInks) i.renderer = renderer;
function clipInkTo(i, e, t = 0, n = [0, 0]) {
  let s = slotOfSheet(i);
  if (!s) return uiInk.clipTo(i, e, t, e?.bow ?? 0);
  (s.clip = e), (s.rad = t), (s.off = n);
}
var BUTTONS = {
  in: 0.95,
  step: 0.1,
  out: 0.42,
};
function showSheetButtons(i, e, t = !0) {
  gsap.fromTo(
    i.querySelector(".sh-close"),
    {
      scale: 0.5,
      rotate: -45,
      opacity: 0,
    },
    {
      scale: 1,
      rotate: 0,
      opacity: 1,
      duration: BUTTONS.in,
      delay: e[0],
      ease: "power3.out",
    },
  ),
    gsap.fromTo(
      i.querySelector(".sh-ring"),
      {
        opacity: 0,
        scale: 0.7,
      },
      {
        opacity: 1,
        scale: 1,
        duration: BUTTONS.in,
        delay: e[1],
        ease: "power3.out",
      },
    ),
    gsap.fromTo(
      i.querySelectorAll(t ? ".sh-nav button, .sh-play" : ".sh-nav button"),
      {
        opacity: 0,
        y: 10,
      },
      {
        opacity: 1,
        y: 0,
        duration: BUTTONS.in,
        delay: e[2],
        stagger: BUTTONS.step,
        ease: "power3.out",
      },
    );
}
function hideSheetButtons(i) {
  for (let e of gsap.getTweensOf(i.querySelectorAll(".sh-close, .sh-ring, .sh-nav button, .sh-play"))) e.kill();
  for (let e of [".sh-close", ".sh-ring", ".sh-nav", ".sh-play"]) fadeOutText(i.querySelector(e), BUTTONS.out * 1e3);
}
function layoutSheetReveal(i, e, t = [0.32, 0.44, 0.5]) {
  let n = slotOfSheet(i);
  if (!n) return prepareTextReveal(e, REVEAL.step, REVEAL.lead, REVEAL.pace);
  let s = [
    {
      el: i.querySelector(".sh-close"),
      at: t[0],
      dur: BUTTONS.in,
      rise: 8,
    },
    {
      el: i.querySelector(".sh-ring"),
      at: t[1],
      dur: BUTTONS.in,
      rise: 4,
    },
    ...[...i.querySelectorAll(".sh-nav button, .sh-play")].map((r, a) => ({
      el: r,
      at: t[2] + BUTTONS.step * a,
      dur: BUTTONS.in,
      rise: 10,
    })),
  ];
  n.un.lay(e, REVEAL.step, REVEAL.lead, REVEAL.pace, !1, s);
}
function playSheetReveal(i, e) {
  let t = slotOfSheet(i);
  t ? t.un.play() : playTextReveal(e, 0, REVEAL.step, REVEAL.lead, REVEAL.pace);
}
var pagePrints = new Map(),
  stalePrintTextures = [],
  lastIdleCheckAt = 0,
  markedAt = 0,
  printKey = () => `${W}x${H4} ${isLight} ${language}`,
  printSheetEl = inkSheets ? queryOne("#sheet").cloneNode(!0) : null;
printSheetEl &&
  ((printSheetEl.id = "sheet3"),
  printSheetEl.setAttribute("aria-hidden", "true"),
  (printSheetEl.inert = !0),
  (printSheetEl.style.pointerEvents = "none"),
  document.body.appendChild(printSheetEl));
var printSheet = printSheetEl ? new SheetPage(renderer, "sheet3") : null,
  printSheetInk = printSheetEl ? new InkPrinter([printSheetEl, printSheetEl.querySelector(".sh-ring")]) : null,
  pendingPrint = null;
function preprintProject(i) {
  pendingPrint = null;
  let e = capturePrint(i);
  e && storePrint(i, e, printKey());
}
function capturePrint(i) {
  if (!printSheetEl || !printSheet || !printSheetInk) return null;
  (printSheetEl.hidden = !1), printSheetEl.classList.add("in"), printSheet.typeset(i);
  let [e, t, n, s] = printSheetInk.capture(now);
  return (printSheetEl.hidden = !0), n < 1 || s < 1 ? null : [e, t, n, s];
}
function storePrint(i, [e, t, n, s], r) {
  if (!printSheetInk) return;
  let a = printSheetInk.canvas,
    o = document.createElement("canvas");
  (o.width = n), (o.height = s), o.getContext("2d").drawImage(a, e, t, n, s, 0, 0, n, s);
  let l = new THREE.CanvasTexture(o);
  (l.minFilter = l.magFilter = THREE.LinearFilter),
    (l.generateMipmaps = !1),
    (l.colorSpace = THREE.NoColorSpace),
    renderer.initTexture(l),
    drawTextureOnce(l),
    (o.width = o.height = 1);
  let c = pagePrints.get(i.slug)?.tex;
  c && stalePrintTextures.push(c),
    pagePrints.set(i.slug, {
      tex: l,
      sub: [e / a.width, t / a.height, n / a.width, s / a.height],
      key: r,
    });
}
function usePrintOrLive(i, e) {
  let t = slotOfSheet(i);
  if (!t) return;
  let n = pagePrints.get(e.slug);
  n && n.key === printKey()
    ? Object.assign(t, {
        tex: n.tex,
        sub: n.sub,
        live: !1,
      })
    : Object.assign(t, {
        tex: t.ink.tex,
        sub: [0, 0, 1, 1],
        live: !0,
      });
}
var ringColours = {
    key: "",
    fg: [0, 0, 0],
    bg: [0.86, 0.86, 0.84],
  },
  parseRgbCss = (i) => {
    let e = /rgba?\(([^)]+)\)/.exec(i);
    return e
      ? e[1]
          .split(",")
          .slice(0, 3)
          .map((t) => parseFloat(t) / 255)
      : [0, 0, 0];
  };
function ringGeometry(i) {
  let e = i.querySelector(".sh-ring"),
    t = e.getBoundingClientRect();
  return t.width < 1
    ? null
    : (ringColours.key !== `${isLight}` &&
        ((ringColours.key = `${isLight}`),
        (ringColours.fg = parseRgbCss(getComputedStyle(e.querySelector("circle:not(.bg)")).stroke)),
        (ringColours.bg = parseRgbCss(getComputedStyle(e.querySelector("circle.bg")).stroke)),
        press.ringColours(ringColours.fg, ringColours.bg)),
      [t.left + t.width / 2, t.top + t.height / 2, (t.width * 15) / 36, (t.width * 2) / 36]);
}
function nextProjectToPrint() {
  let i = pageOpen && sheet.project ? PROJECTS.indexOf(sheet.project) : ribbon.active,
    e = PROJECTS.length,
    t = null,
    n = 1 / 0;
  return (
    PROJECTS.forEach((s, r) => {
      if (pagePrints.get(s.slug)?.key === printKey()) return;
      let a = Math.min((((r - i) % e) + e) % e, (((i - r) % e) + e) % e);
      a < n && ([n, t] = [a, s]);
    }),
    t
  );
}
var compositorState = compositor.s,
  soundtrack = new SoundEngine(),
  stopSerial = 0;
function markStop(i) {
  gsap.ticker.lagSmoothing(40, 1e3 / 60), (cadence.skip = 4), frameProbe?.mark(i), report?.note("stop", 0, i);
  let e = ++stopSerial,
    t = 0,
    n = () => (++t < 4 ? requestAnimationFrame(n) : e === stopSerial && gsap.ticker.lagSmoothing(500, 33));
  requestAnimationFrame(n);
}
soundtrack.onStart = () => markStop("music");
if (__BETA__)
  soundtrack.onWoke = (i, e) => {
    frameProbe?.mark(`woke ${Math.round(i)}+${Math.round(e)}ms`),
      report?.note("woke", i + e, `${Math.round(i)}+${Math.round(e)}`);
  };
var THEME_COLOURS = {
    dark: BACKGROUND.light ? [0.02, 0.02, 0.02] : BACKGROUND.rgb,
    light: [1, 1, 1],
  },
  isLight = document.documentElement.dataset.look === "light";
function applyThemeColours(i) {
  let e = i ? THEME_COLOURS.light : THEME_COLOURS.dark;
  ribbon.setBackground(e, i),
    list.setTheme(e, i),
    compositor.setTheme(e, i),
    themeWipe.setLight(i),
    sheet.setPaper(i),
    sheet2.setPaper(i);
}
var wipeCapture = {
    from: 0,
    ink: null,
    lay: [],
    old: [],
    scene: null,
    kept: !1,
    now: null,
    nowKept: !1,
    frozen: !1,
    turn: !1,
    tongue: !1,
  },
  hasFramebuffer = (i) => renderer.properties.get(i).__webglFramebuffer !== void 0;
function allocateTargetStep() {
  var t;
  if (themeWipe.readyOld()) return !0;
  let i = (n, s = n.width, r = n.height) => {
    if (n.width === s && n.height === r && hasFramebuffer(n)) return !1;
    let a = renderer.getRenderTarget();
    return n.setSize(s, r), renderer.setRenderTarget(n), renderer.clear(), renderer.setRenderTarget(a), !0;
  };
  if (i(compositeTarget) || (compositeTargetPlain !== compositeTarget && i(compositeTargetPlain))) return !0;
  let e = uiInk.canvas;
  if (
    (wipeCapture.ink ??
      (wipeCapture.ink = new THREE.WebGLRenderTarget(4, 4, {
        depthBuffer: !1,
      })),
    i(wipeCapture.ink, e.width, e.height))
  )
    return !0;
  if (inkSheets) {
    for (let n = 0; n < sheetSlots.length; n++)
      if (
        i(
          (t = wipeCapture.lay)[n] ??
            (t[n] = new THREE.WebGLRenderTarget(4, 4, {
              depthBuffer: !1,
            })),
          e.width,
          e.height,
        )
      )
        return !0;
  }
  return COARSE &&
    i(
      wipeCapture.scene ??
        (wipeCapture.scene = new THREE.WebGLRenderTarget(4, 4, {
          depthBuffer: !1,
        })),
      sceneTarget.width,
      sceneTarget.height,
    )
    ? !0
    : COARSE
      ? i(
          wipeCapture.now ??
            (wipeCapture.now = new THREE.WebGLRenderTarget(4, 4, {
              depthBuffer: !1,
            })),
          sceneTarget.width,
          sceneTarget.height,
        )
      : !1;
}
function startThemeWipe(i, e, t = !1) {
  markStop("theme"), (soundIconBox.was = [...soundIconBox.c]), (wipeCapture.kept = wipeCapture.nowKept = !1);
  let n = uiInk.canvas;
  wipeCapture.ink ??
    (wipeCapture.ink = new THREE.WebGLRenderTarget(4, 4, {
      depthBuffer: !1,
    })),
    (wipeCapture.ink.width !== n.width || wipeCapture.ink.height !== n.height) &&
      wipeCapture.ink.setSize(n.width, n.height),
    themeWipe.copy(uiInk.tex, wipeCapture.ink),
    (wipeCapture.old = sheetSlots.map((s, r) => {
      var o;
      if (s.el.hidden) return null;
      if (!s.live)
        return {
          tex: s.tex,
          sub: s.sub,
        };
      let a =
        (o = wipeCapture.lay)[r] ??
        (o[r] = new THREE.WebGLRenderTarget(4, 4, {
          depthBuffer: !1,
        }));
      return (
        (a.width !== n.width || a.height !== n.height) && a.setSize(n.width, n.height),
        themeWipe.copy(s.ink.tex, a),
        {
          tex: a.texture,
          sub: [0, 0, 1, 1],
        }
      );
    })),
    (wipeCapture.from = isLight ? 1 : 0),
    (wipeCapture.tongue = t),
    themeWipe.startWipe(i.x / W, 1 - i.y / H4, W / H4, e, t),
    gsap.killTweensOf(themeWipe),
    gsap.to(themeWipe, {
      wipe: 1,
      duration: 1.4,
      ease: "power1.inOut",
      onComplete: () => list.letGo(),
    });
}
function setTheme(i, e) {
  e && unveiled && !REDUCED && i !== isLight && startThemeWipe(e, i ? THEME_COLOURS.light : THEME_COLOURS.dark),
    (isLight = i),
    (document.documentElement.dataset.look = i ? "light" : "dark"),
    applyThemeColours(i ? 1 : 0);
  for (let t of sheetSlots)
    if (!t.el.hidden && !t.live) {
      let n = t.el === sheet.el ? sheet : sheet2;
      n.project && (preprintProject(n.project), usePrintOrLive(t.el, n.project));
    }
  queryOne("#ui-dark").classList.toggle("on", !i),
    queryOne("#ui-light").classList.toggle("on", i),
    queryOne("#ui-dark").setAttribute("aria-pressed", String(!i)),
    queryOne("#ui-light").setAttribute("aria-pressed", String(i)),
    animateThemeIcon(i, !!e);
}
var themeButton = queryOne("#ui-look"),
  themeIconSvg = themeButton.querySelector("svg"),
  themeIconPaths = Array.from(
    {
      length: 9,
    },
    () => document.createElementNS("http://www.w3.org/2000/svg", "path"),
  );
themeIconSvg.replaceChildren(...themeIconPaths);
var themeIconAnim = {
    t: isLight ? 1 : 0,
    n: 0,
  },
  fmt2 = (i) => i.toFixed(2);
function moonSunPath(i) {
  let e = smooth(clamp01(i / 0.6)),
    t = mix(8, 4.2, e),
    n = 6.6,
    s = mix(4.4, t + n + 1, e),
    r = Math.SQRT1_2,
    a = -Math.SQRT1_2,
    o = `M${fmt2(12 - t)} 12a${fmt2(t)} ${fmt2(t)} 0 1 0 ${fmt2(2 * t)} 0a${fmt2(t)} ${fmt2(t)} 0 1 0 ${fmt2(-2 * t)} 0`;
  if (s >= t + n) return o;
  let l = (t * t - n * n + s * s) / (2 * s),
    c = Math.sqrt(Math.max(0, t * t - l * l)),
    h = [12 + l * r - c * a, 12 + l * a + c * r],
    u = [12 + l * r + c * a, 12 + l * a - c * r],
    f = l > 0 ? 1 : 0,
    d = Math.atan2(c, s - l) > Math.PI / 2 ? 1 : 0;
  return `M${fmt2(h[0])} ${fmt2(h[1])}A${fmt2(t)} ${fmt2(t)} 0 ${f} 1 ${fmt2(u[0])} ${fmt2(u[1])}A${n} ${n} 0 ${d} 0 ${fmt2(h[0])} ${fmt2(h[1])}z`;
}
function drawThemeIcon() {
  let i = themeIconAnim.t,
    e = [moonSunPath(i)],
    t = (1 - smooth(clamp01((i - 0.25) / 0.75))) * -0.6;
  for (let n = 0; n < 8; n++) {
    let s = smooth(clamp01((i - 0.28 - n * 0.06) / 0.3));
    if (s < 0.02) {
      e.push("");
      continue;
    }
    let r = -Math.PI / 2 + (n * Math.PI) / 4 + t,
      a = 7.4,
      o = a + 2 * s;
    e.push(
      `M${fmt2(12 + a * Math.cos(r))} ${fmt2(12 + a * Math.sin(r))}L${fmt2(12 + o * Math.cos(r))} ${fmt2(12 + o * Math.sin(r))}`,
    );
  }
  themeIconPaths.forEach((n, s) => (COARSE ? uiInk.draw(n, e[s]) : n.setAttribute("d", e[s])));
}
function animateThemeIcon(i, e) {
  if (
    (themeButton.setAttribute("aria-label", textFor(i ? "toDark" : "toLight")),
    gsap.killTweensOf(themeIconAnim),
    !e || REDUCED)
  )
    return (themeIconAnim.t = i ? 1 : 0), drawThemeIcon();
  gsap.to(themeIconAnim, {
    t: i ? 1 : 0,
    duration: 0.8,
    ease: "none",
    onUpdate: () => void (themeIconAnim.n++ % 2 === 0 && drawThemeIcon()),
    onComplete: drawThemeIcon,
  });
}
setTheme(isLight);
function switchTheme(i, e) {
  if (i === isLight) return;
  soundtrack.lamp(i);
  let t = e.getBoundingClientRect();
  setTheme(i, {
    x: t.left + t.width / 2,
    y: t.top + t.height / 2,
  }),
    rememberThemeChoice(i);
}
onSystemThemeChange(
  (i) =>
    i !== isLight &&
    setTheme(i, {
      x: W / 2,
      y: H4 / 2,
    }),
);
var langButtons = [...document.querySelectorAll(".tc-lang [data-lang]")],
  langSwitch = queryOne("#ui-lang");
function markActiveLang() {
  for (let i of langButtons) {
    let e = i.dataset.lang === language;
    i.classList.toggle("on", e),
      i.setAttribute("aria-pressed", String(e)),
      i.hasAttribute("title") && (i.title = textFor("soon"));
  }
  langSwitch.querySelector(".ui-lang-id").textContent = language.toUpperCase();
}
function switchLanguage(i, e) {
  if (i === language || !TONGUES.some((s) => s.id === i && s.ready)) return;
  soundtrack.tongue(i);
  let t = unveiled && !REDUCED;
  if (t) {
    let s = e.getBoundingClientRect();
    startThemeWipe(
      {
        x: s.left + s.width / 2,
        y: s.top + s.height / 2,
      },
      isLight ? THEME_COLOURS.light : THEME_COLOURS.dark,
      !0,
    );
  }
  setLanguage(i),
    translateDom(),
    syncNavLabels(),
    themeButton.setAttribute("aria-label", textFor(isLight ? "toDark" : "toLight")),
    fillPaneTexts(),
    (state === "newsletter" || state === "profile") && fitPane(state),
    relabelProjectButtons(),
    list.rename(t && listOpen),
    markActiveLang();
  for (let [s, r] of [
    [sheet, sheetEl],
    [sheet2, sheetSpareEl],
  ]) {
    if (r.hidden || !s.project) continue;
    s.typeset(s.project);
    let a = slotOfSheet(r);
    a && !a.live && (preprintProject(s.project), usePrintOrLive(r, s.project));
  }
  let n = activeFilm();
  n && syncFilmButtons(n);
}
var soundIconBox = {
    box: null,
    now: {
      x: 0,
      y: 0,
      w: 0,
      h: 0,
    },
    dy: 0,
    lw: 2,
    c: [1, 1, 1],
    was: [1, 1, 1],
    h: [0, 0, 0, 0, 0],
    at: {
      w: 0,
      h: 0,
      light: !1,
      on: !1,
      state: "",
    },
    moving: 0,
  },
  soundSvg = queryOne("#ui-sound svg"),
  soundLabel = soundSvg.closest(".lbl"),
  uiBar = queryOne("#ui");
{
  let i = queryOne("#ui-sound");
  i.addEventListener("transitionrun", () => void soundIconBox.moving++);
  let e = () => {
    (soundIconBox.moving = Math.max(0, soundIconBox.moving - 1)), (soundIconBox.box = null);
  };
  i.addEventListener("transitionend", e), i.addEventListener("transitioncancel", e);
}
function measureSoundIcon(i = !0) {
  let e = getComputedStyle(soundSvg);
  if (i || !soundIconBox.box) {
    let n = soundSvg.getBoundingClientRect();
    (soundIconBox.box = {
      x: n.left,
      y: n.top,
      w: n.width,
      h: n.height,
    }),
      (soundIconBox.lw = ((parseFloat(e.strokeWidth) || 2) * n.width) / 24);
  }
  let t = /rgba?\(([^)]+)\)/.exec(e.color);
  t &&
    (soundIconBox.c = t[1]
      .split(",")
      .slice(0, 3)
      .map((n) => parseFloat(n) / 255));
}
function syncSoundButton() {
  let i = queryOne("#ui-sound");
  i.classList.toggle("on", soundtrack.on),
    i.setAttribute("aria-pressed", String(soundtrack.on)),
    (soundIconBox.box = null);
}
syncSoundButton();
var soundBars = {
  x: [3, 7.5, 12, 16.5, 21],
  rest: [2, 5, 8, 4, 1.5],
  on: [0, 0, 0, 0, 0],
  from: [0, 0, 0, 0, 0],
  to: soundtrack.on ? 1 : 0,
  flip: -10,
  live: 0,
  t: 0,
  wait: 0,
  d: "",
};
soundBars.on.fill(soundBars.to);
var SOUND_BAR_TIMING = {
    T: 0.42,
    step: 0.065,
  },
  soundPath = queryOne("#ui-sound path");
COARSE && uiInk.draw(soundPath, "");
function soundBarHeight(i) {
  let e = soundBars,
    t = 0.5 + 0.3 * Math.sin(e.t * (5.1 + i * 1.7) + i * 2.3) + 0.2 * Math.sin(e.t * (8.3 - i * 0.9) + i * 0.7);
  return 0.5 + e.on[i] * (e.rest[i] + e.live * (1 + 7 * t - e.rest[i]));
}
function updateSoundBars(i) {
  let e = soundBars;
  (e.live += ((REDUCED ? 0 : soundtrack.playing ? 1 : soundtrack.on ? 0.3 : 0) - e.live) * damp(3, i)), (e.t += i);
  let t = soundtrack.on ? 1 : 0;
  if (t !== e.to) {
    (e.to = t), (e.flip = e.t);
    for (let a = 0; a < 5; a++) e.from[a] = e.on[a];
  }
  let n = e.t - e.flip,
    s = n < SOUND_BAR_TIMING.T + 4 * SOUND_BAR_TIMING.step + 0.05;
  for (let a = 0; a < 5; a++) {
    let o = REDUCED ? 1 : clamp01((n - a * SOUND_BAR_TIMING.step) / SOUND_BAR_TIMING.T);
    e.on[a] = e.from[a] + (e.to - e.from[a]) * easeInOut(o);
  }
  if (COARSE) {
    let a = soundIconBox.at,
      o = gsap.getProperty(soundLabel, "y") + gsap.getProperty(uiBar, "y");
    !soundIconBox.box || a.w !== W || a.h !== H4 || a.light !== isLight || a.on !== soundtrack.on || a.state !== state
      ? ((a.w = W),
        (a.h = H4),
        (a.light = isLight),
        (a.on = soundtrack.on),
        (a.state = state),
        measureSoundIcon(),
        (soundIconBox.dy = o))
      : soundIconBox.moving && measureSoundIcon(!1);
    for (let u = 0; u < 5; u++) soundIconBox.h[u] = soundBarHeight(u);
    let l = clamp01(parseFloat(soundLabel.style.opacity || "1")) * clamp01(parseFloat(uiBar.style.opacity || "1")),
      c = soundIconBox.box,
      h = soundIconBox.now;
    return (
      c && ((h.x = c.x), (h.y = c.y + o - soundIconBox.dy), (h.w = c.w), (h.h = c.h)),
      press.eq(c ? h : null, soundIconBox.h, soundIconBox.lw, soundIconBox.c, l)
    );
  }
  if (((e.wait -= i), e.wait > 0 && !s)) return;
  e.wait = 1 / 30;
  let r = "";
  for (let a = 0; a < 5; a++) {
    let o = soundBarHeight(a);
    r += `M${e.x[a]} ${(12 - o).toFixed(1)}V${(12 + o).toFixed(1)}`;
  }
  r !== e.d && ((e.d = r), soundPath.setAttribute("d", r));
}
