/**
 * PART 3. Part 3: FULL list page (names canvas, hover picture, sky stars shaders, FullListView class); GSAP SplitText text-reveal helpers (split, prepare, play, fade out, clear); open project page (SheetPage) with picture shaders, page box and scroll-in config; then the dent height-field sim shader, the 56KB page compositor shader and its PageCompositor class with dent feels, layers, film, bar, neon, reveal and variants.
 */
var MAX_NAME_ROWS = 24,
  NAME_SWELL = {
    k: 0.34,
  },
  fullListVert = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  fullListNamesFrag = `
uniform sampler2D uTex;
uniform vec2  uRes;
uniform float uTop[${MAX_NAME_ROWS}];
uniform float uBot[${MAX_NAME_ROWS}];
uniform int   uN;
uniform float uOpen;
uniform float uSpan;  // the reveal's length, in its own steps (see paint)
uniform float uDots;
uniform vec4  uLens;  // (round 108) the names swelling under the pointer: where (px), how far (px), how much
// (round 110) the name pointed at (its box, px: x0, y0, x1, y1; none: x0
// past x1): the others step back; and the line under the name the keyboard
// is on. Printed in the names' picture, each was the whole of it drawn and
// sent to the GPU again, as the pointer came to a name and as it left one
uniform vec4  uPoint;
uniform vec4  uFocus;
varying vec2 vUv;
// (round 28) the names come in as the type does everywhere on the site:
// letter by letter, each one whole, fading up from nothing and rising a
// hair, left to right along a line, each line a moment after the one above
// (no blur: it read as neon). The letter's place along its line is printed
// in blue under it (paint); two taps while it plays, one after.
bool within(vec2 p, vec4 b) { return p.x >= b.x && p.x <= b.z && p.y >= b.y && p.y <= b.w; }
vec3 ink(vec2 p) {
  vec3 m = texture2D(uTex, vec2(p.x / uRes.x, 1.0 - p.y / uRes.y)).rgb;
  if (uPoint.x <= uPoint.z && !within(p, uPoint)) m.rg *= 0.32;
  if (within(p, uFocus)) m.r = 1.0;
  return m;
}
// (round 108, the owner's word: on the FULL page the finger is as it is
// everywhere; only the names under it swell, round, as through a drop of
// water, the name pointed at the most, those about it less and less)
vec2 lensed(vec2 p) {
  if (uLens.w <= 0.0) return p;
  vec2 d = p - uLens.xy;
  return uLens.xy + d * (1.0 - uLens.w * exp(-dot(d, d) / (uLens.z * uLens.z)));
}
void main() {
  vec2 px = lensed(vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y));
  float y = px.y;
  float a = 0.0; // the names over the page (and over the picture under the pointer)
  if (uOpen >= 0.999) {
    vec3 m = ink(px);
    a = clamp(m.r + m.g * 0.55 * uDots, 0.0, 1.0);
  } else if (uOpen > 0.0) {
    // the line this pixel belongs to (its band, with room for the rise)
    // (the nearest line: its own glyphs only, never a neighbour's)
    float li = -1.0, lh = 1.0, lt = 0.0, lb = 0.0, best = 1e9;
    for (int i = 0; i < ${MAX_NAME_ROWS}; i++) {
      if (i >= uN) break;
      float dc = abs(y - 0.5 * (uTop[i] + uBot[i]));
      if (dc < best && y >= uTop[i] - 12.0 && y < uBot[i] + 12.0) {
        best = dc;
        li = float(i);
        lt = uTop[i];
        lb = uBot[i];
        lh = lb - lt;
      }
    }
    if (li >= 0.0) {
      // (steps: a line 0.1 after the one above, a letter 0.012 after the
      // one before it, each taking 0.12 to come)
      float ci = floor(ink(px).b * 255.0 + 0.5);
      float k = uOpen * uSpan - (li * 0.1 + ci * 0.012);
      float t = clamp(k / 0.12, 0.0, 1.0);
      float e = 1.0 - pow(1.0 - t, 3.0);
      vec2 p = px - vec2(0.0, (1.0 - e) * 0.16 * lh);
      vec3 m = ink(p) * step(lt, p.y) * step(p.y, lb);
      a = clamp(m.r + m.g * 0.55 * uDots, 0.0, 1.0) * t * (2.0 - t);
    }
  }
  // printed in difference (the page's ink on its own page: dark on the
  // light one, light on the dark one; over the picture the letters invert
  // it, so the name pointed at reads on any photograph)
  gl_FragColor = vec4(vec3(a), a);
}
`,
  hoverPictureVert = `
uniform vec4 uRect;   // centre x, y, width, height (px, y down)
uniform vec2 uVel;    // its speed (px/s, y down), springy
uniform float uSpin;  // its turn (rad)
uniform vec2 uView;
// (round 110) the two pictures' flows at this point (src/core/live.ts), for
// its pixels: a website's only, where it has a mask
uniform vec2 uCropA;
uniform vec2 uCropB;
uniform vec4 uLiveAB;
uniform vec4 uPageAB;
uniform float uLive;
${liveFlowGlsl}
varying vec2 vUv;
varying vec2 vFlowA;
varying vec2 vFlowB;
vec2 flowOf(vec2 crop, float seed, float asp, float f, float hm) {
  return uLive > 0.0 && hm > 0.5 ? liveFlow(pageUV((uv - 0.5) * crop + 0.5, f, seed), asp * f, seed) : vec2(0.0);
}
void main() {
  vUv = uv;
  vFlowA = flowOf(uCropA, uLiveAB.x, uLiveAB.y, uPageAB.x, uPageAB.y);
  vFlowB = flowOf(uCropB, uLiveAB.z, uLiveAB.w, uPageAB.z, uPageAB.w);
  vec2 q = (uv - 0.5) * uRect.zw;
  q.y = -q.y;                                   // y down, like the screen
  // ELASTIC: drawn out along its way and narrower across it...
  float sp = length(uVel);
  vec2 dir = sp > 1.0 ? uVel / sp : vec2(1.0, 0.0);
  float st = min(sp * 0.00014, 0.27);   // (round 118: a little more give)
  float along = dot(q, dir);
  q += dir * along * st - (q - dir * along) * st * 0.45;
  // ...and like jelly: the middle leads, the corners lag behind
  vec2 r = (uv - 0.5) * 2.0;
  float lag = dot(r, r) * 0.5;
  q -= uVel * 0.02 * lag;
  // a turn, like a print held by its top swinging
  float c = cos(uSpin), s = sin(uSpin);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vec2 px = uRect.xy + q;
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}
`,
  hoverPictureFrag = `
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix;    // 0 picture A, 1 picture B
uniform vec2 uCropA;
uniform vec2 uCropB;
uniform float uAlpha;
uniform vec4 uRect;
uniform vec4 uLiveAB;  // the two pictures alive: seed A, aspect A, seed B, aspect B
uniform vec4 uPageAB;  // the window's share of the page A, has a mask A, the same for B
uniform sampler2D uMaskA;
uniform sampler2D uMaskB;
uniform float uLive;
varying vec2 vUv;
varying vec2 vFlowA;
varying vec2 vFlowB;
${liveAtGlsl}
// (as src/ribbon.ts reads a card's website)
vec3 site(sampler2D tex, sampler2D mask, vec2 st, float seed, float asp, float f, float hm, vec2 flow) {
  vec2 ps = pageUV(st, f, seed);
  float amt = uLive * hm * texture2D(mask, ps).r;
  vec3 c = texture2D(tex, liveAt(ps, asp * f, seed, amt, flow)).rgb;
  return c + vec3(1.0, 0.98, 0.95) * liveSheen(st, seed, amt) * (0.3 + 0.7 * smoothstep(0.2, 0.85, dot(c, vec3(0.3, 0.59, 0.11))));
}
void main() {
  vec2 sa = (vUv - 0.5) * uCropA + 0.5;
  vec2 sb = (vUv - 0.5) * uCropB + 0.5;
  // (round 110: each only while it shows)
  vec3 a = uMix < 1.0 ? site(uA, uMaskA, sa, uLiveAB.x, uLiveAB.y, uPageAB.x, uPageAB.y, vFlowA) : vec3(0.0);
  vec3 b = uMix > 0.0 ? site(uB, uMaskB, sb, uLiveAB.z, uLiveAB.w, uPageAB.z, uPageAB.w, vFlowB) : vec3(0.0);
  vec3 c = mix(a, b, uMix);
  vec2 q = abs(vUv - 0.5) * uRect.zw - (uRect.zw * 0.5 - 6.0);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0;
  gl_FragColor = vec4(c, uAlpha * clamp(0.5 - d, 0.0, 1.0));
}
`,
  STAR_COUNT = 900,
  neonPaletteGlsl = `
vec3 neon(float i) {
  return i < 0.5 ? vec3(0.0, 1.0, 0.82) : i < 1.5 ? vec3(0.15, 0.8, 1.0) : i < 2.5 ? vec3(0.35, 0.55, 1.0) : vec3(0.4, 1.0, 0.55);
}
// on the light page: clean light neon (no deep blue: on white it looked
// like dust), cyan, teal, lilac, mint
vec3 neonL(float i) {
  return i < 0.5 ? vec3(0.0, 0.78, 1.0) : i < 1.5 ? vec3(0.0, 0.84, 0.72) : i < 2.5 ? vec3(0.62, 0.48, 1.0) : vec3(0.3, 0.9, 0.58);
}
`,
  starVert = `
attribute vec4 aStar;  // x, y (0..1 of the screen), depth phase, seed
uniform vec2  uView;   // px
uniform float uTime;
uniform float uDpr;
uniform float uOpen;
uniform vec2  uMouse;  // px (far away when there is none)
uniform vec2  uPar;    // the pointer from the middle, -1..1 (eased)
uniform vec4  uAvoid;  // the names' box, px
uniform float uLight;
varying float vA;
varying vec3  vCol;
varying float vGlint;
${neonPaletteGlsl}
void main() {
  float s = aStar.w;
  float kind = fract(s * 5.7);             // < 0.32 pollen, > 0.95 glint, else star
  bool dust = kind < 0.32;
  vGlint = kind > 0.95 ? 1.0 : 0.0;
  vec2 C = uView * 0.5;
  vec2 base = aStar.xy * uView;
  // the flight: depth runs from far to near, over about a minute
  float z = fract(aStar.z + uTime * (0.012 + 0.01 * fract(s * 3.1)));
  float d = dust ? aStar.z : z;
  vec2 p = dust ? base : C + (base - C) * mix(0.55, 1.5, z);
  float life = dust ? 1.0 : smoothstep(0.0, 0.2, z) * smoothstep(1.0, 0.8, z);
  // pollen drifts on slow swirls
  if (dust) {
    float t = uTime * (0.12 + 0.1 * fract(s * 9.1));
    p += vec2(sin(t + s * 31.0) + 0.5 * sin(t * 2.3 + s * 7.0), cos(t * 0.8 + s * 17.0) + 0.5 * cos(t * 1.7 + s * 3.0)) * (18.0 + 30.0 * fract(s * 2.3));
  } else {
    p += vec2(sin(uTime * 0.05 + s * 6.28), cos(uTime * 0.04 + s * 5.1)) * (4.0 + 8.0 * d);
  }
  // depth against the pointer
  p -= uPar * (5.0 + 26.0 * d);
  // the wake round the pointer
  vec2 to = p - uMouse;
  float R = 150.0;
  float near = exp(-dot(to, to) / (R * R));
  p += normalize(to + 1e-3) * near * (22.0 + 34.0 * d);
  // few and faint over the names
  vec2 q = clamp(p, uAvoid.xy, uAvoid.zw);
  float keep = mix(0.1, 1.0, smoothstep(6.0, 70.0, length(p - q)));
  float tw = 0.5 + 0.5 * sin(uTime * (0.7 + s * 2.6) + s * 41.0);
  tw = mix(tw, 1.0, near);
  // a glint swells now and then
  float g = vGlint * pow(max(0.0, sin(uTime * (0.35 + s * 0.4) + s * 50.0)), 6.0);
  vA = keep * uOpen * life * mix(0.3, 1.0, d) * (0.35 + 0.65 * tw) * (1.0 + 0.8 * near + 1.5 * g) * mix(1.4, 1.3, uLight);
  float k = floor(fract(s * 7.13) * 4.0);
  vec3 cold = mix(vec3(0.82, 0.88, 1.0), neon(k), step(0.62, fract(s * 3.7)) * 0.75);
  if (dust) cold = mix(neon(k), vec3(1.0), 0.25);
  vCol = mix(cold, dust ? mix(neonL(k), vec3(1.0), 0.2) : neonL(k), uLight);
  float size = dust ? 1.1 + 1.6 * fract(s * 4.3) : 1.3 + 3.2 * d * d;
  size = mix(size, 9.0 + 10.0 * d, g);
  gl_PointSize = (size + near * 2.5) * uDpr * mix(1.0, 1.75, uLight);
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
}
`,
  starFrag = `
uniform float uLight;
varying float vA;
varying vec3  vCol;
varying float vGlint;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c) * 4.0;
  // (on the light page a softer, wider glow round a clear core: soft, not
  // smudged)
  float a = exp(-r2 * mix(5.0, 7.0, uLight)) + exp(-r2 * mix(1.4, 1.8, uLight)) * mix(0.3, 0.5, uLight);
  // the glint's four points
  if (vGlint > 0.5) {
    vec2 ac = abs(c) * 2.0;
    a = exp(-r2 * 18.0) * 1.2 + (exp(-ac.x * 14.0) * exp(-ac.y * 2.2) + exp(-ac.y * 14.0) * exp(-ac.x * 2.2)) * 0.7 + exp(-r2 * 3.0) * 0.15;
  }
  a *= vA;
  if (a < 0.003) discard;
  // (round 106: premultiplied, the one blend for both looks: on the dark
  // page its light adds up (no alpha: nothing under it is covered), on the
  // light one it is colour laid on (src: starMat))
  a = min(a, 1.0);
  gl_FragColor = vec4(vCol * a, a * step(0.5, uLight));
}
`,
  makeInkTexture = (i) => {
    let e = new THREE.CanvasTexture(i);
    return (e.colorSpace = THREE.NoColorSpace), (e.minFilter = THREE.LinearFilter), (e.generateMipmaps = !1), e;
  },
  FullListView = class {
    constructor(e, t, n = () => {}) {
      this.renderer = e;
      this.onPoint = n;
      this.rt = new THREE.WebGLRenderTarget(4, 4, {
        depthBuffer: !1,
      });
      this.scene = new THREE.Scene();
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.canvas = document.createElement("canvas");
      this.items = [];
      this.hovered = -1;
      this.open = 0;
      this.W = 1;
      this.H = 1;
      this.dpr = 1;
      this.bg = new THREE.Color(0, 0, 0);
      this.time = 0;
      this.par = new THREE.Vector2();
      this.ptr = {
        x: 0,
        y: 0,
        seen: !1,
      };
      this.lens = {
        x: 0,
        y: 0,
        k: 0,
      };
      this.fl = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        show: 0,
        mix: 0,
        cur: -1,
        a: -1,
        b: -1,
        s: 0,
        sv: 0,
        spin: 0,
        spinV: 0,
      };
      this.pointed = -1;
      this.aspects = [];
      this.pages = [];
      this.masks = [];
      this.loaded = {
        A: -1,
        B: -1,
      };
      this.seeds = PROJECTS.map((e) => seedFromPath(e.takes[0].src));
      this.boxes = [];
      this.was = null;
      this.spare = document.createElement("canvas");
      this.el = document.getElementById("full");
      let s = this.el.querySelector(".full-names");
      PROJECTS.forEach((c, h) => {
        let u = document.createElement("button");
        if (
          ((u.type = "button"),
          (u.className = "full-name"),
          (u.textContent = localizedProject(c).title),
          u.addEventListener("click", (f) => t(h, f.clientX || innerWidth / 2, f.clientY || innerHeight / 2)),
          u.addEventListener("focus", () => u.matches(":focus-visible") && this.hover(h)),
          u.addEventListener("blur", () => this.hover(-1)),
          s.appendChild(u),
          this.items.push(u),
          h < PROJECTS.length - 1)
        ) {
          let f = document.createElement("span");
          (f.className = "full-sep"), f.setAttribute("aria-hidden", "true"), (f.textContent = "\xB7"), s.appendChild(f);
        }
      }),
        (this.tex = makeInkTexture(this.canvas)),
        (this.u = {
          uTex: {
            value: this.tex,
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uTop: {
            value: new Array(MAX_NAME_ROWS).fill(0),
          },
          uBot: {
            value: new Array(MAX_NAME_ROWS).fill(0),
          },
          uN: {
            value: 0,
          },
          uOpen: {
            value: 0,
          },
          uSpan: {
            value: 1,
          },
          uDots: {
            value: 0,
          },
          uLens: {
            value: new THREE.Vector4(),
          },
          uPoint: {
            value: new THREE.Vector4(1, 1, 0, 0),
          },
          uFocus: {
            value: new THREE.Vector4(1, 1, 0, 0),
          },
        });
      let r = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          vertexShader: fullListVert,
          fragmentShader: fullListNamesFrag,
          uniforms: this.u,
          depthTest: !1,
          transparent: !0,
          blending: THREE.CustomBlending,
          blendEquation: THREE.AddEquation,
          blendSrc: THREE.OneMinusDstColorFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
        }),
      );
      (r.frustumCulled = !1),
        (r.renderOrder = 1),
        (this.pic = {
          uA: {
            value: null,
          },
          uB: {
            value: null,
          },
          uMix: {
            value: 0,
          },
          uCropA: {
            value: new THREE.Vector2(1, 1),
          },
          uCropB: {
            value: new THREE.Vector2(1, 1),
          },
          uAlpha: {
            value: 0,
          },
          uRect: {
            value: new THREE.Vector4(),
          },
          uVel: {
            value: new THREE.Vector2(),
          },
          uLiveAB: {
            value: new THREE.Vector4(0, 1.5, 0, 1.5),
          },
          uPageAB: {
            value: new THREE.Vector4(1, 0, 1, 0),
          },
          uMaskA: {
            value: null,
          },
          uMaskB: {
            value: null,
          },
          uLive: {
            value: LIVE_AMOUNT,
          },
          uLiveT: liveTimeUniform,
          uSpin: {
            value: 0,
          },
          uView: {
            value: new THREE.Vector2(1, 1),
          },
        });
      let a = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1, 20, 20),
        new THREE.ShaderMaterial({
          vertexShader: hoverPictureVert,
          fragmentShader: hoverPictureFrag,
          uniforms: this.pic,
          depthTest: !1,
          transparent: !0,
        }),
      );
      a.frustumCulled = !1;
      let o = new THREE.BufferGeometry(),
        l = new Float32Array(STAR_COUNT * 4);
      for (let c = 0; c < STAR_COUNT; c++)
        (l[c * 4] = Math.random()),
          (l[c * 4 + 1] = Math.random()),
          (l[c * 4 + 2] = Math.pow(Math.random(), 2.2)),
          (l[c * 4 + 3] = Math.random());
      o.setAttribute("aStar", new THREE.BufferAttribute(l, 4)),
        o.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STAR_COUNT * 3), 3)),
        (this.sky = {
          uView: {
            value: new THREE.Vector2(1, 1),
          },
          uTime: {
            value: 0,
          },
          uDpr: {
            value: 1,
          },
          uOpen: {
            value: 0,
          },
          uMouse: {
            value: new THREE.Vector2(-1e4, -1e4),
          },
          uPar: {
            value: new THREE.Vector2(),
          },
          uAvoid: {
            value: new THREE.Vector4(-1, -1, -1, -1),
          },
          uLight: {
            value: 0,
          },
        }),
        (this.starMat = new THREE.ShaderMaterial({
          vertexShader: starVert,
          fragmentShader: starFrag,
          uniforms: this.sky,
          depthTest: !1,
          depthWrite: !1,
          transparent: !0,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
        })),
        (this.stars = new THREE.Points(o, this.starMat)),
        (this.stars.frustumCulled = !1),
        (this.stars.renderOrder = -1),
        this.scene.add(this.stars),
        this.scene.add(a),
        this.scene.add(r),
        this.items.forEach((c, h) => {
          c.addEventListener("pointerenter", (u) => u.pointerType === "mouse" && this.point(h)),
            c.addEventListener("pointerleave", (u) => u.pointerType === "mouse" && this.point(-1));
        }),
        window.addEventListener("pointermove", (c) => {
          (this.ptr.x = c.clientX),
            (this.ptr.y = c.clientY),
            this.ptr.seen || ((this.ptr.seen = !0), (this.fl.x = c.clientX), (this.fl.y = c.clientY));
        });
    }
    get materials() {
      return sceneMaterials(this.scene);
    }
    setTheme(e, t) {
      this.bg.setRGB(e[0], e[1], e[2]), (this.sky.uLight.value = t);
    }
    point(e) {
      if (((this.pointed = e), this.hover(e), this.marks(), e < 0)) return;
      this.onPoint(e);
      let t = this.fl;
      t.cur < 0 || t.show < 0.05
        ? (Object.assign(t, {
            x: this.ptr.x,
            y: this.ptr.y,
            vx: 0,
            vy: 0,
            s: 0,
            sv: 0,
            spin: 0,
            spinV: 0,
          }),
          (t.a = e),
          (t.mix = 0),
          this.setPic("A", e))
        : e !== t.cur &&
          ((t.sv -= 2.2), t.mix < 0.5 ? ((t.b = e), this.setPic("B", e)) : ((t.a = e), this.setPic("A", e))),
        (t.cur = e);
    }
    setPic(e, t) {
      let n = PROJECTS[t].takes[0],
        s = maskPathFor(n.src);
      Promise.all([loadPicture(n.src), s ? loadPicture(s) : null]).then(([r, a]) => {
        (this.aspects[t] = n.page ? n.w / n.h : r.aspect),
          (this.pages[t] = n.page ? n.h / n.page : 1),
          (this.masks[t] = a ? a.tex : null),
          (e === "A" ? this.fl.a : this.fl.b) === t &&
            ((this.pic[`u${e}`].value = r.tex), (this.pic[`uMask${e}`].value = this.masks[t]), (this.loaded[e] = t));
      });
    }
    film(e, t) {
      for (let n of ["A", "B"]) this.loaded[n] === e && this.pic[`u${n}`].value !== t && (this.pic[`u${n}`].value = t);
    }
    moving() {
      let e = this.fl,
        t = this.lens.k;
      return (
        (e.show > 0.01 && e.show < 0.99) ||
        Math.abs(e.vx) + Math.abs(e.vy) > 2 ||
        Math.abs(e.sv) > 0.01 ||
        (e.mix > 0.01 && e.mix < 0.99) ||
        (t > 0 && t < NAME_SWELL.k)
      );
    }
    update(e) {
      let t = this.fl;
      this.time += e;
      let n = this.sky;
      (n.uTime.value = REDUCED ? 0 : this.time),
        (n.uOpen.value = this.open),
        this.ptr.seen &&
          !REDUCED &&
          (n.uMouse.value.set(this.ptr.x, this.ptr.y),
          (this.par.x += ((this.ptr.x / this.W) * 2 - 1 - this.par.x) * damp(3, e)),
          (this.par.y += ((this.ptr.y / this.H) * 2 - 1 - this.par.y) * damp(3, e)),
          n.uPar.value.copy(this.par));
      let s = this.lens,
        r = this.pointed >= 0 && this.open > 0.5 && !REDUCED ? NAME_SWELL.k : 0;
      (s.k = Math.abs(r - s.k) < 0.001 ? r : s.k + (r - s.k) * damp(r ? 9 : 7, e)),
        (s.x += (this.ptr.x - s.x) * (s.k > 0.001 ? damp(18, e) : 1)),
        (s.y += (this.ptr.y - s.y) * (s.k > 0.001 ? damp(18, e) : 1)),
        this.u.uLens.value.set(s.x, s.y, Math.min(126, Math.max(72, this.H * 0.096)), s.k);
      let a = this.loaded.A === t.cur || this.loaded.B === t.cur,
        o = this.pointed >= 0 && this.open > 0.5 && (a || t.show > 0.05);
      (t.show += ((o ? 1 : 0) - t.show) * damp(o ? 7 : 10, e)),
        this.pic.uLiveAB.value.set(
          this.seeds[t.a] ?? 0,
          this.aspects[t.a] ?? 1.5,
          this.seeds[t.b] ?? 0,
          this.aspects[t.b] ?? 1.5,
        ),
        this.pic.uPageAB.value.set(
          this.pages[t.a] ?? 1,
          this.masks[t.a] ? 1 : 0,
          this.pages[t.b] ?? 1,
          this.masks[t.b] ? 1 : 0,
        );
      let l =
        t.cur === t.b && this.loaded.B === t.b ? 1 : t.cur === t.a && this.loaded.A === t.a ? 0 : t.mix > 0.5 ? 1 : 0;
      t.mix += (l - t.mix) * damp(9, e);
      let c = Math.max(1, Math.ceil(e / (1 / 120))),
        h = Math.min(e, 0.1) / c;
      for (let g = 0; g < c; g++) {
        REDUCED
          ? ((t.x = this.ptr.x), (t.y = this.ptr.y), (t.vx = t.vy = 0))
          : ((t.vx += (110 * (this.ptr.x - t.x) - 10 * t.vx) * h),
            (t.vy += (110 * (this.ptr.y - t.y) - 10 * t.vy) * h),
            (t.x += t.vx * h),
            (t.y += t.vy * h)),
          (t.sv += (170 * (t.show - t.s) - 12 * t.sv) * h),
          (t.s += t.sv * h);
        let p = Math.max(-0.22, Math.min(0.22, t.vx * 12e-5));
        (t.spinV += (90 * (p - t.spin) - 9 * t.spinV) * h), (t.spin += t.spinV * h);
      }
      let u = this.aspects[t.cur] ?? 1.5,
        f = Math.min(this.W * 0.3, 460) * Math.max(0, 0.7 + 0.3 * t.s),
        d = f / u;
      this.pic.uRect.value.set(t.x, t.y, f, d), this.pic.uView.value.set(this.W, this.H);
      let m = (g) => Math.max(-3e3, Math.min(3e3, g));
      this.pic.uVel.value.set(REDUCED ? 0 : m(t.vx), REDUCED ? 0 : m(t.vy)),
        (this.pic.uSpin.value = REDUCED ? 0 : t.spin),
        (this.pic.uAlpha.value = t.show),
        (this.pic.uMix.value = t.mix),
        this.cover(this.pic.uCropA.value, t.a, u),
        this.cover(this.pic.uCropB.value, t.b, u);
    }
    cover(e, t, n) {
      let s = this.aspects[t] ?? 1.5;
      s > n ? e.set(n / s, 1) : e.set(1, s / n);
    }
    hover(e) {
      (this.hovered = e), this.marks();
    }
    marks() {
      let e = [1, 1, 0, 0],
        t = this.boxes[this.pointed] ?? e;
      this.u.uPoint.value.set(t[0], t[1], t[2], t[3]);
      let n = this.pointed < 0 ? this.boxes[this.hovered] : void 0;
      this.u.uFocus.value.set(...(n ? [n[0] + 2, n[3] - 3, n[2] - 2, n[3] - 2] : e));
    }
    resize(e, t, n) {
      (this.W = e),
        (this.H = t),
        (this.dpr = n),
        this.rt.setSize(Math.round(e * n), Math.round(t * n)),
        this.u.uRes.value.set(e, t),
        this.sky.uView.value.set(e, t),
        (this.sky.uDpr.value = n),
        this.stars.geometry.setDrawRange(0, Math.min(STAR_COUNT, Math.round((e * t) / 1500))),
        this.paint();
    }
    rename(e = !1) {
      e &&
        (this.letGo(),
        (this.was = {
          canvas: this.canvas,
          tex: this.tex,
        }),
        (this.canvas = this.spare),
        (this.tex = makeInkTexture(this.canvas)),
        (this.u.uTex.value = this.tex)),
        PROJECTS.forEach((t, n) => (this.items[n].textContent = localizedProject(t).title)),
        this.paint();
    }
    showOld(e) {
      this.u.uTex.value = e && this.was ? this.was.tex : this.tex;
    }
    letGo() {
      this.was &&
        (this.was.tex.dispose(),
        (this.spare = this.was.canvas),
        (this.spare.width = this.spare.height = 1),
        (this.was = null));
    }
    paint() {
      let { W: e, H: t, dpr: n } = this,
        s = this.canvas,
        r = Math.round(e * n),
        a = Math.round(t * n);
      (r !== s.width || a !== s.height) && ((s.width = r), (s.height = a), this.tex.dispose());
      let o = s.getContext("2d");
      o.setTransform(n, 0, 0, n, 0, 0),
        (o.fillStyle = "#000"),
        o.fillRect(0, 0, e, t),
        (o.globalCompositeOperation = "lighter");
      let l = this.el.getBoundingClientRect(),
        c = [...this.el.querySelectorAll(".full-name, .full-sep")],
        h = [],
        u = [],
        f = [],
        d = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
      for (let g of c) {
        let p = g.getBoundingClientRect(),
          v = getComputedStyle(g);
        (o.font = `${v.fontWeight} ${v.fontSize} ${v.fontFamily}`),
          (o.letterSpacing = v.letterSpacing === "normal" ? "0px" : v.letterSpacing);
        let _ = this.items.indexOf(g);
        (o.fillStyle = g.classList.contains("full-sep") ? "#00ff00" : "#ff0000"), (o.textBaseline = "alphabetic");
        let T = o.measureText("Hg"),
          y = T.fontBoundingBoxAscent,
          b = T.fontBoundingBoxDescent,
          w = p.left - l.left,
          M = p.top - l.top;
        (d[0] = Math.min(d[0], w)),
          (d[1] = Math.min(d[1], M)),
          (d[2] = Math.max(d[2], w + p.width)),
          (d[3] = Math.max(d[3], M + p.height));
        let x = g.textContent || "",
          E = w + parseFloat(v.paddingLeft || "0");
        o.fillText(x, E, M + (p.height - (y + b)) / 2 + y),
          _ >= 0 && (this.boxes[_] = [w, M, w + p.width, M + p.height]);
        let R = Math.round(M),
          I = h.findIndex((D) => Math.abs(D - R) < 4);
        I < 0 && ((I = h.push(R) - 1), u.push(Math.round(M + p.height) + 2), f.push(0));
        let L = 0;
        for (let D = 0; D < x.length; D++) {
          let F = o.measureText(x.slice(0, D + 1)).width;
          (o.fillStyle = `rgb(0,0,${Math.min(255, f[I]++)})`), o.fillRect(E + L, M, F - L, p.height), (L = F);
        }
      }
      o.globalCompositeOperation = "source-over";
      let m = h.map((g, p) => [g, u[p]]).sort((g, p) => g[0] - p[0]);
      m.slice(0, MAX_NAME_ROWS).forEach(([g, p], v) => {
        (this.u.uTop.value[v] = g), (this.u.uBot.value[v] = p);
      }),
        (this.u.uN.value = Math.min(MAX_NAME_ROWS, m.length)),
        (this.u.uSpan.value = (this.u.uN.value - 1) * 0.1 + Math.max(0, ...f) * 0.012 + 0.12),
        d[0] < d[2] && this.sky.uAvoid.value.set(d[0], d[1], d[2], d[3]),
        this.marks(),
        (this.tex.needsUpdate = !0);
    }
    render() {
      this.u.uOpen.value = REDUCED ? (this.open > 0 ? 1 : 0) : this.open;
      let e = Math.min(1, Math.max(0, (this.open - 0.82) / 0.18));
      (this.u.uDots.value = REDUCED ? (this.open > 0 ? 1 : 0) : e * e * (3 - 2 * e)),
        this.renderer.setRenderTarget(this.rt),
        this.renderer.setClearColor(this.bg, 1),
        this.renderer.clear(),
        this.renderer.render(this.scene, this.cam);
    }
    setInteractive(e) {
      (this.el.hidden = !1),
        this.el.classList.toggle("on", e),
        this.el.setAttribute("aria-hidden", e ? "false" : "true");
      for (let t of this.items) t.tabIndex = e ? 0 : -1;
      if (e)
        for (let t of PROJECTS) {
          loadPicture(t.takes[0].src);
          let n = maskPathFor(t.takes[0].src);
          n && loadPicture(n);
        }
      e || this.point(-1);
    }
  };
gsap.registerPlugin(SplitText, CustomEase);
CustomEase.create("hc.out", "0.16, 1, 0.3, 1");
CustomEase.create("hc.in", "0.7, 0, 0.84, 0");
gsap.defaults({
  ease: "hc.out",
  duration: 0.6,
});
var splitByElement = new Map();
function splitIntoLines(i) {
  revertSplit(i);
  let e = SplitText.create(i, {
    type: "lines,words,chars",
    linesClass: "ln",
    wordsClass: "wd",
    charsClass: "ch",
    aria: "auto",
  });
  return splitByElement.set(i, e), e.lines;
}
var splitTargetsIn = (i) => [...(i.matches("[data-split]") ? [i] : []), ...i.querySelectorAll("[data-split]")],
  preparedReveals = new Map();
function prepareTextReveal(i, e = 75, t = 0, n = 1) {
  REDUCED ||
    (preparedReveals.get(i)?.tl.kill(),
    preparedReveals.set(i, {
      w: i.clientWidth,
      tl: buildTextRevealTimeline(i, e, t, 0, !0, n),
    }));
}
function playTextReveal(i, e = 0, t = 75, n = 0, s = 1) {
  gsap.killTweensOf(i),
    gsap.set(i, {
      opacity: 1,
      y: 0,
    });
  let r = preparedReveals.get(i);
  return (
    preparedReveals.delete(i),
    r && r.w === i.clientWidth
      ? (e > 0 ? gsap.delayedCall(e / 1e3, () => void r.tl.play()) : r.tl.play(), r.tl)
      : (r?.tl.kill(), buildTextRevealTimeline(i, t, n, e, !1, s))
  );
}
function buildTextRevealTimeline(i, e, t, n = 0, s = !1, r = 1) {
  let a = gsap.timeline({
    delay: n / 1e3,
    paused: s,
  });
  if (REDUCED)
    return (
      a.from(i, {
        opacity: 0,
        duration: 0.2,
        ease: "none",
      }),
      a
    );
  let o = 0,
    l = splitTargetsIn(i);
  for (let h of l) {
    let u = splitIntoLines(h),
      f = 0.18 * (parseFloat(getComputedStyle(h).fontSize) || 16);
    u.forEach((d) => {
      let m = (o * e + (o > 0 ? t : 0)) / 1e3,
        g = [...d.querySelectorAll(".ch")],
        p = Math.min(0.022, 0.6 / Math.max(1, g.length)) * r,
        v = p * Math.max(0, g.length - 1);
      a.fromTo(
        d,
        {
          y: f,
        },
        {
          y: 0,
          duration: v + 0.5 * r,
          ease: "power2.out",
        },
        m,
      ),
        g.length
          ? a.fromTo(
              g,
              {
                opacity: 0,
              },
              {
                opacity: 1,
                duration: 0.42 * r,
                ease: "power2.out",
                stagger: {
                  each: p,
                },
              },
              m,
            )
          : a.fromTo(
              d,
              {
                opacity: 0,
              },
              {
                opacity: 1,
                duration: 0.42 * r,
                ease: "power2.out",
              },
              m,
            ),
        o++;
    });
  }
  let c = [...i.querySelectorAll("[data-fade]")];
  if (c.length) {
    gsap.killTweensOf(c);
    let h = (o * e + (o > 1 ? t : 0)) / 1e3;
    c.forEach((u, f) => {
      f > 0 && (h += (parseFloat(u.dataset.fade || "") || 0.06) * r),
        a.fromTo(
          u,
          {
            y: 6,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.7 * r,
            ease: "power3.out",
          },
          h,
        );
    });
  }
  return (
    a.eventCallback("onComplete", () => {
      for (let h of l) revertSplit(h);
    }),
    a
  );
}
function fadeOutText(i, e = 260) {
  let t = (REDUCED ? 120 : e) / 1e3;
  return gsap.timeline().to(
    i,
    {
      opacity: 0,
      y: -4,
      duration: t,
      ease: "power2.in",
    },
    0,
  );
}
function clearTextReveal(i) {
  let e = [i, ...i.querySelectorAll(".ln, .wd, .ch, [data-fade]")];
  gsap.killTweensOf(e);
  let t = e.filter((n) => n.style.opacity || n.style.transform);
  t.length &&
    gsap.set(t, {
      clearProps: "opacity,transform",
    });
}
function revertSplitsIn(i) {
  for (let e of splitTargetsIn(i)) revertSplit(e);
}
function revertSplit(i) {
  splitByElement.get(i)?.revert(), splitByElement.delete(i);
}
var SHEET_FOV = 40,
  setUniformIfChanged2 = (i, e) => void (i.value !== e && (i.value = e)),
  SCROLL_IN = {
    FROM: 0.9,
    T: 1,
    FADE: 0.3,
    CASCADE: 0.28,
  },
  sheetPictureVert = `
uniform vec2  uView;
uniform vec2  uPos;     // centre (px, y down)
uniform vec2  uBox;     // size (px)
uniform float uPull;    // -1..1: the scroll's speed
uniform float uMove;    // 0 still, 1 flowing: the bend comes only with the scroll
uniform float uScrollPx;
uniform vec2  uEdges;   // top and bottom of the sheet (px)
uniform float uWob;     // ring after landing
uniform float uTime;
varying vec2 vUv;
varying float vBend;
varying float vY;       // its height on the screen (px, y down)
// (round 110) its picture's flow at this point (src/core/live.ts), for its
// pixels
uniform vec2  uCrop;
uniform float uAspect;
uniform float uSeed;
uniform float uAmt;
uniform float uPageF;
${liveFlowGlsl}
varying vec2 vFlow;
void main() {
  vUv = uv;
  vFlow = uAmt > 0.0 ? liveFlow(pageUV((uv - 0.5) * uCrop + 0.5, uPageF, uSeed), uAspect * uPageF, uSeed) : vec2(0.0);
  vec2 px = uPos + (uv - 0.5) * uBox * vec2(1.0, -1.0);
  vY = px.y;
  // THE BEND (ProjectPage's "k\u0131vr\u0131lma", its locked tuning): every vertex
  // follows a depth curve at its own screen height, a real bend, not a
  // shift. A wide bump at the middle of the sheet and a wave dragged along
  // by the scroll, its height growing with the speed; both weighted by the
  // motion, so a still page is flat and the curve rises only as it flows.
  float hgt = uEdges.y - uEdges.x;
  float fy = (px.y - uEdges.x) / hgt;
  float gt = fy - 0.5;
  float bump = hgt * 0.145 * exp(-gt * gt) * uMove;
  float ph = fy * 6.8 + uScrollPx * 2.1 * 0.001;
  float wave = hgt * 0.175 * abs(uPull) * sin(ph);
  // (into the depth, away from you, as on ProjectPage: the pictures never
  // grow past the canvas)
  float z = -(bump + wave);
  vBend = clamp(cos(ph) * abs(uPull) * 2.0 - 2.0 * gt * exp(-gt * gt) * 0.87, -1.0, 1.0) * uMove;
  float nx = uv.x - 0.5;
  z += uWob * uBox.y * 0.07 * sin(nx * 6.2832 + uTime * 11.0) * sin(uv.y * 3.14159);
  vec3 w = vec3(px.x - uView.x * 0.5, uView.y * 0.5 - px.y, z);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`,
  sheetPictureFrag = `
uniform sampler2D uTex;
uniform vec2 uCrop;
uniform float uAlpha;
uniform float uHas;
uniform vec3  uWait;  // a picture on its way: a pale (or dark) card
uniform vec2  uBox;   // the box (px), for its corners
uniform float uAspect;  // the picture's own shape
uniform float uSeed;
uniform float uAmt;     // how alive (src/core/live.ts)
uniform sampler2D uMask;
uniform float uHasMask;
uniform float uPageF;   // a website: the window's share of its page
// (phones, round 48) where the pictures come out from under the type and
// where they go into the foot of the sheet: gone at x, whole at y; whole at
// z, gone at w (px, y down; out of reach on a computer)
uniform vec4  uFade;
// (round 75) the canvas it shows in: its box (CSS px, y down), and its sides'
// bow (px), how far the scroll draws it in, its corners (px) and the device
// px to a CSS px: inside the canvas's own edges as they bend (src/ribbon.ts
// uStretch, uSqueeze), not inside a straight line short of them
uniform vec4  uClipB;
uniform vec4  uClipK;
uniform vec2  uView;
varying vec2 vUv;
varying float vBend;
varying float vY;
varying vec2 vFlow;
${liveAtGlsl}
void main() {
  vec2 t = (vUv - 0.5) * uCrop + 0.5;
  // alive (a website only where its picture is)
  vec2 ps = pageUV(t, uPageF, uSeed);
  float amt = uAmt * (uHasMask > 0.5 ? texture2D(uMask, ps).r : 1.0);
  // (round 59: arriving late, it comes into focus: a blur that clears,
  // from the picture's own smaller copies)
  float blur = 4.0 * (1.0 - uHas);
  vec3 ph = texture2D(uTex, liveAt(ps, uAspect * uPageF, uSeed, amt, vFlow), blur).rgb;
  ph += vec3(1.0, 0.98, 0.95) * liveSheen(t, uSeed, amt) * (0.3 + 0.7 * smoothstep(0.2, 0.85, dot(ph, vec3(0.3, 0.59, 0.11))));
  // a picture still on its way is a pale card; it comes up when it arrives
  vec3 c = mix(uWait, ph, uHas);
  // the bend's light: a faint brightening and shading along the curve
  c *= 1.0 + 0.06 * vBend;
  // every picture has softly rounded corners (3 px)
  vec2 q = abs(vUv - 0.5) * uBox - (uBox * 0.5 - 3.0);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 3.0;
  float m = clamp(0.5 - d, 0.0, 1.0);
  m *= smoothstep(uFade.x, uFade.y, vY) * (1.0 - smoothstep(uFade.z, uFade.w, vY));
  vec2 fp = vec2(gl_FragCoord.x, uView.y * uClipK.w - gl_FragCoord.y) / uClipK.w;
  float sv = sin(3.14159 * clamp((fp.y - uClipB.y) / max(uClipB.w, 1.0), 0.0, 1.0));
  vec2 hc = vec2(uClipB.z * 0.5 - uClipK.y * uClipB.z * 0.014 * (0.5 + 0.5 * sv), uClipB.w * 0.5 - uClipK.y * uClipB.w * 0.006);
  vec2 qc = abs(fp - vec2(uClipB.x + uClipB.z * 0.5 + uClipK.x * sv, uClipB.y + uClipB.w * 0.5)) - (hc - uClipK.z);
  float dc = length(max(qc, 0.0)) + min(max(qc.x, qc.y), 0.0) - uClipK.z;
  m *= clamp(0.5 - dc * uClipK.w, 0.0, 1.0);
  gl_FragColor = vec4(c, uAlpha * m);
}
`;
function pageBox(i, e) {
  let t = i < 760,
    n = t ? 10 : Math.max(16, i * 0.033),
    s = t ? 10 : Math.max(14, e * 0.024);
  return {
    x: n,
    y: s,
    w: i - 2 * n,
    h: e - 2 * s,
  };
}
var SheetPage = class {
  constructor(e, t = "sheet") {
    this.renderer = e;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(SHEET_FOV, 1, 10, 2e4);
    this.project = null;
    this.takes = [];
    this.film0 = null;
    this.pics = [];
    this.geo = new THREE.PlaneGeometry(1, 1, 24, 24);
    this.sc = {
      target: 0,
      current: 0,
      vel: 0,
      period: 1,
      total: 1,
      touchY: null,
      touchT: 0,
      touchVel: 0,
      finger: !1,
    };
    this.glide = null;
    this.trail = [];
    this.pull = 0;
    this.move = 0;
    this.squeeze = 0;
    this.wob = 0;
    this.hero = null;
    this.heroIndex = 0;
    this.contentAlpha = 0;
    this.inT = -1;
    this.ringOff = 0;
    this.autoTo = null;
    this.W = 1;
    this.H = 1;
    this.rect = {
      x: 0,
      y: 0,
      w: 1,
      h: 1,
    };
    this.col = {
      x: 0,
      top: 0,
      w: 1,
      gap: 64,
    };
    this.narrow = !1;
    this.wait = new THREE.Vector3().setScalar(0.92);
    this.maxH = 1;
    this.clip = null;
    this.dash = NaN;
    this.progress = 0;
    this.printRing = () => {};
    this.keep = null;
    this.spare = [];
    this.all = {
      uView: {
        value: new THREE.Vector2(),
      },
      uScrollPx: {
        value: 0,
      },
      uEdges: {
        value: new THREE.Vector2(),
      },
      uTime: {
        value: 0,
      },
      uFade: {
        value: new THREE.Vector4(-1e6, -999999, 1e6, 1000001),
      },
    };
    this.fitKey = "";
    this.showing = !1;
    this.clipB = new THREE.Vector4();
    this.clipK = new THREE.Vector4();
    (this.el = document.getElementById(t)),
      (this.ringEl = this.el.querySelector(".sh-ring circle:not(.bg)")),
      (this.colEl = this.el.querySelector(".sh-col"));
  }
  scrollIn() {
    let e = this.sc,
      t = this.rect,
      n = e.target - SCROLL_IN.FROM * Math.max(1, t.y + t.h - this.col.top);
    if (
      ((e.current = n),
      (e.finger = !0),
      (this.glide = REDUCED
        ? null
        : {
            from: n,
            to: e.target,
            T: SCROLL_IN.T,
            t: 0,
            auto: !0,
          }),
      REDUCED && (e.current = e.target),
      (this.inT = 0),
      REDUCED)
    )
      return;
    let s = (3 * (e.target - n)) / SCROLL_IN.T;
    (e.vel = s), (this.pull = clamp(s / 1400, -1, 1)), (this.move = Math.min(1, Math.abs(s) / 500));
  }
  get stacked() {
    return this.narrow;
  }
  setPaper(e) {
    this.wait.setScalar(0.92 + (0.16 - 0.92) * e);
  }
  typeset(e) {
    (this.project = e), this.fill(e), this.layout();
  }
  load(e) {
    this.project = e;
    for (let t of this.pics) this.scene.remove(t.mesh), this.spare.push(t);
    (this.pics = []),
      (this.takes = e.takes.map((t) => {
        let n = pictureNow(t.src),
          s = maskPathFor(t.src),
          r = t.page ? t.h / t.page : 1,
          a = {
            tex: n?.tex ?? null,
            aspect: t.page ? t.w / t.h : (n?.aspect ?? t.w / t.h),
            shown: n ? 1 : 0,
            seed: seedFromPath(t.src),
            mask: null,
            amt: s ? 0 : LIVE_AMOUNT,
            pageF: r,
          };
        return (
          s &&
            loadPicture(s).then((o) => {
              (a.mask = o.tex), (a.amt = LIVE_AMOUNT);
            }),
          n ||
            loadPicture(t.src).then((o) => {
              (a.tex = o.tex), t.page || (a.aspect = o.aspect), this.layout();
            }),
          a
        );
      })),
      this.fill(e),
      (this.glide = null),
      (this.sc.target = this.sc.current = 0),
      (this.ringOff = 0),
      (this.autoTo = null),
      (this.heroIndex = 0),
      (this.inT = -1),
      this.layout();
  }
  kept() {
    if (!this.keep) {
      let e = this.addPic(0);
      this.scene.remove(e.mesh), this.pics.splice(this.pics.indexOf(e), 1), (this.keep = e.mesh);
    }
    return this.keep;
  }
  get materials() {
    return sceneMaterials(this.kept());
  }
  warm(e) {
    let t = this.kept();
    this.scene.add(t),
      this.renderer.setRenderTarget(e),
      this.renderer.render(this.scene, this.camera),
      this.scene.remove(t);
  }
  addPic(e) {
    let t = this.spare.pop();
    if (t)
      return (
        Object.assign(t, {
          take: e,
          y: 0,
          h: 0,
          w: 0,
        }),
        this.scene.add(t.mesh),
        this.pics.push(t),
        t
      );
    let n = this.all,
      s = {
        uView: n.uView,
        uPos: {
          value: new THREE.Vector2(),
        },
        uBox: {
          value: new THREE.Vector2(1, 1),
        },
        uPull: {
          value: 0,
        },
        uMove: {
          value: 0,
        },
        uScrollPx: n.uScrollPx,
        uEdges: n.uEdges,
        uWob: {
          value: 0,
        },
        uTime: n.uTime,
        uTex: {
          value: null,
        },
        uFade: n.uFade,
        uCrop: {
          value: new THREE.Vector2(1, 1),
        },
        uAlpha: {
          value: 0,
        },
        uHas: {
          value: 0,
        },
        uWait: {
          value: this.wait,
        },
        uAspect: {
          value: 1.5,
        },
        uSeed: {
          value: 0,
        },
        uAmt: {
          value: 0,
        },
        uMask: {
          value: null,
        },
        uHasMask: {
          value: 0,
        },
        uPageF: {
          value: 1,
        },
        uClipB: {
          value: this.clipB,
        },
        uClipK: {
          value: this.clipK,
        },
        uLiveT: liveTimeUniform,
      },
      r = new THREE.Mesh(
        this.geo,
        new THREE.ShaderMaterial({
          vertexShader: sheetPictureVert,
          fragmentShader: sheetPictureFrag,
          uniforms: s,
          transparent: !0,
          depthTest: !1,
        }),
      );
    (r.frustumCulled = !1), this.scene.add(r);
    let a = {
      mesh: r,
      u: s,
      take: e,
      y: 0,
      h: 0,
      w: 0,
    };
    return this.pics.push(a), a;
  }
  fill(e) {
    revertSplitsIn(this.el);
    let t = (r) => this.el.querySelector(r),
      n = localizedProject(e);
    (t(".sh-title").textContent = n.title), (t(".sh-text").textContent = n.text), (t(".sh-meta").innerHTML = "");
    let s = [n.place.toUpperCase(), ...e.meta, String(e.year)];
    for (let r of s) {
      let a = document.createElement("span");
      (a.className = "chip"), (a.dataset.fade = ""), (a.textContent = r), t(".sh-meta").appendChild(a);
    }
    t(".sh-count").textContent = takesLabel(e.takes.length);
  }
  resize(e, t) {
    (this.W = e),
      (this.H = t),
      (this.camera.aspect = e / t),
      this.camera.position.set(0, 0, t / 2 / Math.tan((SHEET_FOV * Math.PI) / 360)),
      this.camera.updateProjectionMatrix(),
      this.layout();
  }
  layout() {
    let { W: e, H: t } = this,
      n = (this.rect = pageBox(e, t));
    if (
      ((this.narrow = e < 760),
      Object.assign(this.el.style, {
        left: `${n.x}px`,
        top: `${n.y}px`,
        width: `${n.w}px`,
        height: `${n.h}px`,
      }),
      this.el.classList.toggle("narrow", this.narrow),
      this.fitCol(),
      this.narrow)
    ) {
      let c = this.colEl;
      this.col = {
        x: n.x + 16,
        top: n.y + c.offsetTop + c.offsetHeight + 18,
        w: n.w - 32,
        gap: 16,
      };
      let h = c.querySelector(".sh-social"),
        u = this.el.querySelector(".sh-nav");
      this.el.style.setProperty("--nav-y", `${c.offsetTop + h.offsetTop + (h.offsetHeight - u.offsetHeight) / 2}px`);
    } else
      this.col = {
        x: n.x + n.w * 0.415,
        top: n.y + 44,
        w: n.w * 0.5,
        gap: 64,
      };
    if (!this.takes.length) return;
    let s = this.takes.map((c) => this.col.w / c.aspect);
    this.maxH = Math.max(...s);
    let r = s.reduce((c, h) => c + h + this.col.gap, 0),
      a = n.h + 2 * (this.maxH + this.col.gap) + (this.col.top - n.y),
      o = Math.max(2, Math.ceil(a / r) + 1);
    for (; this.pics.length < o * this.takes.length; ) this.addPic(this.pics.length % this.takes.length);
    let l = 0;
    for (let c of this.pics) (c.w = this.col.w), (c.h = s[c.take]), (c.y = l), (l += c.h + this.col.gap);
    (this.sc.period = r), (this.sc.total = this.pics.length > 0 ? l : 1);
  }
  fitCol() {
    let e = this.colEl,
      t = this.el.querySelector(".sh-nav");
    if (this.el.hidden) return;
    let n = `${this.project?.slug}|${this.rect.w}x${this.rect.h}|${this.narrow}`;
    if (n === this.fitKey) return;
    this.fitKey = n;
    let s = 1;
    for (let r = 0; r < 5; r++) {
      e.style.setProperty("--sf", s.toFixed(3));
      let a = this.narrow ? this.rect.h * 0.55 - e.offsetTop : t.offsetTop - 14 - e.offsetTop,
        o = e.offsetHeight;
      if (o <= a) break;
      s = Math.max(0.5, s * Math.max(0.6, a / o) * 0.97);
    }
  }
  placed(e) {
    let t = this.sc,
      n = this.col.top - this.rect.y + this.maxH + this.col.gap,
      s = e.y - t.current,
      r = -n;
    return this.col.top + r + ((((s - r) % t.total) + t.total) % t.total);
  }
  pickHero() {
    let e = 1 / 0;
    this.pics.forEach((t, n) => {
      if (t.take !== 0) return;
      let s = Math.abs(this.placed(t) - this.col.top);
      s < e && ((e = s), (this.heroIndex = n));
    });
  }
  heroSlot() {
    let e = this.pics[this.heroIndex],
      t = this.takes[0],
      n = this.col.w;
    return e
      ? {
          x: this.col.x,
          y: this.placed(e),
          w: n,
          h: e.h,
        }
      : {
          x: this.col.x,
          y: this.col.top,
          w: n,
          h: n / (t ? t.aspect : 1.5),
        };
  }
  toFirst() {
    let e = this.sc,
      t = Math.round(e.current / e.period) * e.period,
      n = ((t % e.total) + e.total) % e.total,
      s = this.pics.findIndex((o) => o.take === 0 && Math.abs(o.y - n) < 0.5);
    s >= 0 && (this.heroIndex = s);
    let r = Math.abs(t - e.current);
    if (((e.touchVel = 0), r < 1)) return (e.target = e.current = t), (this.glide = null), 0;
    let a = clamp(0.42 + r / 2600, 0.42, 0.85);
    return (
      (e.finger = !0),
      (e.target = e.current),
      (this.glide = {
        from: e.current,
        to: t,
        T: a,
        t: 0,
      }),
      a
    );
  }
  wheel(e) {
    let t = e.deltaY;
    e.deltaMode === 1 ? (t *= 16) : e.deltaMode === 2 && (t *= this.H),
      (this.sc.finger = !1),
      (this.glide = null),
      (this.sc.target += t);
  }
  touchStart(e, t, n = !1) {
    let s = this.sc;
    (s.touchY = e),
      (s.touchT = t),
      (s.touchVel = 0),
      (s.finger = n),
      (this.glide = null),
      n && (s.target = s.current),
      (this.trail.length = 0),
      this.trail.push(t, s.target);
  }
  touchMove(e, t, n = 1.25) {
    let s = this.sc;
    if (s.touchY === null) return;
    let r = -(e - s.touchY) * (s.finger ? 1 : n);
    if (
      ((s.target += r), (s.touchVel = r / (Math.max(1, t - s.touchT) / 1e3)), (s.touchY = e), (s.touchT = t), s.finger)
    ) {
      let a = this.trail;
      for (a.push(t, s.target); a.length > 4 && t - a[2] > 100; ) a.splice(0, 2);
    }
  }
  touchEnd(e) {
    let t = this.sc;
    if (((t.touchY = null), !t.finger)) return;
    let n = this.trail;
    if (n.length < 4 || e - n[n.length - 2] >= 80) return;
    let s = (n[n.length - 1] - n[1]) / Math.max(0.016, (n[n.length - 2] - n[0]) / 1e3);
    Math.abs(s) > 30 &&
      (this.glide = {
        from: t.target,
        to: t.target + s * 0.68,
        T: 2.04,
        t: 0,
      });
  }
  update(e, t) {
    let n = this.sc,
      s = this.glide;
    if (s) {
      s.t += e;
      let _ = Math.min(1, s.t / s.T);
      (n.target = s.to + (s.from - s.to) * (1 - _) ** 3), s.auto && (this.autoTo = s.to), _ >= 1 && (this.glide = null);
    } else
      n.touchY === null &&
        !n.finger &&
        Math.abs(n.touchVel) > 1 &&
        ((n.target += n.touchVel * e), (n.touchVel *= Math.exp(-e * 3.5)));
    let r = n.current,
      a = n.target - n.current;
    if (Math.abs(a) > 0.01) {
      let _ = n.finger
        ? Math.abs(a) * (1 - Math.exp(-e / 0.05))
        : Math.max(Math.abs(a) * (1 - Math.exp(-e / 0.42)), 120 * e);
      n.current += Math.sign(a) * Math.min(Math.abs(a), _);
    } else n.current = n.target;
    let o = (n.current - r) / Math.max(e, 1e-4);
    n.vel += (o - n.vel) * damp(1 / 0.12, e);
    let l = REDUCED ? 0 : clamp(n.vel / 1400, -1, 1);
    this.pull += (l - this.pull) * damp(l * l > this.pull * this.pull ? 9 : 5.5, e);
    let c = REDUCED ? 0 : Math.min(1, Math.abs(n.vel) / 500);
    this.move += (c - this.move) * (1 - Math.exp(-e * 5));
    let h = REDUCED || this.glide?.auto ? 0 : n.vel > 0 ? -1.3 * Math.min(1, n.vel / 1800) : Math.min(1, -n.vel / 1800);
    (this.squeeze += (h - this.squeeze) * damp(Math.abs(h) > Math.abs(this.squeeze) ? 7 : 3.5, e)),
      this.autoTo !== null && ((this.ringOff = n.current - this.autoTo), this.glide?.auto || (this.autoTo = null));
    let u = Math.round((n.current - this.ringOff) * 1e3) / 1e3,
      f = Math.round((100 - ((((u % n.period) + n.period) % n.period) / n.period) * 100) * 2) / 2;
    (this.progress = (100 - f) / 100), this.ringEl && f !== this.dash && this.printRing(this.ringEl, (this.dash = f));
    let d = this.rect;
    (this.showing = !1), this.inT >= 0 && (this.inT += e);
    let m = this.inT < 0 || REDUCED ? 0 : (1 - Math.min(1, this.inT / SCROLL_IN.T)) ** 3,
      g = this.inT < 0 ? 0 : REDUCED ? 1 : Math.min(1, this.inT / SCROLL_IN.FADE),
      p = g * g * (3 - 2 * g),
      v = this.all;
    v.uView.value.set(this.W, this.H),
      (v.uTime.value = t),
      v.uEdges.value.set(d.y, d.y + d.h),
      (v.uScrollPx.value = n.current),
      this.narrow
        ? v.uFade.value.set(this.col.top - 16, this.col.top + 36, d.y + d.h - 70, d.y + d.h - 8)
        : v.uFade.value.set(-1e6, -999999, 1e6, 1000001);
    for (let _ = 0; _ < this.pics.length; _++) {
      let T = this.pics[_],
        y = this.takes[T.take];
      y.tex && y.shown < 1 && (y.shown = Math.min(1, y.shown + e * 1.6));
      let b = this.col.x,
        w = this.placed(T);
      m > 0 && (w += SCROLL_IN.CASCADE * d.h * m * clamp((w - this.col.top) / d.h, 0, 1.6));
      let M = T.w,
        x = T.h,
        E = _ === this.heroIndex,
        R = (E ? 1 : this.contentAlpha) * p;
      E &&
        this.hero &&
        ((b = this.hero.rect.x),
        (w = this.hero.rect.y),
        (M = this.hero.rect.w),
        (x = this.hero.rect.h),
        (R = this.hero.alpha));
      let I = x + 400;
      if (((T.mesh.visible = R > 0.002 && w < this.H + I && w + x > -I), !T.mesh.visible)) continue;
      this.showing = !0;
      let L = T.u,
        D = T.take === 0 && this.film0 && this.film0.slug === this.project?.slug ? this.film0.tex : null;
      (L.uTex.value = D ?? y.tex),
        (L.uMask.value = y.mask),
        setUniformIfChanged2(L.uAspect, y.aspect),
        setUniformIfChanged2(L.uSeed, y.seed),
        setUniformIfChanged2(L.uAmt, D ? 0 : y.amt),
        setUniformIfChanged2(L.uHasMask, y.mask ? 1 : 0),
        setUniformIfChanged2(L.uPageF, y.pageF),
        setUniformIfChanged2(L.uHas, y.tex ? y.shown * y.shown * (3 - 2 * y.shown) : 0),
        L.uPos.value.set(b + M / 2, w + x / 2),
        L.uBox.value.set(M, x),
        setUniformIfChanged2(L.uPull, E && this.hero ? 0 : this.pull),
        setUniformIfChanged2(L.uMove, E && this.hero ? 0 : this.move),
        setUniformIfChanged2(L.uWob, E ? this.wob : this.wob * 0.4),
        setUniformIfChanged2(L.uAlpha, R);
      let F = M / Math.max(x, 1),
        N = y.aspect;
      N > F ? L.uCrop.value.set(F / N, 1) : L.uCrop.value.set(1, N / F);
    }
  }
  render(e) {
    let t = this.clip ?? this.rect,
      n = this.renderer,
      s = e.width / this.W,
      r = t.bow ?? 0;
    this.clipB.set(t.x, t.y, t.w, t.h), this.clipK.set(r, Math.max(0, this.squeeze), 22, s);
    let a = t.x + Math.min(0, r),
      o = t.x + t.w + Math.max(0, r);
    e.scissor.set(Math.floor(a * s), Math.floor((this.H - t.y - t.h) * s), Math.ceil((o - a) * s), Math.ceil(t.h * s)),
      (e.scissorTest = !0),
      n.setRenderTarget(e),
      n.render(this.scene, this.camera),
      (e.scissorTest = !1);
  }
};
var LAYER_CORNER_RADIUS = 22,
  makeFilmLayerUniforms = () => ({
    box: new THREE.Vector4(0, 0, 0, 0),
    K: new THREE.Vector4(0, 0, 0, 0),
    F: new THREE.Vector4(0, 0, 1, 0.07),
    V: new THREE.Vector4(0, 0, 0, 0),
    P: new THREE.Vector4(14, 1, 1, 0),
    keep: new THREE.Vector4(0, 0, 0, 0),
    ui: new THREE.Vector4(0, 0, 0, 0),
    bar: new THREE.Vector4(0, 0, 0, 0),
    from: new THREE.Vector4(0, 0, 0, 0),
    clip: new THREE.Vector4(-1e5, -1e5, 2e5, 2e5),
    clipK: new THREE.Vector2(),
    full: new THREE.Vector4(),
    twist: new THREE.Vector2(0, 1),
    curl: new THREE.Vector2(),
  }),
  fullscreenVert = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  dentFieldFrag = `
uniform sampler2D tPrev;
uniform vec2  uTexel;   // one texel of the map
uniform vec2  uRes;     // CSS px
uniform vec2  uP;       // the fingertip (px, y up)
uniform vec2  uQ;       // the pointer itself (the push follows the hand, not the floating tip)
uniform float uRadius;  // px
uniform float uPress;   // 0..1, how hard it presses now
uniform float uDt;      // s
uniform float uC2;      // tension: how strongly a point follows its neighbours
uniform float uK0;      // how strongly the sheet wants to lie flat
uniform float uKF;      // how firmly the finger holds the sheet down
uniform float uDamp;    // what is left of the sheet's motion after a step
uniform vec2  uVel;     // the hand's velocity (px per ms, y up)
uniform float uRelaxV;  // what is left of the push after a step
varying vec2 vUv;
void main() {
  vec4 o = texture2D(tPrev, vUv);
  float h = o.r;
  float lap = texture2D(tPrev, vUv - vec2(uTexel.x, 0.0)).r + texture2D(tPrev, vUv + vec2(uTexel.x, 0.0)).r
            + texture2D(tPrev, vUv - vec2(0.0, uTexel.y)).r + texture2D(tPrev, vUv + vec2(0.0, uTexel.y)).r - 4.0 * h;
  float d = length(vUv * uRes - uP) / uRadius;
  float target = uPress * exp(-d * d * 2.6);
  float touch = exp(-d * d * 1.3);
  float a = uC2 * lap - uK0 * h + uKF * (target - h) * touch;
  float v = (o.g + a * uDt) * uDamp;
  h += v * uDt;
  // the push: the hand's velocity, written in a narrow lane, fading
  vec2 ov = o.ba * uRelaxV;
  float lane = smoothstep(0.6, 0.0, length(vUv * uRes - uQ) / uRadius);
  vec2 pv = mix(ov, uVel, lane * step(dot(ov, ov), dot(uVel, uVel) * lane + 1e-6));
  gl_FragColor = vec4(h, v, pv);
}
`,
  pageCompositorFrag = `
uniform sampler2D tScene;
uniform sampler2D tInk;
uniform sampler2D tMap;
uniform vec2  uRes;     // CSS px
uniform vec2  uTexel;   // one texel of the map
uniform float uDeep;    // px of depth at the bottom of a full dip
uniform float uBend;    // px the print follows a slope of 1
uniform float uLight;   // how strongly the slopes catch light and shade
uniform float uGloss;
uniform float uGain;    // px of push per px/ms of the hand
uniform float uMax;     // px, the most a pixel is pushed
uniform float uSplit;   // share of the push by which the colours part
uniform float uFlat;    // 1: the sheet lies asleep, exactly flat (round 45)
uniform float uStill;   // (round 108) 1: the print is not drawn into the dent (the FULL page: its names swell under the pointer instead, src/list.ts lens)
uniform float uInkIn;   // (round 56) the type uncovered by a soft sweep from the left as the site comes in on a phone; 1: all of it
// (round 70, a phone or a tablet) the type coming in on the GPU
// (src/core/unveil.ts): its map, and how far it has come (x: on, y: s
// since it began, z: what is left of it as it goes, w: how far it has
// lifted then, px); each open page's type a layer of its own, the same,
// and shown only inside its canvas (a rounded box, px, y down), moved
// with it (xy, px; z: the box's corner)
uniform sampler2D tRev;
uniform vec4  uRev;
uniform sampler2D tLay0;
uniform sampler2D tRev0;
uniform vec4  uLay0;
uniform vec4  uClip0;
uniform vec3  uOff0;
uniform sampler2D tLay1;
uniform sampler2D tRev1;
uniform vec4  uLay1;
uniform vec4  uClip1;
uniform vec3  uOff1;
uniform vec3  uPace;    // the letters' pace in each
uniform float uDpr;
// (round 72) the part of the screen each layer's texture holds (x, y from
// the top left, w, h; 0..1: a page's type printed ahead holds only as far
// as it reaches); its progress ring, drawn here on a tablet (centre, radius,
// line, px; r 0: none), how far round it has come, its colours
uniform vec4  uSub0;
uniform vec4  uSub1;
uniform vec4  uRing0;
uniform vec4  uRing1;
uniform vec2  uRingK;
uniform vec2  uBow;     // (round 75) each layer's canvas's sides bowed, px (src/main.ts bowIn)
uniform float uSqueeze; // (round 86) how far the open page's canvas is drawn in (src/ribbon.ts uSqueeze; 0 or more)
uniform vec3  uRingFg;
uniform vec3  uRingBg;
// (round 70, a phone or a tablet) the newsletter field's neon ring, drawn
// here as src/ink.ts paints it: its box (px, y down), its line (px), how
// far its glow reaches, where its colours and its running head have turned
// to (rad), how much of it shows (0: none)
uniform vec4  uNeon;
uniform vec4  uNeonP;
uniform float uNeonA;
// (round 117, the owner's word: a portal shutting, its words were seen past
// it, over the band; they are in it) the hole a ring's pane lies in: its
// centre, radius and wobble (px, y down; radius < 0: none), its clock, and
// the pane's box (px: x0, y0, x1, y1), where its type is held in it
uniform vec4  uHole;
uniform float uHoleT;
uniform vec4  uHoleBox;
// (round 72, a phone or a tablet) the music's bars, drawn here (printed,
// each change of theirs was a few pixels sent to the GPU, ~3 ms a time on
// a phone): the icon's box (px, y down), each bar's half length (in the
// icon's 24 units), the line (px), its colour and how much shows; and how
// much of the page's own type shows (the corner labels stepping aside as a
// project opens, faded here, not printed again every frame of it)
uniform vec4  uEq;
uniform float uEqH[5];
uniform float uEqS;
uniform vec4  uEqC;
uniform vec2  uUi;      // (x: how much shows; y: how far the labels have stepped aside, px: up above the middle, down below it)
// (round 103) THE PROJECT'S FILM, ON ITS CANVAS (src/main.ts film), drawn
// with the page, so the dent presses it and the light lies on it as on the
// rest; (round 105) the page's first work grown into it, as a card grows
// into its page. Two at once (round 104: the film open on the page turned
// away goes with it, the next page's comes in open with it), each: its
// sheet now (box, px, y down); K: its corners (px), how far it has come out
// of its work (0 the work, 1 its place), how much of the film shows on it,
// how much of the sheet shows; F: (x spare), whether it shows its work
// under the film (else the paper), how much of the page it clears (round
// 106: all of it, its type and its print, to its paper, but for its close
// button), (w spare);
// V: the film's own box on it as it lies flat (px, y down);
// P: the film's corners (px), the paper's grey, the film's light (1; less
// while it is held), (w spare); keep: the page's close button, left lying
// over it; ui, bar: the film's own button and (round 106) its controls
// (never faded or moved with the corner labels on a phone); from: the work where it lies on the page (none: its
// page going): the sheet is that work as it leaves (the page's print there,
// tScene), and its place is the bare paper meanwhile (round 107; a hollow till then);
// clip, clipK: the canvas of its page now, how far its sides bow (px) and
// whether it is drawn in with the page's scroll (1): the film shows only
// inside it, as all that is on a page does, as the page is held, turned or
// scrolled; (round 108) full: how far it is over all of the screen (a
// phone's, src/main.ts land), how far it is turned on the way (rad,
// clockwise) and about where (px: its own middle); (round 114) curl: how
// far it is curled along its length as it turns (x, rad at its ends; src:
// uncurl)
struct Film { vec4 box; vec4 K; vec4 F; vec4 V; vec4 P; vec4 keep; vec4 ui; vec4 bar; vec4 from; vec4 clip; vec2 clipK; vec4 full; vec2 twist; vec2 curl; };
uniform Film uFilm0;
uniform Film uFilm1;
uniform sampler2D tFilm0;
uniform sampler2D tFilm1;
// (round 106) the film's scrub line, over its controls: where it is (px, y
// down), how far the film has played (0..1), how much of it shows, how much
// it has swelled (under the pointer, or held), (w spare); its colour
uniform vec4 uScrub;
uniform vec4 uScrubK;
uniform vec3 uScrubC;
// (round 111, the owner's word: the whole film along its scrub line, its
// frames still, side by side, as a strip of film, to run it along) ITS
// REEL: its frames in a grid (x across, y down), how much of it shows (z:
// none till it is in, src/main.ts reel), its frames' shape (w: width over
// height)
uniform sampler2D tReel;
uniform vec4 uReelK;
// (its half height and its corners, px)
#define REEL_H 13.0
#define REEL_R 6.0
// (round 107) the controls' own box (px, y down) and how much of them shows;
// (round 108) and the part of it shown as it unrolls (px, y down; its ends
// round), and the same for the film's own close button
uniform vec4 uBar;
uniform vec4 uBarV;
uniform float uBarA;
uniform vec4 uPill;
uniform vec4 uPillV;
uniform float uPillA;
// (round 108) "Watch video" become the film's controls, a sheet of its own
// paper on its way: its box now (px, y down); how much of it shows, how far
// its middle lags behind its ends (px, + down), a ripple running along it
// (px) and where that has run to (rad); its paper's grey
uniform vec4 uMorph;
uniform vec4 uMorphK;
uniform float uMorphP;
// (and the button itself on the page, px, y down: its print not shown
// while its paper is away, how much)
uniform vec4 uMorphAt;
uniform float uMorphOff;
// (and how high it is lifted off the page, px: its shade, src: morphOver)
uniform float uMorphH;
// (round 108, the owner's word: all that is on the controls to come out of
// the button's own word and sign, nothing of them lost) ITS PIECES ON THEIR
// WAY: its word and sign printed alone (src/main.ts glyph); for each piece
// (its disc, the two halves of its word, its last letter; on a phone its
// last two, round 108: the sound's disc and the sign to see it larger) where it is now
// (px, y down), where it is read in that print (0..1, y down), the control
// it turns into (px, y down, read in the controls' own print), and how far
// it has turned (each, 0..1); how much of them shows
uniform sampler2D tGlyph;
uniform vec4 uGlyR[5];
uniform vec4 uGlyS[5];
uniform vec4 uGlyD[5];
uniform float uGlyK[5];
uniform float uGlyA;
// (round 108, the owner's word: the controls rubber as the film is run
// along them, a little taller run on, narrower run back) how far they are
// stretched from top to bottom now (a share: + taller), where the finger
// is along them (px) and how far round it the stretch reaches (px)
uniform vec4 uBarJ;
// (round 108, the owner's word: over all of a phone's screen, the controls
// laid down on the film carefully, as a leaf, one after another) how far
// along them they have been laid (0..1.35: the last of them flat at the
// end), and whether they are being laid
uniform vec2 uBarL;
// (round 108, the owner's word: the controls to turn with the film too,
// laid down, bending, and back) THE CONTROLS ON THEIR WAY as the film goes
// over all of the screen or back: their print as it was (tSnap, along its
// length), where they are now in their frame (px), turned how far with it
// (rad, about their own middle, px) and how much they show; how far in from
// each end their print keeps its own length (px: their discs and times,
// only the run between drawn out) and how long it was (px); how high they
// are lifted (px), their middle's lag and a ripple (px) and where it has
// run to (rad)
uniform sampler2D tSnap;
uniform vec4 uStripB;
uniform vec4 uStripA;
uniform vec3 uStripS;
uniform vec4 uStripK;
// (round 110) how far their middle is thinned as they are drawn out, as a
// stretched drop's (a share)
uniform float uStripP;
// (round 114, the owner's word: the controls going round the project's
// corners to where they stand) THEIR WAY ROUND A CORNER (src: stripPath):
// the line it goes up (x, px) and the one it comes along (y), how round it
// is (z, px), and whether they go that way at all (w); how far along it
// their play disc's end has got (x, px: from where the corner's bend sets
// out) and how far from their middle the rest of them can reach (y, px)
uniform vec4 uStripC;
uniform vec2 uStripL;
// (round 110) the film's moves, each only in the passes built for the
// moment it plays: "Watch video"'s paper and pieces and the controls and
// close button unrolling (FX_MORPH), the controls carried over all of a
// phone's screen and laid down (FX_STRIP), run along as rubber (FX_RUBBER)
#if defined(FX_MORPH) || defined(FX_STRIP) || defined(FX_RUBBER)
#define HAS_FX
#endif
// (round 110) where the film's moves can show this frame, four boxes (px,
// y down: x0, y0, x1, y1; src: Press fxRect): the pixels outside them take
// the way the film lying still takes (each move's work had its own test,
// each made at every pixel of the screen all the while one played: half
// the pass); four, as the moves lie apart (one box round all of them was
// all of a phone's screen)
uniform vec4 uFxR[4];
varying vec2 vUv;

bool inBox(vec2 p, vec4 r) { return all(greaterThanEqual(p, r.xy)) && all(lessThanEqual(p, r.zw)); }
#ifdef HAS_HOLE
${horizonGlsl}
// how much of a ring's pane shows at p (px, y down): what lies in its hole,
// fading over the last 10 px before its horizon (src: uHole)
float paneHole(vec2 p) {
  if (uHole.z < 0.0 || !inBox(p, uHoleBox)) return 1.0;
  return horizonIn(p, uHole, uHoleT, 10.0);
}
#endif
bool fxIn(vec2 p) { return any(bvec4(inBox(p, uFxR[0]), inBox(p, uFxR[1]), inBox(p, uFxR[2]), inBox(p, uFxR[3]))); }
// a rounded box's signed distance at p (px)
float boxD(vec2 p, vec4 b, float r) {
  vec2 q = abs(p - b.xy - b.zw * 0.5) - (b.zw * 0.5 - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// (round 108) the film turned to lie along a phone (src/main.ts land): p
// (px) in its own turned frame, turned back about the screen's middle
// (round 109, the owner's word: it turned stiffly, to bend, elastic) its
// edges behind its middle as it turns, as a soft sheet's are, and past it
// as it stops (twist: rad at r px, as the square of the way out, so its
// middle turns as it is told and its corners trail; turned back exactly:
// how far out a point is does not change as it turns)
vec2 turned(vec2 p, Film m) {
  if (m.full.y == 0.0 && m.twist.x == 0.0) return p;
  vec2 c = m.full.zw;
  vec2 d = p - c;
  float r = min(length(d) / max(m.twist.y, 1.0), 1.4);
  float a = m.full.y - m.twist.x * r * r;
  float cs = cos(a);
  float sn = sin(a);
  return c + vec2(d.x * cs + d.y * sn, d.y * cs - d.x * sn);
}
// the canvas of the film's page at p: 1 inside it (its sides bowed, drawn in
// with its scroll, as src/press.ts layerAt and src/ribbon.ts have it)
float filmWindow(vec2 p, Film m) {
  vec4 b = m.clip;
  vec2 hb = b.zw * 0.5;
  float sv = sin(3.14159 * clamp((p.y - b.y) / max(b.w, 1.0), 0.0, 1.0));
  vec2 sq = uSqueeze * m.clipK.y * vec2(b.z * 0.014 * (0.5 + 0.5 * sv), b.w * 0.006);
  vec2 q = abs(p - b.xy - hb - vec2(m.clipK.x * sv, 0.0)) - (hb - sq - 22.0);
  return clamp(0.5 - (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 22.0) * uDpr, 0.0, 1.0);
}
// the film's own button and (round 106) its controls at p (px, y down): 1
// on them
float onFilmUi(vec2 p, Film m) {
  if (m.K.w <= 0.0) return 0.0;
  float u = max(clamp(1.0 - boxD(p, m.ui, 0.5 * min(m.ui.z, m.ui.w)), 0.0, 1.0), clamp(1.0 - boxD(p, m.bar, 0.5 * min(m.bar.z, m.bar.w)), 0.0, 1.0));
  return u * (m.full.x > 0.0 ? 1.0 : filmWindow(p, m));
}
float onFilmUi(vec2 p) { return max(onFilmUi(p, uFilm0), onFilmUi(p, uFilm1)); }
// (round 107) how much of the page's type shows at p (px, y down): all but
// the film's controls, faded here as they come and go (src/main.ts ctlStep:
// printed once, at their full)
// (round 108) how much of a box unrolling shows at p: full, all of it; vis,
// the part shown; a, how much of that
float shownIn(vec2 p, vec4 full, vec4 vis, float a) {
  if (full.z <= 0.0) return 1.0;
  float inside = clamp(1.5 - boxD(p, full, 0.5 * min(full.z, full.w)), 0.0, 1.0);
  if (inside <= 0.0) return 1.0;
  float v = vis.z > 0.0 ? clamp(0.5 - boxD(p, vis, 0.5 * min(vis.z, vis.w)) * uDpr, 0.0, 1.0) : 0.0;
  return mix(1.0, a * v, inside);
}
float uiShown(vec2 p) { return shownIn(p, uBar, uBarV, uBarA) * shownIn(p, uPill, uPillV, uPillA); }
// (round 112: a phone's, their fade already in their print's share, src:
// filmPx ui: only the part unrolled)
float uiUnrolled(vec2 p) { return shownIn(p, uBar, uBarV, 1.0) * shownIn(p, uPill, uPillV, 1.0); }
// (round 108) "Watch video" not shown on its page while its paper is away
// as the film's controls (src: morphOver)
float morphGone(vec2 p) { return uMorphOff > 0.0 ? uMorphOff * clamp(1.5 - boxD(p, uMorphAt, 0.5 * min(uMorphAt.z, uMorphAt.w)), 0.0, 1.0) : 0.0; }
// (and its edge as it unrolls, a line of its own border's ink drawn round
// the part shown, inside its own border only, so it unrolls a whole pill;
// gone as it is all out. pad: from the box's edge to its border, px)
float edgeOf(vec2 p, vec4 full, vec4 vis, float pad) {
  if (full.z <= 0.0 || vis.z <= 0.0) return 0.0;
  float k = clamp((1.0 - vis.z / full.z) * 8.0, 0.0, 1.0);
  if (k <= 0.0) return 0.0;
  float d = boxD(p, vis, 0.5 * min(vis.z, vis.w)) + pad + 0.5;
  float inner = -boxD(p, full, 0.5 * min(full.z, full.w)) - pad - 1.0;
  return clamp(1.0 - abs(d) * uDpr, 0.0, 1.0) * clamp(inner * uDpr, 0.0, 1.0) * k * 0.28;
}
vec4 uiEdge(vec2 p) {
  float e = max(edgeOf(p, uPill, uPillV, 2.0) * uPillA, edgeOf(p, uBar, uBarV, 1.0) * uBarA);
  return vec4(uScrubC * e, e);
}
// (round 108) whether p (px) is anywhere near the button's paper on its
// way, as far as it bends, its pieces and its shade reach: the rest of the
// screen does none of its work
bool nearMorph(vec2 p) {
  vec4 b = uMorph;
  float m = abs(uMorphK.y) + abs(uMorphK.z) + 1.2 * uMorphH + 24.0;
  return p.x > b.x - m && p.x < b.x + b.z + m && p.y > b.y - m && p.y < b.y + b.w + m;
}
// (round 108) the button's paper on its way, as it is bent: how far down
// its column at x (px) has gone (its middle lagging behind its ends, a
// ripple running along it), and how steeply it falls there
float morphLag(float x) {
  float u = clamp((x - uMorph.x) / max(uMorph.z, 1.0), 0.0, 1.0);
  float s = 2.0 * u - 1.0;
  return uMorphK.y * (1.0 - s * s) + uMorphK.z * sin(u * 9.4248 - uMorphK.w);
}
float morphSlope(float x) {
  float u = clamp((x - uMorph.x) / max(uMorph.z, 1.0), 0.0, 1.0);
  float s = 2.0 * u - 1.0;
  return (-4.0 * uMorphK.y * s + uMorphK.z * 9.4248 * cos(u * 9.4248 - uMorphK.w)) / max(uMorph.z, 1.0);
}
// (round 108, the owner's word: glossy, the light running over it as it
// opens) ITS GLOSS at p (px, on the paper laid flat): a band of light
// crossing it on its way, slanted as the light from the upper left falls,
// a dimmer band behind it (so it reads on white paper too), and a glint
// where it bends towards the light; most mid-way, none at either end
// (x: how much light, y: how much shade)
vec2 morphGloss(vec2 p) {
  vec4 b = uMorph;
  float k = clamp(uMorphK.w / 11.0, 0.0, 1.0);
  float on = sin(3.14159 * k);
  if (on <= 0.0) return vec2(0.0);
  float d = (p.x - b.x - mix(-0.25, 1.25, k) * b.z + (p.y - b.y - 0.5 * b.w) * 0.9) / max(b.w * 0.75, 18.0);
  float lit = exp(-d * d * 4.0) * 0.42 + clamp(-morphSlope(p.x) * 2.5, 0.0, 1.0) * 0.16;
  float dim = exp(-(d + 1.3) * (d + 1.3) * 3.0) * 0.07;
  return vec2(lit, dim) * on;
}
// (round 108) one of the button's pieces at p, premultiplied: its own print
// read across its box now, turning into its control's (the controls are
// printed on their paper: a disc is read inside its round, a word only as
// far as it is ink, not paper); a disc turns all at once, a word letter
// after letter from its start
vec4 pieceAt(vec2 p, vec4 r, vec4 s, vec4 d, float x, bool disc) {
  vec2 t = (p - r.xy) / max(r.zw, vec2(1e-3));
  if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) return vec4(0.0);
  float w = disc ? x : smoothstep(0.0, 1.0, clamp(x * 1.6 - t.x * 0.6, 0.0, 1.0));
  vec4 a = vec4(0.0);
  if (w < 1.0) {
    a = texture2D(tGlyph, vec2(s.x + t.x * s.z, 1.0 - s.y - t.y * s.w));
    a.rgb *= a.a;
  }
  vec4 b = vec4(0.0);
  if (w > 0.0) {
    vec2 q = d.xy + t * d.zw;
    vec4 c = texture2D(tInk, vec2(q.x / uRes.x, 1.0 - q.y / uRes.y));
    if (disc) {
      float m = clamp(0.5 - (length(t - 0.5) - 0.5) * min(r.z, r.w) * uDpr, 0.0, 1.0) * c.a;
      b = vec4(c.rgb * m, m);
    } else {
      vec3 k = uScrubC - vec3(uMorphP);
      float m = clamp(dot(c.rgb - vec3(uMorphP), k) / max(dot(k, k), 1e-4), 0.0, 1.0) * c.a;
      b = vec4(uScrubC * m, m);
    }
  }
  return mix(a, b, w);
}
// (round 108, the owner's word: they looked flat, to be bent as the paper
// is) all of them, on the paper as it is bent there, shaded where it bends
// and lit as its gloss runs over them
vec4 piecesAt(vec2 p) {
  if (uGlyA <= 0.0 || !nearMorph(p)) return vec4(0.0);
  vec2 q = vec2(p.x, p.y - morphLag(p.x));
  vec4 o = vec4(0.0);
  for (int i = 0; i < 5; i++) {
    vec4 g = pieceAt(q, uGlyR[i], uGlyS[i], uGlyD[i], uGlyK[i], i == 0 || i >= 3);
    o = g + o * (1.0 - g.a);
  }
  if (o.a <= 0.0) return o;
  vec2 g = morphGloss(q);
  o.rgb = mix(o.rgb * (1.0 - 0.18 * clamp(abs(morphSlope(p.x)), 0.0, 1.0)), vec3(o.a), g.x) * (1.0 - g.y);
  return o * uGlyA;
}
// (the line between its word's halves, on the paper too)
vec2 onMorph(vec2 uv) {
  if (uGlyA <= 0.0) return uv;
  return vec2(uv.x, uv.y + morphLag(uv.x * uRes.x) / uRes.y);
}
// (round 108) THE CONTROLS RUBBER as the film is run along them: each
// column of them drawn taller or narrower from their middle, most round
// the finger, src/main.ts ctlStep (px, y down)
// (round 108: turned along a phone, w 1, across its width)
// (and laid down as a leaf: still in the air just behind where it has been
// laid to, a little larger there, src: barLift)
float barLift(float a) {
  return uBarL.y > 0.0 ? smoothstep(uBarL.x - 0.35, uBarL.x, a) * (1.0 - smoothstep(uBarL.x, uBarL.x + 0.03, a)) : 0.0;
}
vec2 barWarp(vec2 px) {
  bool v = uBarJ.w > 0.5;
  vec2 q = v ? px.yx : px;
  vec4 b = v ? uBar.yxwz : uBar;
  float cy = b.y + 0.5 * b.w;
  if (b.z <= 0.0 || abs(q.y - cy) > b.w || q.x < b.x - 1.0 || q.x > b.x + b.z + 1.0) return px;
  float d = (q.x - uBarJ.y) / max(uBarJ.z, 1.0);
  float s = (1.0 + uBarJ.x * (0.35 + 0.65 * exp(-d * d))) * (1.0 + 0.2 * barLift((q.x - b.x) / max(b.z, 1.0)));
  q.y = cy + (q.y - cy) / s;
  return v ? q.yx : q;
}
// (round 114) THE CONTROLS GOING ROUND A CORNER: along the line they lie
// on (y), round a quarter circle where it meets the line they go up (x), and
// up it; p (px) in their own frame (along them from their play disc's end,
// and down across them), each part of them as far along the way as it is
// along them. (gStripBend: how far round the bend p is, 0..1; -1, on a
// straight: for its gloss)
float gStripBend = -1.0;
vec2 stripPath(vec2 p) {
  float R = max(uStripC.z, 0.5);
  vec2 C = vec2(uStripC.x + R, uStripC.y - R);
  vec2 d = p - C;
  float s;
  float n;
  gStripBend = -1.0;
  if (d.x < 0.0 && d.y > 0.0) {
    float t = atan(d.y, d.x) - 1.5708;
    s = t * R;
    n = R - length(d);
    gStripBend = t / 1.5708;
  } else if (d.x >= 0.0 && d.x >= -d.y) {
    s = uStripC.x + R - p.x;
    n = uStripC.y - p.y;
  } else {
    s = 1.5708 * R + uStripC.y - R - p.y;
    n = p.x - uStripC.x;
  }
  return uStripB.xy + vec2(uStripL.x - s, 0.5 * uStripB.w - n);
}
// (round 108) the controls on their way with the film: p (px) in their
// frame, and how far down their column there has gone
vec2 stripFrame(vec2 p) {
  vec2 q;
  if (uStripC.w > 0.0) q = stripPath(p);
  else {
    vec2 c = uStripA.zw;
    vec2 d = p - c;
    float cs = cos(uStripA.x);
    float sn = sin(uStripA.x);
    q = c + vec2(d.x * cs + d.y * sn, d.y * cs - d.x * sn);
  }
  float u = clamp((q.x - uStripB.x) / max(uStripB.z, 1.0), 0.0, 1.0);
  float x = 2.0 * u - 1.0;
  q.y -= uStripK.y * (1.0 - x * x) + uStripK.z * sin(u * 9.4248 - uStripK.w);
  // (round 110, the owner's word: flowing there, as the film does) drawn
  // out, their middle thinned as a stretched drop's is, their ends whole
  float cy = uStripB.y + 0.5 * uStripB.w;
  q.y = cy + (q.y - cy) / max(1.0 - uStripP * (1.0 - x * x), 0.3);
  return q;
}
// (whether p is anywhere near them, as far as they bend and their shade
// reaches: the rest of the screen does none of their work)
bool nearStrip(vec2 p) {
  vec2 d = p - uStripA.zw;
  float r = (uStripC.w > 0.0 ? uStripL.y : 0.5 * length(uStripB.zw)) + abs(uStripK.y) + abs(uStripK.z) + 1.2 * uStripK.x + 8.0;
  return dot(d, d) < r * r;
}
vec4 stripAt(vec2 p) {
  if (uStripA.y <= 0.0 || !nearStrip(p)) return vec4(0.0);
  vec4 b = uStripB;
  vec2 q = stripFrame(p);
  vec2 t = (q - b.xy) / max(b.zw, vec2(1.0));
  if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) return vec4(0.0);
  // (their ends as printed, the run between them drawn out)
  float x = t.x * b.z;
  float L = uStripS.z;
  float sx = x < uStripS.x ? x : x > b.z - uStripS.y ? L - (b.z - x) : uStripS.x + (x - uStripS.x) * (L - uStripS.x - uStripS.y) / max(b.z - uStripS.x - uStripS.y, 1.0);
  vec4 c = texture2D(tSnap, vec2(sx / L, 1.0 - t.y));
  // (round 114: glossy paper, matte on the straights: a sheen along their
  // middle as they bend round the corner, src: stripPath)
  if (gStripBend >= 0.0) c.rgb = mix(c.rgb, vec3(1.0), 0.22 * sin(3.14159 * gStripBend) * exp(-(t.y - 0.42) * (t.y - 0.42) * 14.0));
  return vec4(c.rgb * c.a, c.a) * uStripA.y;
}
vec3 stripShade(vec3 c, vec2 p) {
  if (uStripA.y <= 0.0 || uStripK.x <= 0.5 || !nearStrip(p)) return c;
  vec2 q = stripFrame(p) - vec2(0.15, 0.35) * uStripK.x - vec2(0.0, 1.0);
  float soft = 2.0 + uStripK.x * 0.6;
  float d = boxD(q, uStripB, 0.5 * min(uStripB.z, uStripB.w));
  return c * (1.0 - (1.0 - smoothstep(-soft, soft, d)) * clamp(uStripK.x / 16.0, 0.0, 1.0) * 0.16 * uStripA.y);
}
// its shade on the film under it where it is still in the air
vec3 barShade(vec3 c, vec2 p) {
  if (uBarL.y <= 0.0 || uBar.z <= 0.0) return c;
  bool v = uBarJ.w > 0.5;
  vec2 q = v ? p.yx : p;
  vec4 b = v ? uBar.yxwz : uBar;
  if (abs(q.y - b.y - 0.5 * b.w) > 0.5 * b.w + 32.0) return c;
  float lift = barLift(clamp((q.x - b.x) / max(b.z, 1.0), 0.0, 1.0));
  if (lift <= 0.0) return c;
  float soft = 3.0 + 9.0 * lift;
  float d = boxD(q - vec2(0.0, (v ? -1.0 : 1.0) * (2.0 + 7.0 * lift)), b, 0.5 * min(b.z, b.w));
  return c * (1.0 - (1.0 - smoothstep(-soft, soft, d)) * 0.32 * lift);
}
// where the sheet's own point q (-1..1 across it, y down) is drawn, moved
// from its place in the flat box as it flies, px
// (round 114, the owner's word: its coming out was not beautiful; simply
// convex, as a sheet of paper, and convex going back too) A CUSHION, either
// way: each edge bowed out at its middle, its corners where they are, most
// mid-way through its flight (round 105's arc, swing and running wave, and
// its going back pressed in, gone)
vec2 flight(vec2 q, vec2 hb, Film m) {
  float bend = sin(3.14159 * m.K.y);
  return bend * vec2(q.x * (1.0 - q.y * q.y) * hb.x * 0.07, q.y * (1.0 - q.x * q.x) * hb.y * 0.12);
}
// the film's place at p (px) before its flight bends it: turned with it
// and (round 106, the owner's word: it goes with its canvas) bowed with it
// as the page is held or turned, each row moved as the canvas's own is
vec2 filmPlace(vec2 p, Film m) {
  p = turned(p, m);
  if (m.clipK.x != 0.0) p.x -= m.clipK.x * sin(3.14159 * clamp((p.y - m.clip.y) / max(m.clip.w, 1.0), 0.0, 1.0));
  return p;
}
// (round 114, the owner's word: turning, the film as a sheet of glossy
// paper, matte here and there, curling as it turns, bending, rubbery) ITS
// CURL: as it turns it curls along its length as a sheet swung through the
// air does, its ends going away from the eye (m.curl.x: rad at its ends; a
// round bend, each point of it as far along it as it was), so its ends draw
// in and, further off, grow a little smaller; lit from the upper left as
// all the paper is: its slopes turned from the light falling into a soft
// shade (matte), a broad sheen and a narrow glint where they turn to it
// (gloss). q: its place (px, in its turned frame, src: filmPlace); back:
// the point of the flat sheet drawn there (xy), how far into its shade (z,
// as src: filmFlat's), and its gloss there (gl, 0..1)
vec3 uncurl(vec2 q, Film m, out float gl) {
  gl = 0.0;
  float th = m.curl.x;
  if (abs(th) < 1e-3) return vec3(q, 0.0);
  vec2 hb = max(m.box.zw * 0.5, vec2(1.0));
  vec2 c = m.box.xy + hb;
  float x = (q.x - c.x) / hb.x;
  float sx = x * th;
  // (past its curled ends: none of it)
  if (abs(sx) >= abs(sin(th))) return vec3(c.x + sign(x) * 3.0 * hb.x, q.y, 0.0);
  float ph = asin(sx);
  float z = (1.0 - cos(ph)) / th;
  float y = (q.y - c.y) * (1.0 + z / 2.6);
  // (its slope there, on the screen: its own length's way, turned with it)
  vec3 n = vec3(vec2(cos(m.full.y), sin(m.full.y)) * sin(ph), cos(ph));
  vec3 L = normalize(vec3(-0.45, -0.55, 0.7));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float d = dot(n, L);
  float nh = max(dot(n, H), 0.0);
  gl = max(0.16 * (pow(nh, 6.0) - pow(H.z, 6.0)) + 0.34 * (pow(nh, 40.0) - pow(H.z, 40.0)), 0.0);
  return vec3(c.x + ph / th * hb.x, c.y + y, clamp((L.z - d) / L.z, 0.0, 1.0) * 0.3);
}
// the point of the flat sheet drawn at its place p (px, src: filmPlace), and
// how far into its shade it has bent there (z, as the flying card's: src/
// ribbon.ts vLag)
vec3 filmFlat(vec2 p, Film m) {
  // (round 105: lying in its place, or not yet off its work, it is flat: the
  // flight is nothing at either end, and is not worked out at every pixel
  // all the while the film plays)
  if (m.K.y <= 1e-4 || m.K.y >= 0.9999) return vec3(p, 0.0);
  vec2 hb = max(m.box.zw * 0.5, vec2(1.0));
  vec2 c = m.box.xy + hb;
  vec2 q = (p - c) / hb;
  q = (p - c - flight(q, hb, m)) / hb;
  q = (p - c - flight(q, hb, m)) / hb;
  // (convex: its rim turned away from the light, in a little shade)
  float lag = sin(3.14159 * m.K.y) * 0.11 * dot(q, q);
  return vec3(c + q * hb, lag);
}
// how much of the type at p the film's sheet covers, and (round 106) the
// page cleared round it: none of the page's close button, nor (ui 1: type
// printed with the film's own button, a computer's) of the film's own
// button and controls; (ui 0: a page's own type, a phone's) the page's type
// under those too
// (round 110) THE FILM AT THE PIXEL BEING DRAWN, worked out once for it and
// read by the type over it and by the film itself: its canvas there, the
// point of its sheet drawn there, how much of the sheet covers it, and its
// own controls there (each was worked out three or four times a pixel, for
// both places a film may be, and a phone paid for it every frame the film
// was out; src: filmAt, printAt, main)
struct FilmPx { float win; vec3 fl; float a; float ui; float gl; };
FilmPx filmPx(vec2 p, Film m) {
  FilmPx f = FilmPx(0.0, vec3(p, 0.0), 0.0, 0.0, 0.0);
  if (m.K.w <= 0.0) return f;
  f.win = filmWindow(p, m);
  // (round 108: going over all of a phone's screen, not cut by its canvas)
  float w = m.full.x > 0.0 ? 1.0 : f.win;
  // (round 112: on a phone, each as much as it is faded in: a fade alone,
  // its box all shown, is no move to be drawn in the passes for the film's
  // moves, src: Press render still, typeAt)
#ifdef LAYERS
  f.ui = max(clamp(1.0 - boxD(p, m.ui, 0.5 * min(m.ui.z, m.ui.w)), 0.0, 1.0) * uPillA, clamp(1.0 - boxD(p, m.bar, 0.5 * min(m.bar.z, m.bar.w)), 0.0, 1.0) * uBarA) * w;
#else
  f.ui = max(clamp(1.0 - boxD(p, m.ui, 0.5 * min(m.ui.z, m.ui.w)), 0.0, 1.0), clamp(1.0 - boxD(p, m.bar, 0.5 * min(m.bar.z, m.bar.w)), 0.0, 1.0)) * w;
#endif
  vec2 q = filmPlace(p, m);
  f.fl = vec3(q, 0.0);
  // (round 110) its flight bends the sheet at most so far out of its box
  // (src: flight; round 114: its edges bowed out a share of its half size):
  // beyond that none of it shows, and the flight is
  // not worked out (it was, for every pixel of the screen, all the while it
  // flew)
  vec2 hb = max(m.box.zw * 0.5, vec2(1.0));
  vec2 reach = hb * vec2(1.08, 1.13) + 4.0;
  if (all(lessThanEqual(abs(q - m.box.xy - hb), reach))) {
    // (round 114: curled as it turns, src: uncurl)
    vec3 cu = uncurl(q, m, f.gl);
    f.fl = filmFlat(cu.xy, m);
    f.fl.z += cu.z;
    // (round 113: round 110's edge running in waves as it turned, gone: on
    // its springs it keeps its own shape, src/main.ts SPRING)
    f.a = clamp(0.5 - boxD(f.fl.xy, m.box, m.K.x) * uDpr, 0.0, 1.0) * m.K.w * w;
  }
  return f;
}
FilmPx gF0;
FilmPx gF1;
// (set for the pixel at uv before its type and its film are read there)
void filmAt(vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  gF0 = filmPx(p, uFilm0);
  gF1 = filmPx(p, uFilm1);
}
float filmCover(vec2 p, float ui, Film m, FilmPx F) {
  if (m.K.w <= 0.0) return 0.0;
  // (round 108: going over all of a phone's screen, the page under it all
  // hidden at once, wherever its canvas has got to yet)
  float c = max(F.a, m.F.z * m.K.w * (m.full.x > 0.0 ? 1.0 : F.win));
  c = max(c, (1.0 - ui) * F.ui);
  float keep = max(clamp(1.0 - boxD(p, m.keep, 0.5 * min(m.keep.z, m.keep.w)), 0.0, 1.0), ui * F.ui);
  return c * (1.0 - keep);
}
float filmCover(vec2 p, float ui, FilmPx F0, FilmPx F1) { return max(filmCover(p, ui, uFilm0, F0), filmCover(p, ui, uFilm1, F1)); }
// the print with the film's sheet over it: (round 105) the work itself as
// it leaves its place (the page's print there, filling the sheet as it
// grows), the film coming up on it, bent with it and shaded where it bends;
// (a film that came in with its page: the page's paper till its first frame);
// (round 106, the owner's word) the page round it cleared to its paper (it
// lies whole on it, its margins the paper's); (round 107, the owner's word:
// nothing round the close button, and the work lifts off the bare paper,
// no dent, no shade left under it) its place the paper meanwhile
vec3 filmOver(vec3 c, vec2 p, Film m, sampler2D tex, FilmPx F) {
  if (m.K.w <= 0.0) return c;
  float win = F.win;
  c = mix(c, vec3(m.P.y), m.F.z * m.K.w * win);
  // (round 108, the owner's word: over all of the phone's screen, the page
  // round it lying still as it was, only the film and its controls
  // turning) going there, the film not cut by its canvas
  if (m.full.x > 0.0) win = 1.0;
  if (m.from.z > 0.0 && m.K.y < 0.9999) c = mix(c, vec3(m.P.y), clamp(0.5 - boxD(p, m.from, 3.0) * uDpr, 0.0, 1.0) * win * m.K.w);
  vec3 fl = F.fl;
  float a = F.a;
  if (a <= 0.0) return c;
  vec3 f = vec3(m.P.y);
  if (m.F.y > 0.5 && m.from.z > 0.0 && m.K.z < 1.0) {
    vec2 t = (fl.xy - m.box.xy) / max(m.box.zw, vec2(1.0));
    float fa = m.from.z / max(m.from.w, 1.0);
    float ba = m.box.z / max(m.box.w, 1.0);
    vec2 s = fa > ba ? vec2(ba / fa, 1.0) : vec2(1.0, fa / ba);
    vec2 q = m.from.xy + ((t - 0.5) * s + 0.5) * m.from.zw;
    f = texture2D(tScene, vec2(q.x / uRes.x, 1.0 - q.y / uRes.y)).rgb;
  }
  if (m.K.z > 0.0) {
    vec2 t = (fl.xy - m.V.xy) / max(m.V.zw, vec2(1.0));
    f = mix(f, texture2D(tex, vec2(t.x, 1.0 - t.y)).rgb * m.P.z, m.K.z);
  }
  f *= 1.0 - clamp(fl.z, 0.0, 0.3) * 0.5;
  // (round 114: its gloss as it curls, src: uncurl)
  f += (1.0 - f) * F.gl;
  vec3 o = mix(c, f, a);
  // (round 108, the owner's word: the page's close button on the film read
  // cut, its dark disc lost on a dark frame. A hair of its paper round it,
  // crisp, so it reads whole on any frame; round 106's soft fall of paper,
  // gone in 107, read as a glow)
  if (m.keep.z > 0.0) {
    float d = length(p - m.keep.xy - m.keep.zw * 0.5) - 0.5 * min(m.keep.z, m.keep.w);
    o = mix(o, vec3(m.P.y), clamp(0.5 - d * uDpr, 0.0, 1.0) * a);
  }
  return o;
}
// (round 108, the owner's word: the film's controls to come out of "Watch
// video" itself, laid down as a leaf of paper, bending as they go) THE
// BUTTON'S OWN PAPER, ITS WORD GONE FROM IT, lifted off the page and drawn
// out into the controls' strip where they lie: its middle lagging behind
// its ends as it goes, a ripple running along it, a little shade where it
// bends; under the type, so the controls unroll over it as it lands (back,
// the same way into the button)
vec3 morphOver(vec3 c, vec2 p) {
  if (uMorphK.x <= 0.0 || !nearMorph(p)) return c;
  vec4 b = uMorph;
  float lag = morphLag(p.x);
  // (round 108, the owner's word: on the white page it should be seen to be
  // lifted and to lie down over it) ITS SHADE on the page, the lightest: as
  // high as it is lifted, thrown away from the light (the upper left, as
  // the dent's) and softer the higher it is; gone as it lies down
  if (uMorphH > 0.5) {
    vec2 o = vec2(0.15, 0.35) * uMorphH + vec2(0.0, 1.0);
    float soft = 2.0 + uMorphH * 0.6;
    float sd = boxD(vec2(p.x, p.y - lag) - o, b, 0.5 * min(b.z, b.w));
    c *= 1.0 - (1.0 - smoothstep(-soft, soft, sd)) * clamp(uMorphH / 16.0, 0.0, 1.0) * 0.13 * uMorphK.x;
  }
  vec2 q = vec2(p.x, p.y - lag);
  float d = boxD(q, b, 0.5 * min(b.z, b.w));
  float fill = clamp(0.5 - d * uDpr, 0.0, 1.0) * uMorphK.x;
  if (fill <= 0.0) return c;
  vec3 paper = vec3(uMorphP) * (1.0 - 0.18 * clamp(abs(morphSlope(p.x)), 0.0, 1.0));
  float line = clamp(1.0 - abs(d + 0.5) * uDpr, 0.0, 1.0) * 0.26;
  vec2 g = morphGloss(q);
  return mix(c, mix(mix(paper, uScrubC, line), vec3(1.0), g.x) * (1.0 - g.y), fill);
}
// (round 109: the film and its controls only in the passes built for them,
// HAS_FILM; their moves, "Watch video"'s paper and pieces, the controls
// unrolling, laid, carried or run along as rubber, only in those built for
// the moment they move, HAS_FX: in the rest, not a line of either, src:
// Press render)
vec3 filmOver(vec3 c, vec2 uv) {
#ifdef FILM_REST
  // (round 111) a film over its page, the page round it cleared to its
  // paper as far as it is: away from the film, its controls, its buttons
  // and their moves all there is of it is that paper (they are drawn over
  // it in a pass of their own, only where they are, src: Press filmRects)
  return mix(c, vec3(uFilm0.P.y), uFilm0.F.z * uFilm0.K.w * filmWindow(vec2(uv.x, 1.0 - uv.y) * uRes, uFilm0));
#endif
#ifdef HAS_FILM
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  if (uFilm0.K.w > 0.0 || uFilm1.K.w > 0.0) c = filmOver(filmOver(c, p, uFilm0, tFilm0, gF0), p, uFilm1, tFilm1, gF1);
#ifdef HAS_FX
  if (fxIn(p)) {
#ifdef FX_STRIP
    c = stripShade(barShade(c, p), p);
#endif
#ifdef FX_MORPH
    c = morphOver(c, p);
#endif
  }
#endif
#endif
  return c;
}

// (round 106) the film's scrub line, premultiplied: a hairline, full where
// the film has played, a bead at its head that swells under the pointer
vec4 scrubAt(vec2 uv) {
  if (uScrubK.y <= 0.0) return vec4(0.0);
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  vec4 b = uScrub;
  // (round 108: turned along a phone, w 1, it runs down its length)
  bool v = uScrubK.w > 0.5;
  if (v) {
    p = p.yx;
    b = b.yxwz;
  }
  float cy = b.y + b.w * 0.5;
  // (round 111: the reel's half height, a little taller under the pointer)
  float rh = min(REEL_H + 1.5 * uScrubK.z, b.w * 0.5 - 2.0);
  float reach = max(9.0, rh + 4.0);
  if (abs(p.y - cy) > reach || p.x < b.x - 9.0 || p.x > b.x + b.z + 9.0) return vec4(0.0);
  float hx = b.x + b.z * uScrubK.x;
  float played = clamp((hx - p.x) * uDpr + 0.5, 0.0, 1.0);
  vec4 o = vec4(0.0);
  // (the line, full where the film has played, and its bead: till the reel is in)
  if (uReelK.z < 1.0) {
    float lw = mix(1.0, 1.5, uScrubK.z);
    float line = clamp(0.5 - (length(vec2(max(abs(p.x - b.x - b.z * 0.5) - b.z * 0.5, 0.0), p.y - cy)) - lw) * uDpr, 0.0, 1.0);
    float bead = clamp(0.5 - (length(p - vec2(hx, cy)) - mix(4.0, 6.0, uScrubK.z)) * uDpr, 0.0, 1.0);
    float a = max(line * mix(0.3, 1.0, played), bead) * (1.0 - uReelK.z);
    o = vec4(uScrubC * a, a);
  }
  if (uReelK.z > 0.0) {
    vec4 r = vec4(b.x, cy - rh, b.z, 2.0 * rh);
    float d = boxD(p, r, REEL_R);
    vec4 f = vec4(0.0);
    if (d < 1.0) {
      // (as many whole frames along it as fit at its height, each cut to
      // its share about its middle; the film's time at each share's middle)
      float n = max(1.0, floor(b.z / (r.w * uReelK.w) + 0.5));
      float cw = b.z / n;
      float x = p.x - b.x;
      float i = clamp(floor(x / cw), 0.0, n - 1.0);
      vec2 t = vec2((x - i * cw) / cw, (p.y - r.y) / r.w);
      // (turned with the controls, a quarter clockwise: its frames' tops to the right)
      if (v) t.y = 1.0 - t.y;
      float s = cw / r.w / uReelK.w;
      t = s < 1.0 ? vec2(0.5 + (t.x - 0.5) * s, t.y) : vec2(t.x, 0.5 + (t.y - 0.5) / s);
      // (a hair in from its frame's edges: nothing read from the next one)
      t = clamp(t, vec2(0.01), vec2(0.99));
      float nf = uReelK.x * uReelK.y;
      float j = min(floor((i + 0.5) / n * nf), nf - 1.0);
      vec2 cell = vec2(mod(j, uReelK.x), floor(j / uReelK.x));
      vec3 c = texture2D(tReel, vec2((cell.x + t.x) / uReelK.x, 1.0 - (cell.y + t.y) / uReelK.y)).rgb;
      // (what is still to play, dimmer; a hair of shade between two frames)
      float seam = min(i > 0.0 ? x - i * cw : 9.0, i < n - 1.0 ? (i + 1.0) * cw - x : 9.0);
      c *= mix(0.55, 1.0, played) * mix(0.5, 1.0, clamp(seam * uDpr, 0.0, 1.0));
      float a = clamp(0.5 - d * uDpr, 0.0, 1.0);
      f = vec4(c * a, a);
      // (its edge, a hairline of the controls' ink)
      float e = clamp(1.0 - abs(d + 0.5) * uDpr, 0.0, 1.0) * 0.3;
      f = vec4(uScrubC * e, e) + f * (1.0 - e);
    }
    // ITS HEAD: a bar across it standing out of it a little, white ringed
    // with the controls' ink (read on any frame), wider under the pointer
    float hw = mix(1.5, 2.25, uScrubK.z);
    float hd = boxD(p, vec4(hx - hw, cy - rh - 3.0, 2.0 * hw, 2.0 * rh + 6.0), hw);
    float head = clamp(0.5 - (hd - 1.0) * uDpr, 0.0, 1.0);
    vec3 hc = mix(uScrubC, vec3(1.0), clamp(0.5 - hd * uDpr, 0.0, 1.0));
    f = vec4(hc * head, head) + f * (1.0 - head);
    o = f * uReelK.z + o * (1.0 - f.a * uReelK.z);
  }
  return o * uScrubK.y;
}

float eqAt(vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  vec2 q = (p - uEq.xy) / max(uEq.zw, vec2(1.0)) * 24.0;
  if (q.x < -3.0 || q.x > 27.0 || q.y < -3.0 || q.y > 27.0) return 0.0;
  float k = uEq.z / 24.0;
  float a = 0.0;
  for (int i = 0; i < 5; i++) {
    float d = length(vec2(q.x - 3.0 - 4.5 * float(i), max(abs(q.y - 12.0) - uEqH[i], 0.0))) * k - uEqS * 0.5;
    a = max(a, clamp(0.5 - d * uDpr, 0.0, 1.0));
  }
  return a;
}

vec3 conicAt(float t) {
  t = fract(t) * 5.0;
  vec3 c0 = vec3(0.302, 1.0, 0.604), c1 = vec3(0.302, 0.776, 1.0), c2 = vec3(0.545, 0.361, 1.0);
  vec3 c3 = vec3(1.0, 0.302, 0.62), c4 = vec3(1.0, 0.722, 0.302);
  if (t < 1.0) return mix(c0, c1, t);
  if (t < 2.0) return mix(c1, c2, t - 1.0);
  if (t < 3.0) return mix(c2, c3, t - 2.0);
  if (t < 4.0) return mix(c3, c4, t - 3.0);
  return mix(c4, c0, t - 4.0);
}
// the running head: nothing all round but for a tail of colour ending in white
vec4 headAt(float t) {
  vec4 a = vec4(0.302, 0.776, 1.0, 0.0), b = vec4(0.302, 1.0, 0.604, 0.85), w = vec4(1.0);
  if (t < 0.62) return a;
  if (t < 0.86) return mix(a, b, (t - 0.62) / 0.24);
  if (t < 0.97) return mix(b, w, (t - 0.86) / 0.11);
  return mix(w, vec4(1.0, 1.0, 1.0, 0.0), (t - 0.97) / 0.03);
}
vec4 over(vec4 t, vec3 c, float a) { return vec4(c * a, a) + t * (1.0 - a); }
// the ring, premultiplied: its glow (the line and its head, wide and soft),
// the line itself, the head on it
vec4 neonAt(vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  float lw = uNeonP.x;
  float G = uNeonP.y;
  vec2 c = uNeon.xy + uNeon.zw * 0.5;
  vec2 hb = uNeon.zw * 0.5 - lw * 0.5;
  float r = hb.y;
  vec2 q = abs(p - c) - (hb - r);
  float d = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r);
  float sg = max(7.0 * G, 0.5);
  float wd = lw * (1.0 + 3.0 * G);
  float se = sqrt(sg * sg + wd * wd / 12.0);
  float glow = min(1.0, wd / (sg * 2.5066)) * exp(-d * d / (2.0 * se * se));
  if (glow < 0.002 && d > lw * 2.0) return vec4(0.0);
  float ang = atan(p.y - c.y, p.x - c.x);
  vec3 g = conicAt((ang - uNeonP.z + 1.5708) / 6.28318);
  vec4 h = headAt(fract((ang - uNeonP.w + 1.5708) / 6.28318));
  float aa = 0.5 / uDpr;
  vec4 t = vec4(0.0);
  t = over(t, g, 0.55 * glow);
  t = over(t, h.rgb, 0.9 * glow * h.a);
  t = over(t, g, clamp((lw * 0.5 - d) / aa * 0.5 + 0.5, 0.0, 1.0));
  t = over(t, h.rgb, clamp((lw * 0.8 - d) / aa * 0.5 + 0.5, 0.0, 1.0) * h.a);
  return t * uNeonA;
}

float uncover() {
  if (uInkIn >= 1.0) return 1.0;
  float w = clamp((uInkIn * 1.5 - vUv.x * 0.5) * 2.0, 0.0, 1.0);
  return w * w * (3.0 - 2.0 * w);
}
float depthAt(vec2 uv) { return texture2D(tMap, uv).r; }
// how the type at uv comes in as its map has it (and goes: fade, lift; all:
// the whole layer goes, not only what the map holds): x how much of it
// shows, y how far it still is from its place (uv)
vec2 cameIn(sampler2D rev, vec2 uv, vec4 L, float pace, float all) {
  // (round 97) all of it in (src/core/unveil.ts: its time is 1e3 then), and
  // not going, or going all at once: what the map would say, without it
  // (it was read at every pixel of an open page, every frame)
  if (L.y > 500.0 && (all > 0.5 || (L.z >= 1.0 && L.w == 0.0))) return vec2(mix(1.0, L.z, all), L.w * all / uRes.y);
  vec4 m = texture2D(rev, vec2(uv.x, 1.0 - uv.y));
  float k = floor(m.a * 255.0 + 0.5);
  float on = max(step(0.5, k), all);
  float lift = L.w * on / uRes.y;
  if (k < 0.5) return vec2(mix(1.0, L.z, on), lift);
  float f = step(127.5, k);
  float rise = max((k - 128.0 * f) * 0.02, 0.001);
  float rp = clamp((L.y - m.g * 2.55) / rise, 0.0, 1.0);
  float left = (1.0 - rp) * (1.0 - rp) * mix(1.0, 1.0 - rp, f);
  float ap = clamp((L.y - m.r * 2.55) / mix(0.42 * pace, rise, f), 0.0, 1.0);
  float dy = m.b * 25.5 * left / uRes.y;
  // (round 90) a part rising into place shows only its own type: what lies
  // above its place, where it reads from, may be another's (a chip's foot
  // read by the chips below it as they rose, seen again under it, a dark
  // stripe)
  if (dy > 0.0) {
    vec4 s = texture2D(rev, vec2(uv.x, 1.0 - uv.y - dy));
    if (any(greaterThan(abs(s - m), vec4(0.5 / 255.0)))) return vec2(0.0, lift + dy);
  }
  return vec2((1.0 - (1.0 - ap) * (1.0 - ap) * mix(1.0, 1.0 - ap, f)) * L.z, lift + dy);
}
// a texture holding sub of the screen, read at uv (nothing outside it)
vec4 subAt(sampler2D tex, vec4 sub, vec2 uv) {
  vec2 q = (vec2(uv.x, 1.0 - uv.y) - sub.xy) / sub.zw;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec4(0.0);
  return texture2D(tex, vec2(q.x, 1.0 - q.y));
}
vec4 unveiled(sampler2D tex, vec4 sub, sampler2D rev, vec2 uv, vec4 L, float pace, float all) {
  vec2 a = cameIn(rev, uv, L, pace, all);
  vec4 c = subAt(tex, sub, uv + vec2(0.0, a.y));
  c.a *= a.x;
  return c;
}
// a page's progress ring at p (px, y down): the round, and the arc come so
// far, from the top, clockwise
vec4 ringAt(vec4 R, float k, vec2 p) {
  if (R.z <= 0.0) return vec4(0.0);
  vec2 d = p - R.xy;
  float band = clamp((R.w * 0.5 - abs(length(d) - R.z)) * uDpr + 0.5, 0.0, 1.0);
  if (band <= 0.0) return vec4(0.0);
  float t = fract(atan(d.x, -d.y) / 6.28318 + 1.0);
  return vec4(mix(uRingBg, uRingFg, step(t, k)), band);
}
vec4 layerAt(sampler2D tex, vec4 sub, sampler2D rev, vec4 L, vec4 clip, vec3 off, float pace, vec4 R, float rk, float bow, vec2 uv) {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
  vec2 hb = clip.zw * 0.5;
  // (its canvas's sides bowed as it turns: shown inside them, round 75)
  float sv = sin(3.14159 * clamp((p.y - clip.y) / max(clip.w, 1.0), 0.0, 1.0));
  // (round 86: and drawn in as the canvas is while its page scrolls, most
  // at the middle of its height, src/ribbon.ts uSqueeze: the type stood on
  // past its edges, over the gap beside it)
  vec2 sq = uSqueeze * vec2(clip.z * 0.014 * (0.5 + 0.5 * sv), clip.w * 0.006);
  vec2 q = abs(p - clip.xy - hb - vec2(bow * sv, 0.0)) - (hb - sq - off.z);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - off.z;
  float inside = clamp(0.5 - d * uDpr, 0.0, 1.0);
  if (inside <= 0.0) return vec4(0.0);
  vec2 luv = uv - vec2(off.x, -off.y) / uRes;
  vec2 a = cameIn(rev, luv, L, pace, 1.0);
  vec4 c = subAt(tex, sub, luv + vec2(0.0, a.y));
  c.a *= a.x;
  vec4 r = ringAt(R, rk, vec2(luv.x, 1.0 - luv.y - a.y) * uRes);
  r.a *= a.x;
  float o = r.a + c.a * (1.0 - r.a);
  c = vec4((r.rgb * r.a + c.rgb * c.a * (1.0 - r.a)) / max(o, 1e-4), o);
  c.a *= inside;
  return c;
}
// all the type over the print at uv, premultiplied
// (round 73: on a computer only its type as printed: the rest of this is a
// phone's or a tablet's, src/main.ts LAYERS; left in, every pixel of a
// computer's screen paid for it, unused)
vec4 typeAt(vec2 uv) {
#ifdef HAS_FILM
  // (the film there as worked out for the pixel; the type drawn out with
  // the controls as rubber is read elsewhere: the film there, then)
  FilmPx f0 = gF0;
  FilmPx f1 = gF1;
#endif
#ifdef HAS_FX
  bool fx = fxIn(vec2(uv.x, 1.0 - uv.y) * uRes);
#if defined(FX_RUBBER) || defined(FX_STRIP)
  if (fx && (uBarJ.x != 0.0 || uBarL.y > 0.0)) {
    vec2 w = barWarp(vec2(uv.x, 1.0 - uv.y) * uRes);
    uv = vec2(w.x / uRes.x, 1.0 - w.y / uRes.y);
    f0 = filmPx(w, uFilm0);
    f1 = filmPx(w, uFilm1);
  }
#endif
#endif
#ifndef LAYERS
  vec4 i = texture2D(tInk, uv);
#ifdef HAS_FILM
  vec2 px = vec2(uv.x, 1.0 - uv.y) * uRes;
  i.a *= uncover() * (1.0 - filmCover(px, 1.0, f0, f1));
  vec4 t = vec4(i.rgb * i.a, i.a);
  vec4 s;
#ifdef FX_MORPH
  if (fx) {
    t *= uiShown(px) * (1.0 - morphGone(px));
    s = scrubAt(onMorph(uv)) * shownIn(px, uBar, uBarV, 1.0);
    vec4 e = uiEdge(px);
    t = e + t * (1.0 - e.a);
    vec4 g = piecesAt(px);
    t = g + t * (1.0 - g.a);
  } else s = scrubAt(uv);
#else
  s = scrubAt(uv);
#endif
#ifdef FX_STRIP
  if (fx) {
    vec4 st = stripAt(px);
    t = st + t * (1.0 - st.a);
  }
#endif
  return s + t * (1.0 - s.a);
#else
  i.a *= uncover();
#ifdef HAS_HOLE
  // (round 117: a ring's pane held in its hole, src: paneHole)
  i.a *= paneHole(vec2(uv.x, 1.0 - uv.y) * uRes);
#endif
  return vec4(i.rgb * i.a, i.a);
#endif
#else
  vec2 iuv = uv;
  vec2 px = vec2(uv.x, 1.0 - uv.y) * uRes;
  // (the film's own button stays where it is, shown, as the corner labels
  // step aside and fade)
  // (round 108, the owner's word: the film's close button looked cut in
  // half. Just outside it and its controls the type stepping aside was
  // read from them, a copy of their edge beside them; what would be read
  // there from them is not read)
  float fu = 0.0;
  float ghost = 0.0;
#ifdef HAS_FILM
  fu = max(f0.ui, f1.ui);
#endif
  if (uUi.y > 0.0 && fu < 0.5) {
    iuv.y += (uv.y > 0.5 ? -1.0 : 1.0) * uUi.y / uRes.y;
#ifdef FX_MORPH
    if (fx) ghost = onFilmUi(vec2(iuv.x, 1.0 - iuv.y) * uRes);
#endif
  }
  // (round 73: and of that, only what the moment has: the ring's panes
  // coming in and the newsletter's ring (HAS_REV, HAS_NEON), the open
  // pages (HAS_LAY); src: Press render picks the pass built for it)
#ifdef HAS_REV
  vec4 i = uRev.x > 0.5 ? unveiled(tInk, vec4(0.0, 0.0, 1.0, 1.0), tRev, iuv, uRev, uPace.x, 0.0) : texture2D(tInk, iuv);
#else
  vec4 i = texture2D(tInk, iuv);
#endif
  // (round 109: the controls' and the labels' own coming and going, only
  // in the pass built for the moment they move: lying still, all of the
  // controls are shown and the labels are gone)
  // (round 117: and a ring's pane, its field's neon too, held in its
  // hole, src: paneHole)
#ifdef HAS_HOLE
  float hole = paneHole(px);
#else
  float hole = 1.0;
#endif
#ifdef FX_MORPH
  i.a *= uncover() * max(uUi.x, fu) * (fx ? uiUnrolled(px) * (1.0 - ghost) : 1.0) * hole;
#else
  i.a *= uncover() * max(uUi.x, fu) * hole;
#endif
  vec4 t = vec4(i.rgb * i.a, i.a);
#ifdef HAS_NEON
  if (uNeonA > 0.0) t += neonAt(uv) * hole * (1.0 - i.a);
#endif
  if (uEqC.a > 0.0) {
    float e = eqAt(iuv) * uEqC.a * uUi.x * uncover();
    t = vec4(uEqC.rgb * e, e) + t * (1.0 - e);
  }
#ifdef HAS_LAY
  // (under the film's sheet, but for its close button)
#ifdef HAS_FILM
  float fc = 1.0 - filmCover(px, 0.0, f0, f1);
#ifdef FX_MORPH
  if (fx) fc *= 1.0 - morphGone(px);
#endif
#elif defined(FILM_REST)
  // (round 111: away from the film and its controls, src: Press filmRects,
  // the page's type gone only as far as its page is cleared to its paper)
  float fc = 1.0 - uFilm0.F.z * uFilm0.K.w * filmWindow(px, uFilm0);
#else
  float fc = 1.0;
#endif
  // (round 110: not under the film where it covers the page wholly)
  if (uLay0.x > 0.5 && fc > 0.0) {
    vec4 l = layerAt(tLay0, uSub0, tRev0, uLay0, uClip0, uOff0, uPace.y, uRing0, uRingK.x, uBow.x, uv);
    l.a *= fc;
    t = vec4(l.rgb * l.a, l.a) + t * (1.0 - l.a);
  }
  if (uLay1.x > 0.5 && fc > 0.0) {
    vec4 l = layerAt(tLay1, uSub1, tRev1, uLay1, uClip1, uOff1, uPace.z, uRing1, uRingK.y, uBow.y, uv);
    l.a *= fc;
    t = vec4(l.rgb * l.a, l.a) + t * (1.0 - l.a);
  }
#endif
#ifdef HAS_FX
  vec4 s;
#ifdef FX_MORPH
  if (fx) {
    vec4 e = uiEdge(px);
    t = e + t * (1.0 - e.a);
    vec4 g = piecesAt(px);
    t = g + t * (1.0 - g.a);
    s = scrubAt(onMorph(uv)) * shownIn(px, uBar, uBarV, 1.0);
  } else s = scrubAt(uv);
#else
  s = scrubAt(uv);
#endif
#ifdef FX_STRIP
  if (fx) {
    vec4 st = stripAt(px);
    t = st + t * (1.0 - st.a);
  }
#endif
  return s + t * (1.0 - s.a);
#elif defined(HAS_FILM)
  vec4 s = scrubAt(uv);
  return s + t * (1.0 - s.a);
#else
  return t;
#endif
#endif
}
// (round 110) the scene under the print, but where the film covers it wholly
vec3 sceneAt(vec2 uv) {
#ifdef HAS_FILM
  if (gF0.a >= 1.0 || gF1.a >= 1.0) return vec3(0.0);
#endif
  return texture2D(tScene, uv).rgb;
}
vec3 printAt(vec2 uv) {
#ifdef HAS_FILM
  filmAt(uv);
#endif
  vec4 t = typeAt(uv);
  return filmOver(sceneAt(uv), uv) * (1.0 - t.a) + t.rgb;
}
void main() {
  // the flat sheet: the print as it is, and the faint sheen a flat sheet
  // takes (what the rest below comes to with no dip and no push, in two
  // reads instead of ten; most frames, on a phone)
  // (round 70: and wherever the sheet lies flat under a finger's swipe too,
  // away from its dip and its lane: there the rest below came to the same,
  // ten reads and more for each pixel of the screen while a finger is on it)
  // (round 116: the print read in one place for both, the flat sheet's and
  // the pressed one's, and each side's colours below in turn: each read of
  // it is all of the type's and the film's work, and a pass holding four
  // of them cost every pixel twice what its one read did, pressed or not)
  vec2 uv = vUv;
  float h = 0.0;
  vec3 n = vec3(0.0, 0.0, 1.0);
  vec2 v = vec2(0.0);
  vec4 m = uFlat > 0.5 ? vec4(0.0) : texture2D(tMap, vUv);
  bool level = uFlat > 0.5 || (abs(m.r) < 4e-4 && abs(m.g) < 0.02 && dot(m.ba, m.ba) * uGain * uGain < 0.04);
  if (!level) {
    h = m.r;
    // slope of the sheet (it sinks by depth\xB7uDeep), y up; taken over two
    // texels each way so it stays smooth between the map's points
    vec2 ex = vec2(uTexel.x, 0.0) * 1.5, ey = vec2(0.0, uTexel.y) * 1.5;
    vec2 k = vec2(1.0 / (2.0 * ex.x * uRes.x), 1.0 / (2.0 * ey.y * uRes.y)) * uDeep;
    vec2 g = vec2(depthAt(vUv + ex) - depthAt(vUv - ex), depthAt(vUv + ey) - depthAt(vUv - ey)) * k;
    n = normalize(vec3(g, 1.0));
    // the push, limited
    v = m.ba * uGain;
    float l = length(v);
    if (l > uMax) v *= uMax / l;
    // the print follows its sheet into the dip, and the hand drags it
    // (under half a pixel it is not moved at all: a print sampled between
    // its pixels is a blurred print)
    // (round 108, the owner's word: on the FULL page the finger is as it is
    // everywhere, its dent lit and shaded, but the names are not drawn into
    // it, smaller: they swell under it, src/list.ts lens; round 107 pushed
    // the whole sheet up there)
    vec2 off = g * uBend * (1.0 - uStill) + v;
    off *= smoothstep(0.3, 0.9, length(off));
    uv = clamp(vUv - off / uRes, 0.0, 1.0);
  }
  // (the print where it lands, read once: its picture and its type serve
  // the sheen below too; round 50)
#ifdef HAS_FILM
  filmAt(uv);
#endif
  vec4 ink = typeAt(uv);
  vec3 scene = filmOver(sceneAt(uv), uv);
  vec3 c = scene * (1.0 - ink.a) + ink.rgb;
  float lum = dot(scene, vec3(0.3, 0.59, 0.11));
  if (level) {
    c += vec3(1.0, 0.99, 0.97) * pow(normalize(vec3(-0.42, 0.5, 0.86)).z, 28.0) * uGloss * mix(0.05, 1.0, lum) * (1.0 - 0.9 * smoothstep(0.75, 0.95, lum)) * (1.0 - ink.a);
    gl_FragColor = vec4(c, 1.0);
    return;
  }
#ifndef CALM
  // (round 116: none of it in the passes for a sheet no pixel of which is
  // pushed so far, CALM, src: Press parting)
  vec2 sp = v * uSplit / uRes;
  if (dot(sp, sp) * dot(uRes, uRes) > 0.01) {
    // (red from one side, blue from the other; round 118: two plain reads,
    // not a loop bounded by a uniform, ANGLE's Metal translation of which
    // is one of the suspects of the owner's Chrome losing its GPU)
    c.r = printAt(clamp(uv + sp, 0.0, 1.0)).r;
    c.b = printAt(clamp(uv - sp, 0.0, 1.0)).b;
  }
#endif
  // light grazing from the upper left: one slope lit, the other in shade
  // (never past paper white: light above white would bloom over the type)
  vec3 L = normalize(vec3(-0.42, 0.5, 0.86));
  float lit = dot(n, L) - L.z;            // 0 on the flat sheet
  // (bare white paper takes the shade more lightly, as real paper does)
  float bright = smoothstep(0.85, 1.0, dot(c, vec3(0.3, 0.59, 0.11)));
  c = min(c * (1.0 + lit * uLight * mix(1.0, 0.7, bright)), max(c, vec3(1.0)));
  // the bottom of the dip sits a little in its own shade
  c *= 1.0 - max(h, 0.0) * 0.07;
  // a broad sheen on the pictures (on bare paper and on the type it would
  // only glare)
  vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);
  float spec = pow(max(dot(R, L), 0.0), 28.0);
  float onType = ink.a;
  c += vec3(1.0, 0.99, 0.97) * spec * uGloss * mix(0.05, 1.0, lum) * (1.0 - 0.9 * smoothstep(0.75, 0.95, lum)) * (1.0 - onType);
  gl_FragColor = vec4(c, 1.0);
}
`,
  DENT_MAP_SIZE = 320,
  DENT_SIM_HZ = 120,
  DENT_PRESS_MIN = 0.85,
  DENT_FEELS = {
    soft: {
      depth: 0.4,
      light: 0.75,
      size: 0.085,
    },
    medium: {
      depth: 0.56,
      light: 0.85,
      size: 0.09,
    },
    deep: {
      depth: 0.72,
      light: 0.95,
      size: 0.095,
    },
  },
  DEEPEN_STILL_GAIN = 0.7,
  FILM_RECT_PAD = 52,
  FILM_SCISSOR_VARIANTS = [3, 6, 7, 8, 9],
  PageCompositor = class {
    constructor(e, t = !1) {
      this.renderer = e;
      this.layers = t;
      this.simScene = new THREE.Scene();
      this.postScene = new THREE.Scene();
      this.looks = [];
      this.calms = [];
      this.push = 0;
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.pointer = {
        x: 0,
        y: 0,
        px: 0,
        py: 0,
        on: !1,
        fresh: !0,
      };
      this.tip = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
      };
      this.depth = 0;
      this.kick = 0;
      this.clock = 0;
      this.carry = 0;
      this.quiet = 0;
      this.lifted = 0;
      this.asleep = !1;
      this.feel = DENT_FEELS.medium;
      this.W = 1;
      this.H = 1;
      this.deep0 = 0;
      this.rects = Array.from(
        {
          length: 12,
        },
        () => ({
          x: 0,
          y: 0,
          w: 0,
          h: 0,
        }),
      );
      this.nRects = 0;
      this.rest = Array.from(
        {
          length: 48,
        },
        () => ({
          x: 0,
          y: 0,
          w: 0,
          h: 0,
        }),
      );
      this.nRest = 0;
      this.ys = [];
      this.xs = [];
      this.calm = !1;
      let n = {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: !1,
      };
      (this.a = new THREE.WebGLRenderTarget(DENT_MAP_SIZE, DENT_MAP_SIZE, n)),
        (this.b = new THREE.WebGLRenderTarget(DENT_MAP_SIZE, DENT_MAP_SIZE, n)),
        (this.su = {
          tPrev: {
            value: null,
          },
          uTexel: {
            value: new THREE.Vector2(1 / DENT_MAP_SIZE, 1 / DENT_MAP_SIZE),
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uP: {
            value: new THREE.Vector2(-1e4, -1e4),
          },
          uQ: {
            value: new THREE.Vector2(-1e4, -1e4),
          },
          uRadius: {
            value: 70,
          },
          uPress: {
            value: 0,
          },
          uDt: {
            value: 1 / DENT_SIM_HZ,
          },
          uC2: {
            value: 600,
          },
          uK0: {
            value: 22,
          },
          uKF: {
            value: 900,
          },
          uDamp: {
            value: 0.9,
          },
          uVel: {
            value: new THREE.Vector2(),
          },
          uRelaxV: {
            value: 0.92,
          },
        }),
        (this.pu = {
          tScene: {
            value: null,
          },
          tInk: {
            value: null,
          },
          tMap: {
            value: null,
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uTexel: {
            value: new THREE.Vector2(1 / DENT_MAP_SIZE, 1 / DENT_MAP_SIZE),
          },
          uDeep: {
            value: 20,
          },
          uBend: {
            value: 11,
          },
          uLight: {
            value: REDUCED ? 0 : 0.75,
          },
          uGloss: {
            value: REDUCED ? 0 : 0.55,
          },
          uGain: {
            value: REDUCED ? 0 : 9,
          },
          uMax: {
            value: 26,
          },
          uSplit: {
            value: REDUCED ? 0 : 0.22,
          },
          uFlat: {
            value: 0,
          },
          uStill: {
            value: 0,
          },
          uInkIn: {
            value: 1,
          },
          tRev: {
            value: null,
          },
          uRev: {
            value: new THREE.Vector4(0, 1e3, 1, 0),
          },
          tLay0: {
            value: null,
          },
          tRev0: {
            value: null,
          },
          uLay0: {
            value: new THREE.Vector4(0, 1e3, 1, 0),
          },
          uClip0: {
            value: new THREE.Vector4(-1e5, -1e5, 2e5, 2e5),
          },
          uOff0: {
            value: new THREE.Vector3(),
          },
          tLay1: {
            value: null,
          },
          tRev1: {
            value: null,
          },
          uLay1: {
            value: new THREE.Vector4(0, 1e3, 1, 0),
          },
          uClip1: {
            value: new THREE.Vector4(-1e5, -1e5, 2e5, 2e5),
          },
          uOff1: {
            value: new THREE.Vector3(),
          },
          uPace: {
            value: new THREE.Vector3(1, 1, 1),
          },
          uDpr: {
            value: 1,
          },
          uSub0: {
            value: new THREE.Vector4(0, 0, 1, 1),
          },
          uSub1: {
            value: new THREE.Vector4(0, 0, 1, 1),
          },
          uRing0: {
            value: new THREE.Vector4(),
          },
          uRing1: {
            value: new THREE.Vector4(),
          },
          uRingK: {
            value: new THREE.Vector2(),
          },
          uBow: {
            value: new THREE.Vector2(),
          },
          uSqueeze: {
            value: 0,
          },
          uRingFg: {
            value: new THREE.Vector3(),
          },
          uRingBg: {
            value: new THREE.Vector3(0.86, 0.86, 0.84),
          },
          uNeon: {
            value: new THREE.Vector4(),
          },
          uNeonP: {
            value: new THREE.Vector4(1.5, 1, 0, 0),
          },
          uNeonA: {
            value: 0,
          },
          uHole: {
            value: new THREE.Vector4(0, 0, -1, 0),
          },
          uHoleT: {
            value: 0,
          },
          uHoleBox: {
            value: new THREE.Vector4(),
          },
          uEq: {
            value: new THREE.Vector4(),
          },
          uEqH: {
            value: [0, 0, 0, 0, 0],
          },
          uEqS: {
            value: 2,
          },
          uEqC: {
            value: new THREE.Vector4(1, 1, 1, 0),
          },
          uUi: {
            value: new THREE.Vector2(1, 0),
          },
          tFilm0: {
            value: null,
          },
          tFilm1: {
            value: null,
          },
          uFilm0: {
            value: makeFilmLayerUniforms(),
          },
          uFilm1: {
            value: makeFilmLayerUniforms(),
          },
          uScrub: {
            value: new THREE.Vector4(),
          },
          uScrubK: {
            value: new THREE.Vector4(),
          },
          uScrubC: {
            value: new THREE.Vector3(1, 1, 1),
          },
          tReel: {
            value: null,
          },
          uReelK: {
            value: new THREE.Vector4(8, 4, 0, 16 / 9),
          },
          uBar: {
            value: new THREE.Vector4(),
          },
          uBarV: {
            value: new THREE.Vector4(),
          },
          uBarA: {
            value: 1,
          },
          uPill: {
            value: new THREE.Vector4(),
          },
          uPillV: {
            value: new THREE.Vector4(),
          },
          uPillA: {
            value: 1,
          },
          uMorph: {
            value: new THREE.Vector4(),
          },
          uMorphK: {
            value: new THREE.Vector4(),
          },
          uMorphP: {
            value: 1,
          },
          uMorphAt: {
            value: new THREE.Vector4(),
          },
          uMorphOff: {
            value: 0,
          },
          uMorphH: {
            value: 0,
          },
          tGlyph: {
            value: null,
          },
          uGlyR: {
            value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()),
          },
          uGlyS: {
            value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()),
          },
          uGlyD: {
            value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()),
          },
          uGlyK: {
            value: [0, 0, 0, 0, 0],
          },
          uGlyA: {
            value: 0,
          },
          uBarJ: {
            value: new THREE.Vector4(),
          },
          uBarL: {
            value: new THREE.Vector2(),
          },
          tSnap: {
            value: null,
          },
          uStripB: {
            value: new THREE.Vector4(),
          },
          uStripA: {
            value: new THREE.Vector4(),
          },
          uStripS: {
            value: new THREE.Vector3(0, 0, 1),
          },
          uStripK: {
            value: new THREE.Vector4(),
          },
          uFxR: {
            value: [0, 1, 2, 3].map(() => new THREE.Vector4(1, 1, 0, 0)),
          },
          uStripP: {
            value: 0,
          },
          uStripC: {
            value: new THREE.Vector4(),
          },
          uStripL: {
            value: new THREE.Vector2(),
          },
        });
      let s = (c, h, u = {}) => {
        let f = new THREE.Mesh(
          new THREE.PlaneGeometry(2, 2),
          new THREE.ShaderMaterial({
            vertexShader: fullscreenVert,
            fragmentShader: c,
            uniforms: h,
            defines: u,
            depthTest: !1,
            depthWrite: !1,
          }),
        );
        return (f.frustumCulled = !1), f;
      };
      this.simScene.add(s(dentFieldFrag, this.su));
      let r = {
        FX_MORPH: "",
        FX_STRIP: "",
        FX_RUBBER: "",
      };
      (this.post = s(
        pageCompositorFrag,
        this.pu,
        t
          ? {
              LAYERS: "",
              HAS_REV: "",
              HAS_NEON: "",
              HAS_LAY: "",
              HAS_FILM: "",
              HAS_HOLE: "",
              ...r,
            }
          : {},
      )),
        this.postScene.add(this.post);
      let a = (c) =>
        new THREE.ShaderMaterial({
          vertexShader: fullscreenVert,
          fragmentShader: pageCompositorFrag,
          uniforms: this.pu,
          defines: t
            ? {
                LAYERS: "",
                ...c,
              }
            : c,
          depthTest: !1,
          depthWrite: !1,
        });
      this.looks = t
        ? [
            a({}),
            a({
              HAS_REV: "",
              HAS_NEON: "",
              HAS_HOLE: "",
            }),
            a({
              HAS_LAY: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
            }),
            this.post.material,
            a({
              HAS_FILM: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              ...r,
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              FX_MORPH: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              FX_STRIP: "",
            }),
            a({
              HAS_LAY: "",
              HAS_FILM: "",
              FX_RUBBER: "",
            }),
            a({
              HAS_NEON: "",
              HAS_HOLE: "",
            }),
            a({
              FILM_REST: "",
            }),
            a({
              HAS_LAY: "",
              FILM_REST: "",
            }),
            a({
              HAS_FILM: "",
              FX_STRIP: "",
            }),
            a({
              HAS_FILM: "",
              ...r,
            }),
            a({
              HAS_HOLE: "",
            }),
          ]
        : [
            this.post.material,
            a({
              HAS_FILM: "",
            }),
            a({
              HAS_FILM: "",
              ...r,
            }),
            a({
              HAS_FILM: "",
              FX_MORPH: "",
            }),
            a({
              HAS_FILM: "",
              FX_RUBBER: "",
            }),
            a({
              HAS_HOLE: "",
            }),
          ];
      let o = (c) => "FX_MORPH" in c && "FX_STRIP" in c && "FX_RUBBER" in c;
      this.calms = this.looks.map((c) => {
        let h = c.defines;
        return CHROMIUM_DESK && o(h)
          ? c
          : a({
              ...h,
              CALM: "",
            });
      });
      for (let c of [this.a, this.b]) e.setRenderTarget(c), e.setClearColor(0, 0), e.clear();
      e.setRenderTarget(null),
        window.addEventListener(
          "pointermove",
          (c) => {
            let h = this.pointer;
            (h.x = c.clientX), (h.y = c.clientY), h.on || (h.fresh = !0), (h.on = !0);
          },
          {
            passive: !0,
          },
        );
      let l = () => (this.pointer.on = !1);
      document.addEventListener("pointerleave", l),
        window.addEventListener("pointerup", (c) => c.pointerType !== "mouse" && l()),
        window.addEventListener("blur", l);
    }
    get materials() {
      return [...sceneMaterials(this.simScene, this.postScene), ...this.looks, ...this.calms];
    }
    pass(e) {
      return this.parting() ? this.looks[e] : this.calms[e];
    }
    parting() {
      let e = this.pu,
        t = e.uRes.value,
        n = Math.min(this.push * 1.01 * e.uGain.value, e.uMax.value) * e.uSplit.value;
      return (n * n * (t.x * t.x + t.y * t.y)) / Math.min(t.x * t.x, t.y * t.y) > 0.005;
    }
    tap(e, t) {
      let n = this.pointer;
      n.on || ((n.x = n.px = e), (n.y = n.py = t), (n.on = !0), (n.fresh = !0)), (this.kick = 1);
    }
    feign(e, t) {
      let n = this.pointer;
      n.on || (n.fresh = !0), (n.x = e), (n.y = t), (n.on = !0);
    }
    lift() {
      this.pointer.on = !1;
    }
    get inkIn() {
      return this.pu.uInkIn.value;
    }
    set inkIn(e) {
      this.pu.uInkIn.value = e;
    }
    set still(e) {
      e !== this.pu.uStill.value && ((this.pu.uStill.value = e), this.deepen());
    }
    deepen() {
      if (REDUCED) return;
      let e = this.deep0 * (1 + DEEPEN_STILL_GAIN * this.pu.uStill.value);
      (this.pu.uDeep.value = e), (this.pu.uBend.value = e * 0.55);
    }
    setFeel(e) {
      (this.feel = DENT_FEELS[e]), this.size();
    }
    resize(e, t) {
      (this.W = e), (this.H = t);
      let n = Math.max(16, Math.round((DENT_MAP_SIZE * t) / e));
      this.a.setSize(DENT_MAP_SIZE, n),
        this.b.setSize(DENT_MAP_SIZE, n),
        this.su.uRes.value.set(e, t),
        this.su.uTexel.value.set(1 / DENT_MAP_SIZE, 1 / n),
        this.pu.uRes.value.set(e, t),
        this.pu.uTexel.value.set(1 / DENT_MAP_SIZE, 1 / n),
        (this.pu.uDpr.value = this.renderer.getPixelRatio()),
        this.size();
    }
    reveal(e) {
      (this.pu.tRev.value = e?.tex ?? null),
        e && (this.pu.uPace.value.x = e.pace),
        this.pu.uRev.value.set(e && e.laid ? 1 : 0, e?.t ?? 1e3, e?.fade ?? 1, e?.lift ?? 0);
    }
    neon(e, t = 1.5, n = 1, s = 0, r = 0, a = 1) {
      let o = this.pu;
      (o.uNeonA.value = e ? a : 0), e && (o.uNeon.value.set(e.x, e.y, e.w, e.h), o.uNeonP.value.set(t, n, s, r));
    }
    hole(e, t = 0, n = null, s = 0) {
      let r = this.pu;
      if (!e || !n) return void r.uHole.value.setZ(-1);
      r.uHole.value.set(e.c[0], e.c[1], e.r, e.blob),
        (r.uHoleT.value = t),
        r.uHoleBox.value.set(n.x, n.y + s, n.x + n.w, n.y + s + n.h);
    }
    eq(e, t = [], n = 2, s = [1, 1, 1], r = 1) {
      let a = this.pu;
      if ((a.uEqC.value.set(s[0], s[1], s[2], e ? r : 0), !!e)) {
        a.uEq.value.set(e.x, e.y, e.w, e.h);
        for (let o = 0; o < 5; o++) a.uEqH.value[o] = t[o] ?? 0;
        a.uEqS.value = n;
      }
    }
    eqTint(e) {
      this.pu.uEqC.value.set(e[0], e[1], e[2], this.pu.uEqC.value.w);
    }
    ui(e, t) {
      this.pu.uUi.value.set(e, t);
    }
    layer(e, t, n = null) {
      let s = this.pu,
        r = (e ? s.uLay1 : s.uLay0).value;
      if (!t) return void r.setX(0);
      (s[e ? "tLay1" : "tLay0"].value = t.tex),
        (s[e ? "tRev1" : "tRev0"].value = t.un.tex),
        r.set(1, t.un.laid ? t.un.t : 1e3, t.un.fade, t.un.lift);
      let a = t.clip ?? n;
      (e ? s.uClip1 : s.uClip0).value.set(a ? a.x : -1e5, a ? a.y : -1e5, a ? a.w : 2e5, a ? a.h : 2e5),
        (e ? s.uOff1 : s.uOff0).value.set(t.off[0], t.off[1], t.clip ? t.rad : a ? LAYER_CORNER_RADIUS : 0),
        s.uBow.value.setComponent(e, a?.bow ?? 0),
        s.uPace.value.setComponent(e ? 2 : 1, t.un.pace),
        (e ? s.uSub1 : s.uSub0).value.fromArray(t.sub);
      let o = (e ? s.uRing1 : s.uRing0).value;
      t.ring ? o.fromArray(t.ring) : o.set(0, 0, 0, 0), s.uRingK.value.setComponent(e, t.prog);
    }
    squeeze(e) {
      this.pu.uSqueeze.value = Math.max(0, e);
    }
    ringColours(e, t) {
      this.pu.uRingFg.value.fromArray(e), this.pu.uRingBg.value.fromArray(t);
    }
    film(e, t) {
      let n = this.pu,
        s = n[e ? "uFilm1" : "uFilm0"].value;
      if (((n[e ? "tFilm1" : "tFilm0"].value = t ? t.tex : null), !t)) return void s.K.set(0, 0, 0, 0);
      let r = (a, o) => a.set(o.x, o.y, o.w, o.h);
      r(s.box, t.box),
        s.K.set(Math.min(t.rad, t.box.w / 2, t.box.h / 2), t.fly, t.tex ? t.has : 0, t.a),
        s.F.set(0, t.work ? 1 : 0, t.hides, 0),
        r(s.V, t.film),
        s.P.set(t.filmRad, t.paper, t.light, 0),
        r(s.keep, t.keep),
        r(s.ui, t.ui),
        r(s.bar, t.bar),
        r(s.from, t.from),
        r(s.clip, t.clip),
        s.clipK.set(t.clip.bow ?? 0, t.squeeze ? 1 : 0),
        s.full.set(t.full ?? 0, t.turn ?? 0, t.pivot?.[0] ?? 0, t.pivot?.[1] ?? 0),
        s.twist.set(t.twist?.[0] ?? 0, t.twist?.[1] ?? 1),
        s.curl.set(t.curl ?? 0, 0);
    }
    filmRects() {
      let e = this.pu,
        t = e.uFilm0.value;
      if (e.uFilm1.value.K.w > 0 || t.K.w <= 0 || t.full.x > 0 || t.full.y !== 0 || t.twist.x !== 0 || t.clipK.x !== 0)
        return -1;
      let s = FILM_RECT_PAD,
        r = this.rects,
        a = 0,
        o = (p, v, _, T) => {
          if (_ <= p || T <= v) return;
          let y = r[a++];
          (y.x = Math.max(0, Math.floor(p - s))),
            (y.y = Math.max(0, Math.floor(v - s))),
            (y.w = Math.min(this.W, Math.ceil(_ + s)) - y.x),
            (y.h = Math.min(this.H, Math.ceil(T + s)) - y.y),
            (y.w <= 0 || y.h <= 0) && a--;
        },
        l = (p) => o(p.x, p.y, p.x + p.z, p.y + p.w),
        c = Math.max(t.box.z * 0.5, 1),
        h = Math.max(t.box.w * 0.5, 1),
        u = t.K.y > 1e-4 && t.K.y < 0.9999,
        f = u ? c * 1.08 + 4 : c + 2,
        d = u ? h * 1.13 + 4 : h + 2;
      o(t.box.x + c - f, t.box.y + h - d, t.box.x + c + f, t.box.y + h + d),
        t.from.z > 0 && t.K.y < 0.9999 && l(t.from),
        l(t.ui),
        l(t.bar),
        l(t.keep),
        l(e.uBar.value),
        l(e.uPill.value);
      let m = e.uScrub.value;
      e.uScrubK.value.y > 0 && o(m.x - 9, m.y - 9, m.x + m.z + 9, m.y + m.w + 9);
      for (let p of e.uFxR.value) o(p.x, p.y, p.z, p.w);
      for (let p = !0; p; ) {
        p = !1;
        for (let v = 0; v < a && !p; v++)
          for (let _ = v + 1; _ < a && !p; _++) {
            let T = r[v],
              y = r[_];
            if (T.x > y.x + y.w || y.x > T.x + T.w || T.y > y.y + y.h || y.y > T.y + T.h) continue;
            let b = Math.min(T.x, y.x),
              w = Math.min(T.y, y.y);
            (T.w = Math.max(T.x + T.w, y.x + y.w) - b),
              (T.h = Math.max(T.y + T.h, y.y + y.h) - w),
              (T.x = b),
              (T.y = w),
              (r[_] = r[a - 1]),
              (r[a - 1] = y),
              a--,
              (p = !0);
          }
      }
      let g = 0;
      for (let p = 0; p < a; p++) g += r[p].w * r[p].h;
      return (
        (this.nRects = a),
        !a || g > 0.9 * this.W * this.H
          ? -1
          : (this.restRects(), t.K.w >= 1 && t.F.z >= 1 && !u && !(t.from.z > 0 && t.K.y < 0.9999) ? 11 : 12)
      );
    }
    restRects() {
      let e = this.rects,
        t = this.nRects,
        n = this.ys;
      (n.length = 0), n.push(0, this.H);
      for (let l = 0; l < t; l++) n.push(e[l].y, e[l].y + e[l].h);
      n.sort((l, c) => l - c);
      let s = this.rest,
        r = 0,
        a = 0,
        o = this.xs;
      for (let l = 0; l + 1 < n.length; l++) {
        let c = n[l],
          h = n[l + 1];
        if (h <= c) continue;
        o.length = 0;
        for (let m = 0; m < t; m++) e[m].y <= c && e[m].y + e[m].h >= h && o.push(e[m].x, e[m].x + e[m].w);
        for (let m = 2; m < o.length; m += 2)
          for (let g = m; g >= 2 && o[g - 2] > o[g]; g -= 2) {
            let p = o[g - 2],
              v = o[g - 1];
            (o[g - 2] = o[g]), (o[g - 1] = o[g + 1]), (o[g] = p), (o[g + 1] = v);
          }
        let u = r,
          f = 0;
        for (let m = 0; m <= o.length; m += 2) {
          let g = m < o.length ? o[m] : this.W;
          if (g > f && r < s.length) {
            let p = s[r++];
            (p.x = f), (p.y = c), (p.w = g - f), (p.h = h - c);
          }
          m < o.length && (f = Math.max(f, o[m + 1]));
        }
        let d = r - u === u - a;
        for (let m = 0; d && m < r - u; m++)
          d = s[a + m].x === s[u + m].x && s[a + m].w === s[u + m].w && s[a + m].y + s[a + m].h === c;
        if (d && r > u) {
          for (let m = 0; m < r - u; m++) s[a + m].h += h - c;
          r = u;
        } else a = u;
      }
      this.nRest = r;
    }
    bar(e, t, n) {
      let s = this.pu;
      s.uBar.value.set(e ? e.x : 0, e ? e.y : 0, e ? e.w : 0, e ? e.h : 0),
        s.uBarV.value.set(t.x, t.y, t.w, t.h),
        (s.uBarA.value = n);
    }
    morph(e, t, n, s, r, a, o, l, c = 0) {
      let h = this.pu;
      (h.uMorphH.value = c),
        h.uMorph.value.set(e.x, e.y, e.w, e.h),
        h.uMorphK.value.set(t, n, s, r),
        (h.uMorphP.value = a),
        h.uMorphAt.value.set(o.x, o.y, o.w, o.h),
        (h.uMorphOff.value = l);
    }
    pieces(e, t, n, s, r, a) {
      let o = this.pu;
      if (((o.uGlyA.value = e ? a : 0), !e || a <= 0)) return;
      o.tGlyph.value = e;
      for (let c = 0; c < 5; c++) {
        let h = t[c],
          u = n[c],
          f = s[c];
        o.uGlyR.value[c].set(h.x, h.y, h.w, h.h),
          o.uGlyS.value[c].set(u.x, u.y, u.w, u.h),
          o.uGlyD.value[c].set(f.x, f.y, f.w, f.h);
      }
      let l = o.uGlyK.value;
      for (let c = 0; c < 5; c++) l[c] = r[c];
    }
    jelly(e, t, n, s = !1) {
      this.pu.uBarJ.value.set(e, t, n, s ? 1 : 0);
    }
    strip(e, t, n, s, r, a, o, l, c, h = 0, u = null) {
      let f = this.pu;
      f.uStripA.value.set(n, e ? s : 0, u ? u.c[0] : t.x + t.w / 2, u ? u.c[1] : t.y + t.h / 2),
        f.uStripC.value.set(u?.x ?? 0, u?.y ?? 0, u?.r ?? 0, u ? 1 : 0),
        !(!e || s <= 0) &&
          ((f.tSnap.value = e),
          f.uStripB.value.set(t.x, t.y, t.w, t.h),
          f.uStripS.value.set(r[0], r[1], Math.max(1, r[2])),
          f.uStripK.value.set(a, o, l, c),
          (f.uStripP.value = h),
          f.uStripL.value.set(u?.s ?? 0, u?.reach ?? 0));
    }
    lay(e) {
      this.pu.uBarL.value.set(e ?? 0, e === null ? 0 : 1);
    }
    pill(e, t, n) {
      let s = this.pu;
      s.uPill.value.set(e ? e.x : 0, e ? e.y : 0, e ? e.w : 0, e ? e.h : 0),
        s.uPillV.value.set(t.x, t.y, t.w, t.h),
        (s.uPillA.value = n);
    }
    reel(e) {
      let t = this.pu;
      (t.tReel.value = e), e || t.uReelK.value.setZ(0);
    }
    reelShown(e) {
      this.pu.uReelK.value.setZ(this.pu.tReel.value ? e : 0);
    }
    scrub(e, t, n, s, r, a = !1) {
      let o = this.pu;
      if ((o.uScrubC.value.setScalar(r), !e || n <= 0)) return void o.uScrubK.value.setY(0);
      o.uScrub.value.set(e.x, e.y, e.w, e.h), o.uScrubK.value.set(t, n, s, a ? 1 : 0);
    }
    size() {
      let e = Math.min(this.W, this.H),
        t = COARSE
          ? clamp(e * 0.2 * (this.feel.size / 0.09), 64, 120)
          : Math.max(52, Math.min(96, e * this.feel.size * 1.15)),
        n = this.feel.depth * (COARSE ? 1.3 : 1);
      (this.su.uRadius.value = t),
        (this.deep0 = t * n),
        this.deepen(),
        REDUCED || ((this.pu.uLight.value = this.feel.light), (this.pu.uMax.value = COARSE ? 34 : 26));
    }
    update(e) {
      let t = this.pointer,
        n = t.on && !this.calm,
        s = this.tip;
      t.fresh && ((t.px = t.x), (t.py = t.y), (s.x = t.x), (s.y = t.y), (s.vx = s.vy = 0), (t.fresh = !1)),
        (this.clock += e);
      let r = Math.max(e * 1e3, 1),
        a = Math.hypot(t.x - t.px, t.y - t.py) / r;
      this.lifted = n ? 0 : this.lifted + e;
      let o = n
          ? DENT_PRESS_MIN + (1 - DENT_PRESS_MIN) * Math.min(1, a / 0.8)
          : COARSE && this.lifted < 0.18 && !this.calm
            ? this.depth
            : 0,
        l = o > this.depth ? 0.12 : COARSE && this.depth > 0.1 ? 0.025 : 0.05;
      (this.depth += (o - this.depth) * (1 - Math.pow(1 - l, e * 60))),
        (this.kick *= Math.exp(-e * 6)),
        this.kick < 0.01 && (this.kick = 0);
      let c = 1 + 0.07 * Math.sin(this.clock * 1.3) + 0.03 * Math.sin(this.clock * 2.9 + 1),
        h = REDUCED ? 0 : Math.min(1.15, this.depth * c + this.kick * 0.3),
        u = this.su;
      if (((this.quiet = h < 0.001 ? this.quiet + e : 0), this.quiet > 2)) {
        this.asleep || ((this.asleep = !0), this.flatten()), (t.px = t.x), (t.py = t.y);
        return;
      }
      (this.asleep = !1),
        (u.uPress.value = h),
        n ? u.uVel.value.set((t.x - t.px) / r, -(t.y - t.py) / r) : u.uVel.value.set(0, 0);
      let f = Math.sin(this.clock * 0.7) * 3.5 + Math.sin(this.clock * 1.9 + 2) * 1.2,
        d = Math.cos(this.clock * 0.9) * 2.8 + Math.sin(this.clock * 1.5) * 0.9;
      for (this.carry = Math.min(this.carry + e, 4 / DENT_SIM_HZ); this.carry >= 1 / DENT_SIM_HZ; ) {
        this.carry -= 1 / DENT_SIM_HZ;
        let m = 1 / DENT_SIM_HZ,
          g = 260,
          p = 2 * 0.6 * Math.sqrt(g);
        (s.vx += (g * (t.x + f - s.x) - p * s.vx) * m),
          (s.vy += (g * (t.y + d - s.y) - p * s.vy) * m),
          (s.x += s.vx * m),
          (s.y += s.vy * m),
          u.uP.value.set(s.x, this.H - s.y),
          u.uQ.value.set(t.x, this.H - t.y),
          (u.tPrev.value = this.a.texture),
          this.renderer.setRenderTarget(this.b),
          this.renderer.render(this.simScene, this.cam),
          (this.push = Math.max(this.push * this.su.uRelaxV.value, u.uVel.value.length()));
        let v = this.a;
        (this.a = this.b), (this.b = v);
      }
      (t.px = t.x), (t.py = t.y);
    }
    fxRect() {
      let e = this.pu,
        t = e.uFxR.value;
      for (let c of t) c.set(1 / 0, 1 / 0, -1 / 0, -1 / 0);
      let n = (c, h, u) => {
          if (h.z <= 0 || h.w <= 0) return;
          let f = t[c];
          f.set(
            Math.min(f.x, h.x - u),
            Math.min(f.y, h.y - u),
            Math.max(f.z, h.x + h.z + u),
            Math.max(f.w, h.y + h.w + u),
          );
        },
        s = e.uMorphK.value,
        r = Math.abs(s.y) + Math.abs(s.z);
      (s.x > 0 || e.uGlyA.value > 0) && n(0, e.uMorph.value, r + 1.2 * e.uMorphH.value + 24),
        e.uMorphOff.value > 0 && n(0, e.uMorphAt.value, 4);
      let a = e.uBar.value;
      n(1, a, Math.min(a.z, a.w) + 40 + r), n(1, e.uScrub.value, r + 4), n(2, e.uPill.value, 4);
      let o = Math.abs(e.uUi.value.y) + 4;
      for (let c of [e.uFilm0.value, e.uFilm1.value]) c.K.w <= 0 || (n(2, c.ui, o), n(1, c.bar, o));
      let l = e.uStripA.value;
      if (l.y > 0) {
        let c = e.uStripB.value,
          h = e.uStripK.value,
          u =
            (e.uStripC.value.w > 0 ? e.uStripL.value.y : 0.5 * Math.hypot(c.z, c.w)) +
            Math.abs(h.y) +
            Math.abs(h.z) +
            1.2 * h.x +
            8;
        n(
          3,
          {
            x: l.z - u,
            y: l.w - u,
            z: 2 * u,
            w: 2 * u,
          },
          0,
        );
      }
    }
    flatten() {
      this.push = 0;
      let e = this.renderer,
        t = e.getClearColor(new THREE.Color()),
        n = e.getClearAlpha();
      e.setClearColor(0, 0);
      for (let s of [this.a, this.b]) e.setRenderTarget(s), e.clear();
      e.setClearColor(t, n);
    }
    warm(e, t, n, s) {
      let r = this.pu;
      (r.tScene.value = e), (r.tInk.value = t), (r.tMap.value = this.a.texture), this.renderer.setRenderTarget(n);
      for (let a of [...this.looks, ...this.calms])
        (this.post.material = a),
          this.renderer.render(this.postScene, this.cam),
          s?.(Object.keys(a.defines ?? {}).join("+") || "plain");
    }
    render(e, t, n = null, s, r) {
      let a = this.pu;
      (a.tScene.value = e), (a.tInk.value = t);
      let o = a.uFilm0.value.P,
        l = a.uFilm1.value.P,
        c = [o.y, l.y];
      r !== void 0 && (o.y = l.y = r);
      let h = s
        ? {
            l0: a.tLay0.value,
            l1: a.tLay1.value,
            s0: a.uSub0.value.toArray(),
            s1: a.uSub1.value.toArray(),
          }
        : null;
      s &&
        (s[0] && ((a.tLay0.value = s[0].tex), a.uSub0.value.fromArray(s[0].sub)),
        s[1] && ((a.tLay1.value = s[1].tex), a.uSub1.value.fromArray(s[1].sub))),
        (this.pu.tMap.value = this.a.texture),
        (this.pu.uFlat.value = this.asleep ? 1 : 0);
      let u = (M, x, E) => M.z <= 0 || E <= 0 || ((E >= 1 || this.layers) && x.z >= M.z && x.w >= M.w),
        f = a.uBar.value.z > 0,
        d = a.uPill.value.z > 0,
        m =
          a.uMorphK.value.x > 0 ||
          a.uMorphOff.value > 0 ||
          a.uGlyA.value > 0 ||
          !u(a.uBar.value, a.uBarV.value, a.uBarA.value) ||
          !u(a.uPill.value, a.uPillV.value, a.uPillA.value) ||
          ((f || d) && a.uUi.value.x > 0 && a.uUi.value.y > 0),
        g = a.uStripA.value.y > 0 || a.uBarL.value.y > 0,
        p = a.uBarJ.value.x !== 0,
        v = m || g || p,
        _ = +m + +g + +p == 1,
        T = v || f || d || a.uFilm0.value.K.w > 0 || a.uFilm1.value.K.w > 0 || a.uScrubK.value.y > 0;
      if (v) this.fxRect();
      else for (let M of a.uFxR.value) M.set(1, 1, 0, 0);
      let y = a.uHole.value.z >= 0,
        b;
      if (this.layers) {
        let M = a.uRev.value,
          x = M.x > 0.5 && !(M.y > 500 && M.z >= 1 && M.w === 0),
          E = a.uNeonA.value > 0,
          R = x || E || y,
          I = a.uLay0.value.x > 0.5 || a.uLay1.value.x > 0.5,
          L = (C) => C.K.w >= 1 && C.full.x >= 1,
          D = !R && (L(a.uFilm0.value) || L(a.uFilm1.value)),
          F = a.uFilm0.value,
          N = a.uFilm1.value,
          B = (C, G) => C.K.w >= 1 && C.F.z >= 1 && C.keep.z <= 0 && G.K.w <= 0,
          H = !R && a.uLay1.value.x < 0.5 && (B(F, N) || B(N, F));
        b = v
          ? R
            ? 4
            : H
              ? g && _
                ? 13
                : 14
              : _
                ? m
                  ? 7
                  : g
                    ? 8
                    : 9
                : 6
          : T
            ? D || H
              ? 5
              : R
                ? 4
                : 3
            : I
              ? R
                ? 4
                : 2
              : x
                ? 1
                : E
                  ? 10
                  : y
                    ? 15
                    : 0;
      } else b = v ? (!_ || g ? 2 : m ? 3 : 4) : T ? 1 : y ? 5 : 0;
      (this.post.material = this.pass(b)), this.renderer.setRenderTarget(n);
      let w = this.layers && FILM_SCISSOR_VARIANTS.includes(b) ? this.filmRects() : -1;
      if (w < 0) this.renderer.render(this.postScene, this.cam);
      else {
        let M = this.renderer.getScissorTest(),
          x = n ? n.width / this.W : 1;
        n ? (n.scissorTest = !0) : this.renderer.setScissorTest(!0);
        let E = (R, I) => {
          for (let L = 0; L < I; L++) {
            let D = R[L];
            n
              ? n.scissor.set(
                  Math.round(D.x * x),
                  Math.round((this.H - D.y - D.h) * x),
                  Math.round((D.x + D.w) * x) - Math.round(D.x * x),
                  Math.round((this.H - D.y) * x) - Math.round((this.H - D.y - D.h) * x),
                )
              : this.renderer.setScissor(D.x, this.H - D.y - D.h, D.w, D.h),
              this.renderer.setRenderTarget(n),
              this.renderer.render(this.postScene, this.cam);
          }
        };
        (this.post.material = this.pass(w)),
          E(this.rest, this.nRest),
          (this.post.material = this.pass(b)),
          E(this.rects, this.nRects),
          n
            ? ((n.scissorTest = !1), n.scissor.set(0, 0, n.width, n.height), this.renderer.setRenderTarget(n))
            : this.renderer.setScissorTest(M);
      }
      (o.y = c[0]),
        (l.y = c[1]),
        h &&
          ((a.tLay0.value = h.l0),
          (a.tLay1.value = h.l1),
          a.uSub0.value.fromArray(h.s0),
          a.uSub1.value.fromArray(h.s1));
    }
  };
