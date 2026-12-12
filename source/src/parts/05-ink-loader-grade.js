/**
 * PART 5. Part 5: the ink printer class (InkPrinter: walks DOM roots and prints text, boxes, borders and svg into a canvas for ink textures) with its helpers; then the loader ring band physics (LoaderBand, harmonics, ripples, press, gulps) and its constants and GLSL pieces; then the Grade post-process (bloom shaders, final grade shader with grain, vignette, theme/tongue wave wipes and veil, and the Grade class).
 */
var INK_REUSE_ON = !0;
function traceBowedRoundRect(i, e, t, n) {
  let r = (l) => n * Math.sin(Math.PI * Math.min(1, Math.max(0, (l - e.y) / e.h))),
    a = e.y + t,
    o = e.y + e.h - t;
  i.moveTo(e.x + t, e.y), i.lineTo(e.x + e.w - t, e.y), i.quadraticCurveTo(e.x + e.w, e.y, e.x + e.w + r(a), a);
  for (let l = 1; l <= 20; l++) {
    let c = a + ((o - a) * l) / 20;
    i.lineTo(e.x + e.w + r(c), c);
  }
  i.quadraticCurveTo(e.x + e.w, e.y + e.h, e.x + e.w - t, e.y + e.h),
    i.lineTo(e.x + t, e.y + e.h),
    i.quadraticCurveTo(e.x, e.y + e.h, e.x + r(o), o);
  for (let l = 19; l >= 0; l--) {
    let c = a + ((o - a) * l) / 20;
    i.lineTo(e.x + r(c), c);
  }
  i.quadraticCurveTo(e.x, e.y, e.x + t, e.y), i.closePath();
}
var TRANSPARENT_COLOR_RE = /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)|transparent/,
  round2 = (i) => Math.round(i * 100) / 100,
  EVERYWHERE_RECT = {
    x: -1e5,
    y: -1e5,
    w: 2e5,
    h: 2e5,
  },
  END_OP_KEY = JSON.stringify({
    k: "end",
  }),
  growRect = (i, e) => ({
    x: round2(i.x - e),
    y: round2(i.y - e),
    w: round2(i.w + 2 * e),
    h: round2(i.h + 2 * e),
  }),
  rectOfDomRect = (i) => ({
    x: round2(i.left),
    y: round2(i.top),
    w: round2(i.width),
    h: round2(i.height),
  }),
  applyTextTransform = (i, e) =>
    e === "uppercase"
      ? i.toUpperCase()
      : e === "lowercase"
        ? i.toLowerCase()
        : e === "capitalize"
          ? i.replace(/\b\w/g, (t) => t.toUpperCase())
          : i,
  textLookOf = (i) => ({
    font: `${i.fontStyle} ${i.fontWeight} ${i.fontSize} ${i.fontFamily}`,
    ls: i.letterSpacing === "normal" ? "0px" : i.letterSpacing,
    tt: i.textTransform,
    c: i.color,
  }),
  isSplitPiece = (i) => {
    let e = i.classList;
    return e.contains("ch") || e.contains("wd") || e.contains("ln");
  },
  NEON_RING_COLORS = ["#4dff9a", "#4dc6ff", "#8b5cff", "#ff4d9e", "#ffb84d", "#4dff9a"],
  QUIET_ATTR_RE = /^(inert|tabindex|role|title|aria-(?!pressed$|disabled$).*)$/,
  InkPrinter = class {
    constructor(e) {
      this.roots = e;
      this.canvas = document.createElement("canvas");
      this.range = document.createRange();
      this.metrics = new Map();
      this.spots = new WeakMap();
      this.last = "";
      this.stale = !0;
      this.lastKeys = [];
      this.lastAt = [];
      this.lastOps = [];
      this.clipOf = new WeakMap();
      this.renderer = null;
      this.sent = {
        full: 0,
        part: 0,
        px: 0,
      };
      this.scratch = document.createElement("canvas");
      this.ops = [];
      this.H = 1;
      this.dpr = 1;
      this.time = 0;
      this.clips = new Map();
      this.kept = new Map();
      this.dirty = new Set();
      this.reclipped = new Set();
      this.up = new Set();
      this.root = null;
      this.seen = null;
      this.moving = new Map();
      this.paths = new Map();
      this.dashes = new Map();
      this.budget = 1 / 0;
      this.neon = !0;
      this.due = [];
      this.reach = [[0, 0, 1e5, 1e5]];
      this.waits = new Set();
      this.standing = (e) => {
        let t = this.kept.get(e);
        return !!t && !t.live && !this.dirty.has(e) && !this.moving.get(e) && !this.reclipped.has(e);
      };
      this.turned = null;
      if (
        ((this.nests = e.filter((t) => e.some((n) => n !== t && n.contains(t)))),
        (this.nested = new Set(this.nests)),
        (this.outer = new Set(e.filter((t) => !this.nested.has(t)))),
        INK_REUSE_ON)
      ) {
        let t = () => this.kept.clear(),
          n = (this.seen = new MutationObserver((a) => {
            for (let o of a)
              (o.type !== "attributes" || !QUIET_ATTR_RE.test(o.attributeName ?? "")) && this.touched(o.target);
          }));
        for (let a of e) {
          n.observe(a, {
            subtree: !0,
            attributes: !0,
            childList: !0,
            characterData: !0,
          });
          let o = () => {
              this.moving.set(a, (this.moving.get(a) || 0) + 1), this.dirty.add(a);
            },
            l = () => {
              this.moving.set(a, Math.max(0, (this.moving.get(a) || 0) - 1)), this.dirty.add(a);
            };
          for (let c of ["transitionrun", "animationstart"]) a.addEventListener(c, o);
          for (let c of ["transitionend", "transitioncancel", "animationend", "animationcancel"])
            a.addEventListener(c, l);
        }
        n.observe(document.documentElement, {
          attributes: !0,
        }),
          n.observe(document.body, {
            attributes: !0,
          }),
          document.addEventListener("scroll", t, !0);
        let s = (a) => void (a.target instanceof Node && this.touched(a.target));
        for (let a of ["focusin", "focusout"]) document.addEventListener(a, s, !0);
        let r = (a) => void (a.target instanceof Node && this.touched(a.target));
        for (let a of ["pointerover", "pointerout"]) document.addEventListener(a, r, !0);
      }
      (this.ctx = this.canvas.getContext("2d")),
        (this.tex = new THREE.CanvasTexture(this.canvas)),
        (this.tex.minFilter = THREE.LinearFilter),
        (this.tex.magFilter = THREE.LinearFilter),
        (this.tex.generateMipmaps = !1),
        (this.tex.colorSpace = THREE.NoColorSpace),
        document.documentElement.classList.add("ink-gl");
    }
    refresh() {
      this.stale = !0;
    }
    draw(e, t) {
      this.paths.set(e, t), this.touched(e);
    }
    dash(e, t) {
      this.dashes.set(e, t), this.touched(e);
    }
    clipTo(e, t, n = 0, s = 0) {
      let r = this.clips.get(e),
        a = t
          ? {
              b: {
                x: round2(t.x),
                y: round2(t.y),
                w: round2(t.w),
                h: round2(t.h),
              },
              r: n,
              bow: round2(s),
            }
          : void 0;
      (r &&
        a &&
        r.r === a.r &&
        r.bow === a.bow &&
        r.b.x === a.b.x &&
        r.b.y === a.b.y &&
        r.b.w === a.b.w &&
        r.b.h === a.b.h) ||
        (!r && !a) ||
        (a ? this.clips.set(e, a) : this.clips.delete(e), this.reclipped.add(e));
    }
    touched(e) {
      for (let t of this.roots)
        e.contains(t)
          ? (this.dirty.add(t), e !== t && this.up.add(t))
          : t.contains(e) && !this.nests.some((n) => n !== t && t.contains(n) && n.contains(e)) && this.dirty.add(t);
    }
    alphaOf(e) {
      let t = 1;
      for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) {
        let s = getComputedStyle(n);
        if (s.display === "none" || s.visibility === "hidden" || s.clipPath !== "none") return 0;
        t *= this.own(n, s);
      }
      return t;
    }
    own(e, t) {
      return this.outer.has(e) ? 1 : parseFloat(t.opacity || "1");
    }
    resize(e, t, n) {
      (this.H = t), (this.dpr = n);
      let s = Math.round(e * n),
        r = Math.round(t * n);
      (s !== this.canvas.width || r !== this.canvas.height) &&
        ((this.canvas.width = s), (this.canvas.height = r), this.tex.dispose(), (this.due = [])),
        this.metrics.clear(),
        (this.stale = !0);
    }
    patches() {
      let e = [];
      for (let t of this.ops) {
        if (t.k === "end" || t.k === "clip" || t.k === "turn") continue;
        let n = t.at;
        if (!n) return [[0, 0, 1e5, 1e5]];
        e.push([n.x, n.y, n.x + n.w, n.y + n.h]);
      }
      return this.join(e);
    }
    extent() {
      let e = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
      for (let t of this.ops) {
        if (t.k === "end" || t.k === "clip" || t.k === "turn") continue;
        let n = t.at;
        if (!n) return [0, 0, 1e5, 1e5];
        e = [Math.min(e[0], n.x), Math.min(e[1], n.y), Math.max(e[2], n.x + n.w), Math.max(e[3], n.y + n.h)];
      }
      return e[0] === 1 / 0 ? [0, 0, 0, 0] : e;
    }
    sendable() {
      let e = this.renderer?.properties.get(this.tex);
      return !!e?.__webglTexture && e.__version === this.tex.version;
    }
    flush() {
      let e = this.budget;
      for (; this.due.length && e > 0; ) {
        let [t, n, s, r] = this.due[0],
          a = Math.max(1, Math.min(r, Math.floor(e / Math.max(s, 1))));
        if (!this.send([t, n, s, a])) {
          (this.due = []), (this.tex.needsUpdate = !0), this.sent.full++;
          return;
        }
        (e -= s * a), a >= r ? this.due.shift() : (this.due[0] = [t, n + a, s, r - a]);
      }
    }
    capture(e) {
      return (this.stale = !0), this.read(e), (this.due = []), this.region(this.extent());
    }
    update(e) {
      this.read(e), this.due.length && this.flush();
    }
    pump() {
      this.due.length && this.flush();
    }
    later(e) {
      this.waits.add(e);
    }
    quiet(e) {
      if (this.seen) for (let t of this.seen.takeRecords()) this.touched(t.target);
      return !this.stale && !this.due.length && !this.dirty.has(e) && !this.reclipped.has(e);
    }
    read(e) {
      if (((this.time = e), this.seen)) for (let u of this.seen.takeRecords()) this.touched(u.target);
      if (INK_REUSE_ON && !this.stale && this.roots.every(this.standing)) return;
      this.ops = [];
      let t = [],
        n = !1;
      for (let u of this.roots) {
        let f = INK_REUSE_ON && !this.stale ? this.kept.get(u) : void 0,
          d = !!f && !f.live && !this.dirty.has(u) && !this.moving.get(u);
        if (f && (this.waits.has(u) || (d && !this.reclipped.has(u)))) {
          for (let w = 0; w < f.ops.length; w++) this.ops.push(f.ops[w]), t.push(f.keys[w]);
          continue;
        }
        n = !0;
        let m = this.clips.get(u),
          g = this.ops.length;
        if (f && d) {
          let w = f.clipped ? f.ops.slice(1, -1) : f.ops,
            M = f.clipped ? f.keys.slice(1, -1) : f.keys;
          m &&
            this.ops.push(
              m.bow
                ? {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                    bow: m.bow,
                  }
                : {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                  },
            );
          for (let I of w) this.ops.push(I);
          m && this.close(g, u, !0);
          let x = this.ops.slice(g),
            E = x.length > w.length,
            R = E ? [JSON.stringify(x[0]), ...M, END_OP_KEY] : M;
          t.push(...R),
            this.kept.set(u, {
              ops: x,
              keys: R,
              live: !1,
              alpha: f.alpha,
              clipped: E,
            });
          continue;
        }
        (this.root = u),
          m &&
            this.ops.push(
              m.bow
                ? {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                    bow: m.bow,
                  }
                : {
                    k: "clip",
                    b: m.b,
                    r: m.r,
                  },
            );
        let p = this.nested.has(u),
          v = f && !this.up.has(u) && !this.roots.some((w) => w !== u && w.contains(u) && this.moving.get(w)),
          _ = p ? (v ? f.alpha : this.alphaOf(u)) : 1;
        _ >= 0.004 && this.walk(u, _);
        let T = this.ops.length - g - (m ? 1 : 0);
        m && this.close(g, u, !0);
        let y = this.ops.slice(g),
          b = y.map((w) => JSON.stringify(w));
        if ((t.push(...b), INK_REUSE_ON)) {
          let w = document.activeElement,
            M =
              w instanceof HTMLInputElement &&
              u.contains(w) &&
              !this.nests.some((x) => x !== u && u.contains(x) && x.contains(w));
          this.kept.set(u, {
            ops: y,
            keys: b,
            live: y.some((x) => x.k === "conic") || M,
            alpha: _,
            clipped: y.length > T,
          });
        }
      }
      (this.root = null), this.dirty.clear(), this.reclipped.clear(), this.up.clear();
      for (let u of this.waits) this.dirty.add(u);
      if ((this.waits.clear(), !n && !this.stale)) return;
      let s = t.join("|");
      if (s === this.last && !this.stale) return;
      let r = this.stale;
      (this.stale = !1), (this.last = s);
      let a = [];
      if (!r) {
        let u = new Map();
        for (let p of this.lastKeys) u.set(p, (u.get(p) || 0) + 1);
        let f = (p) => void (p && a.push([p.x, p.y, p.x + p.w, p.y + p.h])),
          d = new Map(),
          m = [new Map(), new Map()],
          g = (p, v) => {
            let _ = this.clipOf.get(p);
            if (!_) return !1;
            let T = m[_.root ? 1 : 0],
              y = T.get(_.el) ?? [void 0, void 0];
            return (y[v] = p), T.set(_.el, y), !0;
          };
        t.forEach((p, v) => {
          let _ = u.get(p) || 0,
            T = this.ops[v];
          _ > 0 ? u.set(p, _ - 1) : T.k !== "end" && !g(T, 1) && f(T.at ?? EVERYWHERE_RECT),
            d.set(p, (d.get(p) || 0) + 1);
        }),
          this.lastKeys.forEach((p, v) => {
            let _ = d.get(p) || 0;
            _ > 0
              ? d.set(p, _ - 1)
              : p !== END_OP_KEY && !g(this.lastOps[v], 0) && f(this.lastAt[v] ?? EVERYWHERE_RECT);
          });
        for (let p of m) for (let [v, _] of p.values()) for (let T of this.cut(v, _)) a.push(T);
      }
      if (((this.lastKeys = t), (this.lastAt = this.ops.map((u) => u.at)), (this.lastOps = this.ops), !r && !a.length))
        return;
      let o = r ? [] : this.join(a),
        l = o.map((u) => this.region(u)),
        c = l.reduce((u, f) => u + f[2] * f[3], 0),
        h = this.canvas.width * this.canvas.height;
      if (r || c > h * 0.45) {
        if ((this.paint(), this.budget < 1 / 0 && this.sendable())) {
          let u = this.patches();
          (this.due = this.join([...u, ...this.reach])
            .map((f) => this.region(f))
            .filter((f) => f[2] > 0 && f[3] > 0)),
            (this.reach = u);
        } else (this.due = []), (this.tex.needsUpdate = !0), this.sent.full++;
        return;
      }
      l.forEach((u, f) => this.paint(u, o[f])),
        this.budget < 1 / 0
          ? ((this.reach = this.join([...this.reach, ...this.patches()])),
            this.due.push(...l),
            this.due.reduce((u, f) => u + f[2] * f[3], 0) > h &&
              (this.due = [[0, 0, this.canvas.width, this.canvas.height]]))
          : l.every((u) => this.send(u)) || ((this.tex.needsUpdate = !0), this.sent.full++);
    }
    join(e) {
      let t = [],
        n = (a, o) => a[0] <= o[2] + 24 && o[0] <= a[2] + 24 && a[1] <= o[3] + 24 && o[1] <= a[3] + 24,
        s = (a, o) => [Math.min(a[0], o[0]), Math.min(a[1], o[1]), Math.max(a[2], o[2]), Math.max(a[3], o[3])],
        r = (a) => (a[2] - a[0]) * (a[3] - a[1]);
      for (let a of e) {
        let o = a;
        for (let l = t.length - 1; l >= 0; l--) n(t[l], o) && ((o = s(t[l], o)), t.splice(l, 1), (l = t.length));
        t.push(o);
      }
      for (; t.length > 6; ) {
        let a = [0, 1],
          o = 1 / 0;
        for (let l = 0; l < t.length; l++)
          for (let c = l + 1; c < t.length; c++) {
            let h = r(s(t[l], t[c])) - r(t[l]) - r(t[c]);
            h < o && ([o, a] = [h, [l, c]]);
          }
        (t[a[0]] = s(t[a[0]], t[a[1]])), t.splice(a[1], 1);
      }
      return t;
    }
    region(e) {
      let t = this.dpr,
        n = Math.max(0, Math.floor(e[0] * t) - 2),
        s = Math.max(0, Math.floor(e[1] * t) - 2),
        r = Math.min(this.canvas.width, Math.ceil(e[2] * t) + 2),
        a = Math.min(this.canvas.height, Math.ceil(e[3] * t) + 2);
      return [n, s, Math.max(0, r - n), Math.max(0, a - s)];
    }
    send([e, t, n, s]) {
      let r = this.renderer;
      if (!r || !this.sendable()) return !1;
      let a = r.properties.get(this.tex),
        o = this.canvas.height;
      if (n <= 0 || s <= 0) return !0;
      let l = this.scratch;
      (l.width !== n || l.height !== s) && ((l.width = n), (l.height = s));
      let c = l.getContext("2d");
      (c.globalCompositeOperation = "copy"), c.drawImage(this.canvas, e, t, n, s, 0, 0, n, s);
      let h = r.getContext();
      r.state.bindTexture(h.TEXTURE_2D, a.__webglTexture);
      let u = r.state;
      return (
        u.pixelStorei(h.UNPACK_FLIP_Y_WEBGL, this.tex.flipY),
        u.pixelStorei(h.UNPACK_PREMULTIPLY_ALPHA_WEBGL, this.tex.premultiplyAlpha),
        u.pixelStorei(h.UNPACK_ALIGNMENT, this.tex.unpackAlignment),
        u.pixelStorei(h.UNPACK_COLORSPACE_CONVERSION_WEBGL, h.NONE),
        h.texSubImage2D(h.TEXTURE_2D, 0, e, this.tex.flipY ? o - t - s : t, h.RGBA, h.UNSIGNED_BYTE, l),
        this.sent.part++,
        (this.sent.px += n * s),
        !0
      );
    }
    local(e) {
      let t = this.turned;
      if (!t) return e;
      let n = e.x + e.w / 2 - t.cx,
        s = e.y + e.h / 2 - t.cy,
        [r, a] = t.q > 0 ? [t.cx + s, t.cy - n] : [t.cx - s, t.cy + n];
      return {
        x: round2(r - e.h / 2),
        y: round2(a - e.w / 2),
        w: e.h,
        h: e.w,
      };
    }
    screen(e) {
      let t = this.turned;
      if (!t) return e;
      let n = e.x + e.w / 2 - t.cx,
        s = e.y + e.h / 2 - t.cy,
        [r, a] = t.q > 0 ? [t.cx - s, t.cy + n] : [t.cx + s, t.cy - n];
      return {
        x: round2(r - e.h / 2),
        y: round2(a - e.w / 2),
        w: e.h,
        h: e.w,
      };
    }
    walk(e, t, n = null, s = null) {
      if (e !== this.root && this.nested.has(e)) return;
      if (n && isSplitPiece(e)) {
        let y = t * parseFloat(e.style.opacity || "1");
        if (y < 0.004 || (!s && ((s = e.getBoundingClientRect()), s.bottom < -40 || s.top > this.H + 40))) return;
        let b = e.childNodes;
        for (let w = 0; w < b.length; w++) {
          let M = b[w];
          M.nodeType === Node.TEXT_NODE
            ? this.text(M, n, y, s)
            : M.nodeType === Node.ELEMENT_NODE && this.walk(M, y, n, s);
        }
        return;
      }
      let r = getComputedStyle(e);
      if (r.display === "none" || r.visibility === "hidden" || r.clipPath !== "none") return;
      let a = t * this.own(e, r);
      if (a < 0.004) return;
      let o = this.ops;
      if (e instanceof SVGSVGElement) return this.svg(e, r, a);
      let l = e,
        c = e.getBoundingClientRect(),
        h = rectOfDomRect(c),
        u = !this.turned && l.classList.contains("turned") ? (parseFloat(r.transform.split(",")[1]) < 0 ? -1 : 1) : 0;
      u &&
        ((this.turned = {
          cx: round2(h.x + h.w / 2),
          cy: round2(h.y + h.h / 2),
          q: u,
        }),
        o.push({
          k: "turn",
          ...this.turned,
          at: growRect(h, 4),
        }));
      let f = this.local(h),
        d = Math.min(parseFloat(r.borderTopLeftRadius) || 0, f.w / 2, f.h / 2),
        m = growRect(h, 2);
      if (l.classList.contains("nl-field")) {
        let y = parseFloat(r.getPropertyValue("--ring-glow")) || 1;
        this.neon &&
          o.push({
            k: "conic",
            b: f,
            angle: round2(((this.time % 5) / 5) * Math.PI * 2),
            head: round2(((this.time % 2.4) / 2.4) * Math.PI * 2),
            a: a,
            lw: parseFloat(r.paddingTop) || 1.5,
            glow: y,
            at: growRect(f, 20 * y),
          });
      } else
        TRANSPARENT_COLOR_RE.test(r.backgroundColor) ||
          o.push({
            k: "rect",
            b: f,
            r: d,
            c: r.backgroundColor,
            a: a,
            at: m,
          });
      let g = parseFloat(r.borderBottomWidth) || 0;
      g > 0 &&
        !TRANSPARENT_COLOR_RE.test(r.borderBottomColor) &&
        r.borderBottomStyle !== "none" &&
        ((parseFloat(r.borderTopWidth) || 0) > 0
          ? o.push({
              k: "stroke",
              b: f,
              r: d,
              c: r.borderBottomColor,
              a: a,
              lw: g,
              at: m,
            })
          : o.push({
              k: "line",
              b: {
                x: f.x,
                y: round2(f.y + f.h - g),
                w: f.w,
                h: g,
              },
              c: r.borderBottomColor,
              a: a,
              at: m,
            })),
        l instanceof HTMLInputElement && this.input(l, r, f, a),
        l.matches(":focus-visible") &&
          !(l instanceof HTMLInputElement) &&
          o.push({
            k: "stroke",
            b: {
              x: f.x - 4,
              y: f.y - 4,
              w: f.w + 8,
              h: f.h + 8,
            },
            r: d ? d + 4 : 0,
            c: r.color,
            a: a,
            lw: 1,
            at: growRect(h, 7),
          });
      let p = r.overflowX !== "visible" || r.overflowY !== "visible",
        v = o.length;
      p &&
        o.push({
          k: "clip",
          b: f,
          r: d,
        });
      let _ = null,
        T = e.childNodes;
      for (let y = 0; y < T.length; y++) {
        let b = T[y];
        b.nodeType === Node.TEXT_NODE
          ? this.text(b, _ ?? (_ = textLookOf(r)), a)
          : b.nodeType === Node.ELEMENT_NODE && this.walk(b, a, isSplitPiece(b) ? (_ ?? (_ = textLookOf(r))) : null);
      }
      p && this.close(v, e),
        u &&
          (o.push({
            k: "end",
          }),
          (this.turned = null));
    }
    close(e, t, n = !1) {
      let s = this.ops;
      if (s.length === e + 1) {
        s.pop();
        return;
      }
      let r = null,
        a = !1,
        o = [];
      for (let l = e + 1; l < s.length; l++) {
        let c = s[l];
        if (c.k === "end") continue;
        if (!c.at) {
          a = !0;
          break;
        }
        let h = c.at;
        c.k !== "clip" && o.push([h.x, h.y, h.x + h.w, h.y + h.h]),
          (r = r
            ? [Math.min(r[0], h.x), Math.min(r[1], h.y), Math.max(r[2], h.x + h.w), Math.max(r[3], h.y + h.h)]
            : [h.x, h.y, h.x + h.w, h.y + h.h]);
      }
      !a &&
        r &&
        ((s[e].at = {
          x: round2(r[0]),
          y: round2(r[1]),
          w: round2(r[2] - r[0]),
          h: round2(r[3] - r[1]),
        }),
        this.clipOf.set(s[e], {
          el: t,
          root: n,
          inner: o,
        })),
        s.push({
          k: "end",
        });
    }
    cut(e, t) {
      let n = (r, a) => {
          if (!a || a.k !== "clip") return 2;
          let { b: o, r: l } = a,
            c = a.bow ?? 0;
          if (r[2] <= o.x + Math.min(0, c) || r[0] >= o.x + o.w + Math.max(0, c) || r[3] <= o.y || r[1] >= o.y + o.h)
            return 0;
          let h = o.x + Math.max(0, c),
            u = o.x + o.w + Math.min(0, c),
            f = r[0] >= h + l && r[2] <= u - l && r[1] >= o.y && r[3] <= o.y + o.h,
            d = r[0] >= h && r[2] <= u && r[1] >= o.y + l && r[3] <= o.y + o.h - l;
          return f || d ? 2 : 1;
        },
        s = [];
      for (let r of [e, t]) {
        let a = r && this.clipOf.get(r);
        if (a)
          for (let o of a.inner) {
            let l = n(o, e);
            (l === 1 || l !== n(o, t)) && s.push(o);
          }
      }
      return s;
    }
    text(e, t, n, s = null) {
      if (!e.data.trim()) return;
      let { font: r, ls: a } = t,
        o = s ? s.left : 0,
        l = s ? s.top : 0;
      for (let c of this.wordsOf(e, s)) {
        if (c.w === 0 || c.y + l + c.h < -40 || c.y + l > this.H + 40) continue;
        let h = this.turned
            ? this.local({
                x: c.x + o,
                y: c.y + l,
                w: c.w,
                h: c.h,
              })
            : c,
          u = this.turned ? h.x : c.x + o,
          f = this.turned ? h.y : c.y + l,
          [d, m] = this.metric(r),
          g = h.h / (d + m),
          p = Math.abs(g - 1) > 0.02 && g < 1,
          v = f + h.h / 2 - (d + m) / 2 + d;
        if (p && g < 0.02) continue;
        let _ = growRect(
          this.screen({
            x: u,
            y: Math.min(f, v - d),
            w: h.w,
            h: Math.max(h.h, d + m),
          }),
          8,
        );
        this.ops.push({
          k: "text",
          s: applyTextTransform(c.s, t.tt),
          x: round2(u),
          y: round2(v),
          font: r,
          ls: a,
          c: t.c,
          a: n,
          align: "left",
          ...(p
            ? {
                sy: round2(g),
              }
            : {}),
          at: _,
        });
      }
    }
    wordsOf(e, t) {
      let n = t && this.spots.get(e);
      if (n && Math.abs(n.w - t.width) < 0.01 && Math.abs(n.h - t.height) < 0.01) return n.at;
      let s = t ? t.left : 0,
        r = t ? t.top : 0,
        a = [],
        o = /\S+/g,
        l;
      for (; (l = o.exec(e.data)); ) {
        this.range.setStart(e, l.index), this.range.setEnd(e, l.index + l[0].length);
        let c = this.range.getClientRects();
        c.length &&
          a.push({
            s: l[0],
            x: c[0].left - s,
            y: c[0].top - r,
            w: c[0].width,
            h: c[0].height,
          });
      }
      return (
        t &&
          this.spots.set(e, {
            w: t.width,
            h: t.height,
            at: a,
          }),
        a
      );
    }
    metric(e) {
      let t = this.metrics.get(e);
      if (!t) {
        this.ctx.font = e;
        let n = this.ctx.measureText("Hg");
        (t = [
          n.fontBoundingBoxAscent ?? n.actualBoundingBoxAscent,
          n.fontBoundingBoxDescent ?? n.actualBoundingBoxDescent,
        ]),
          this.metrics.set(e, t);
      }
      return t;
    }
    input(e, t, n, s) {
      let r = t.getPropertyValue("--print-size").trim(),
        a = `${t.fontStyle} ${t.fontWeight} ${r || t.fontSize} ${t.fontFamily}`,
        o = e.value || e.placeholder,
        l = e.value ? t.color : getComputedStyle(e, "::placeholder").color,
        c = n.y + n.h / 2,
        [h, u] = this.metric(a),
        f = round2(c + (h - u) / 2),
        d = growRect(n, 2),
        m = Math.max(parseFloat(t.paddingLeft) || 0, n.h * 0.45),
        g = {
          x: round2(n.x + m),
          y: n.y,
          w: round2(Math.max(0, n.w - 2 * m)),
          h: n.h,
        };
      (this.ctx.font = a), (this.ctx.letterSpacing = "0px");
      let p = this.ctx.measureText(o).width,
        v = document.activeElement === e,
        _ = p <= g.w,
        T = _ ? n.x + n.w / 2 - p / 2 : v ? g.x + g.w - p : g.x;
      if (
        (this.ops.push({
          k: "clip",
          b: _ ? n : g,
          r: _ ? Math.min(n.h / 2, parseFloat(t.borderTopLeftRadius) || 0) : 0,
          at: d,
        }),
        this.ops.push({
          k: "text",
          s: o,
          x: round2(T),
          y: f,
          font: a,
          ls: "0px",
          c: l,
          a: s,
          align: "left",
          at: d,
        }),
        v && Math.floor(this.time * 1.9) % 2 === 0)
      ) {
        let y = this.ctx.measureText(e.value.slice(0, e.selectionStart ?? e.value.length)).width,
          b = round2(e.value ? T + y : n.x + n.w / 2);
        this.ops.push({
          k: "line",
          b: {
            x: b,
            y: round2(c - h * 0.62),
            w: 1,
            h: round2(h * 1.1),
          },
          c: t.color,
          a: s,
          at: d,
        });
      }
      this.ops.push({
        k: "end",
      });
    }
    svg(e, t, n) {
      let s = rectOfDomRect(e.getBoundingClientRect()),
        r = this.local(s);
      if (e.classList.contains("sh-ring")) {
        let [c, h] = Array.from(e.querySelectorAll("circle")),
          u = (parseFloat(t.strokeWidth) || 2) * (r.w / 36),
          f = 15 * (r.w / 36),
          d = r.x + r.w / 2,
          m = r.y + r.h / 2,
          g = this.dashes.get(h) ?? (parseFloat(getComputedStyle(h).strokeDashoffset) || 0),
          p = -Math.PI / 2,
          v = growRect(
            {
              x: d - f,
              y: m - f,
              w: 2 * f,
              h: 2 * f,
            },
            u + 3,
          );
        this.ops.push({
          k: "arc",
          cx: d,
          cy: m,
          r: f,
          from: 0,
          to: Math.PI * 2,
          c: getComputedStyle(c).stroke,
          a: n,
          lw: u,
          at: v,
        });
        let _ = Math.max(0, Math.min(1, 1 - g / 100));
        _ > 0.001 &&
          this.ops.push({
            k: "arc",
            cx: d,
            cy: m,
            r: f,
            from: p,
            to: round2(p + _ * Math.PI * 2),
            c: getComputedStyle(h).stroke,
            a: n,
            lw: u,
            at: v,
          });
        return;
      }
      let a = e.viewBox.baseVal,
        o = Array.from(e.querySelectorAll("path"));
      if (!o.length || !a || !a.width) return;
      let l = getComputedStyle(o[0]);
      this.ops.push({
        k: "path",
        b: r,
        vb: [a.width, a.height],
        d: o.map((c) => this.paths.get(c) ?? (c.getAttribute("d") || "")),
        c: l.stroke,
        a: n,
        lw: parseFloat(l.strokeWidth) || 2,
        ...(l.fill !== "none"
          ? {
              f: l.fill,
            }
          : {}),
        at: growRect(s, 4 + (parseFloat(l.strokeWidth) || 2) * Math.max(r.w / a.width, r.h / a.height)),
      });
    }
    paint(e = null, t = null) {
      let n = this.ctx,
        s = this.dpr;
      n.setTransform(1, 0, 0, 1, 0, 0),
        e
          ? (n.save(), n.beginPath(), n.rect(e[0], e[1], e[2], e[3]), n.clip(), n.clearRect(e[0], e[1], e[2], e[3]))
          : n.clearRect(0, 0, this.canvas.width, this.canvas.height),
        n.setTransform(s, 0, 0, s, 0, 0),
        (n.textBaseline = "alphabetic");
      let r = (a) =>
        !!e &&
        !!t &&
        !!a.at &&
        (a.at.x > t[2] + 4 || a.at.y > t[3] + 4 || a.at.x + a.at.w < t[0] - 4 || a.at.y + a.at.h < t[1] - 4);
      for (let a of this.ops)
        if (!(a.k !== "clip" && a.k !== "turn" && a.k !== "end" && r(a)))
          switch (a.k) {
            case "clip":
              n.save(),
                n.beginPath(),
                a.bow ? traceBowedRoundRect(n, a.b, a.r, a.bow) : n.roundRect(a.b.x, a.b.y, a.b.w, a.b.h, a.r),
                n.clip();
              break;
            case "end":
              n.restore();
              break;
            case "turn":
              n.save(), n.translate(a.cx, a.cy), n.rotate((a.q * Math.PI) / 2), n.translate(-a.cx, -a.cy);
              break;
            case "rect":
              (n.globalAlpha = a.a),
                (n.fillStyle = a.c),
                n.beginPath(),
                n.roundRect(a.b.x, a.b.y, a.b.w, a.b.h, a.r),
                n.fill();
              break;
            case "stroke":
              (n.globalAlpha = a.a),
                (n.strokeStyle = a.c),
                (n.lineWidth = a.lw),
                n.beginPath(),
                n.roundRect(
                  a.b.x + a.lw / 2,
                  a.b.y + a.lw / 2,
                  a.b.w - a.lw,
                  a.b.h - a.lw,
                  Math.max(0, a.r - a.lw / 2),
                ),
                n.stroke();
              break;
            case "line":
              (n.globalAlpha = a.a), (n.fillStyle = a.c), n.fillRect(a.b.x, a.b.y, a.b.w, a.b.h);
              break;
            case "text":
              if (
                ((n.globalAlpha = a.a),
                (n.fillStyle = a.c),
                (n.font = a.font),
                (n.letterSpacing = a.ls),
                (n.textAlign = a.align),
                a.sy !== void 0)
              ) {
                let [o, l] = this.metric(a.font),
                  c = a.y - o + (o + l) / 2;
                n.save(), n.translate(0, c), n.scale(1, a.sy), n.fillText(a.s, a.x, a.y - c), n.restore();
              } else n.fillText(a.s, a.x, a.y);
              break;
            case "path": {
              n.save(),
                (n.globalAlpha = a.a),
                n.translate(a.b.x, a.b.y),
                n.scale(a.b.w / a.vb[0], a.b.h / a.vb[1]),
                (n.strokeStyle = a.c),
                (n.lineWidth = a.lw),
                (n.lineCap = "round"),
                (n.lineJoin = "round"),
                a.f && (n.fillStyle = a.f);
              for (let o of a.d) {
                let l = new Path2D(o);
                a.f && n.fill(l), n.stroke(l);
              }
              n.restore();
              break;
            }
            case "arc":
              (n.globalAlpha = a.a),
                (n.strokeStyle = a.c),
                (n.lineWidth = a.lw),
                n.beginPath(),
                n.arc(a.cx, a.cy, a.r, a.from, a.to),
                n.stroke();
              break;
            case "conic": {
              let o = a.b.x + a.b.w / 2,
                l = a.b.y + a.b.h / 2,
                c = n.createConicGradient(a.angle - Math.PI / 2, o, l);
              NEON_RING_COLORS.forEach((d, m) => c.addColorStop(m / (NEON_RING_COLORS.length - 1), d));
              let h = n.createConicGradient(a.head - Math.PI / 2, o, l);
              h.addColorStop(0, "rgba(77, 198, 255, 0)"),
                h.addColorStop(0.62, "rgba(77, 198, 255, 0)"),
                h.addColorStop(0.86, "rgba(77, 255, 154, 0.85)"),
                h.addColorStop(0.97, "rgba(255, 255, 255, 1)"),
                h.addColorStop(1, "rgba(255, 255, 255, 0)");
              let u = a.b.h,
                f = () => {
                  n.beginPath(),
                    n.roundRect(a.b.x + a.lw / 2, a.b.y + a.lw / 2, a.b.w - a.lw, u - a.lw, (u - a.lw) / 2);
                };
              (n.filter = `blur(${7 * a.glow}px)`),
                (n.lineWidth = a.lw * (1 + 3 * a.glow)),
                (n.globalAlpha = a.a * 0.55),
                (n.strokeStyle = c),
                f(),
                n.stroke(),
                (n.globalAlpha = a.a * 0.9),
                (n.strokeStyle = h),
                f(),
                n.stroke(),
                (n.filter = "none"),
                (n.lineWidth = a.lw),
                (n.globalAlpha = a.a),
                (n.strokeStyle = c),
                f(),
                n.stroke(),
                (n.lineWidth = a.lw * 1.6),
                (n.strokeStyle = h),
                f(),
                n.stroke();
              break;
            }
          }
      (n.globalAlpha = 1), e && n.restore();
    }
  };
var BAND_BURST_SECONDS = 0.45,
  VEIL_RIDE_SECONDS = 0.35,
  BAND_HARMONICS = 8,
  VEIL_RING_REST_RADIUS = 0.4,
  BAND_HEIGHT = 0.16,
  BAND_BLOW_GAIN = 0.6,
  DENT_FLOOR_DEPTH = 0.3,
  DENT_BROADEN = 1.5,
  glslFloat = (i) => i.toFixed(4),
  BAND_HEAD_SPEED = 1.5,
  BAND_HEAD_BURST_SPEED = 2.5,
  BAND_SPAN_BASE = 0.6,
  BAND_SPAN_PROGRESS = 0.4,
  BAND_HEAD_FORCE = 15,
  BAND_STIFFNESS_BASE = 6,
  BAND_STIFFNESS_GROWTH = 2.4,
  BAND_DAMPING = 2.2,
  GULP_STRENGTH = 7.5,
  GULP_WIDTH = 0.45,
  GULP_INTERVAL = [0.3, 0.8],
  GULP_SECONDS = 0.16,
  RIPPLE_COUNT = 4,
  RIPPLE_SHAPE = {
    C: 1,
    W: 0.24,
    LIFE: 0.9,
    AMP: 0.06,
  },
  PROGRESS_KICK = 18,
  PRESS_FORCE = 26,
  PRESS_WIDTH = 0.45,
  LINE_FOLLOW = 0.11,
  LINE_STIFFNESS = 40,
  LINE_DAMPING = 6,
  LINE_WOBBLE_AMP = 0.05,
  bandHarmonicGlsl = (i) =>
    `o += vec4(dot(uBH[${i}], en), ${i}.0 * (uBH[${i}].y * en.x - uBH[${i}].x * en.y), dot(uBL[${i}], en), ${i}.0 * (uBL[${i}].y * en.x - uBL[${i}].x * en.y));`,
  bandAtGlsl = `
uniform vec2 uBH[${BAND_HARMONICS + 1}];
uniform vec2 uBL[${BAND_HARMONICS + 1}];
vec4 bandAt(float a) {
  vec2 e1 = vec2(cos(a), sin(a));
  vec2 en = e1;
  vec4 o = vec4(0.0);
  ${Array.from(
    {
      length: BAND_HARMONICS,
    },
    (i, e) => bandHarmonicGlsl(e + 1),
  ).join(`
  en = vec2(en.x * e1.x - en.y * e1.y, en.x * e1.y + en.y * e1.x);
  `)}
  return o;
}
`,
  ripplesGlsl = `
uniform vec4 uImp[${RIPPLE_COUNT}];
vec3 ripples(vec2 p, float rad) {
  vec3 S = vec3(0.0);
  for (int i = 0; i < ${RIPPLE_COUNT}; i++) {
    vec4 I = uImp[i];
    float life = exp(-I.y / ${glslFloat(RIPPLE_SHAPE.LIFE)});
    if (life < 0.02) continue;
    vec2 o = vec2(cos(I.x), sin(I.x));
    vec2 dv = p - rad * o;
    float d = max(length(dv), 1e-3);
    vec2 n = dv / d;
    float f = max(dot(n, o), 0.0);
    float x = d - ${glslFloat(RIPPLE_SHAPE.C)} * I.y;
    float a = ${glslFloat(RIPPLE_SHAPE.AMP)} * I.z * life * exp(-x * x / ${glslFloat(RIPPLE_SHAPE.W * RIPPLE_SHAPE.W)});
    S += vec3(a * f * f, n * (a * f * f * -2.0 * x / ${glslFloat(RIPPLE_SHAPE.W * RIPPLE_SHAPE.W)}) + (o - n * f) * (a * 2.0 * f / d));
  }
  return S;
}
`,
  softReliefFinishGlsl = `
// (round 104, the owner's word: round 103's matte dyed paper not at all,
// round 102's much better; more expressive as soft relief is, neumorphism)
// (round 105, the owner's word: the colours do not sit right on it, too
// many or simply not it; plain soft relief, black on the dark page and
// light on the light one, no colours, as it was, but expressive) NO FILM
// ON IT ANY MORE: the sheet is the page's own colour, its relief alone
// drawn, as soft relief (neumorphism) draws a form pressed up out of its
// ground and into it, lit from the upper left: the slopes facing the light
// a soft light face (on the light page eased to nearly white; on the dark
// one a pale grey, as a raised form's lit side on black), those turned away
// a soft shade (deeper on both: the dark page's down to black), so each
// swell and each dent stands out clearly; matte: a faint soft sheen at the
// lit shoulders, no shine.
// (n: the sheet's normal; bg: the page; light: 1 the light page)
vec3 finish(vec3 bg, vec3 n, float light) {
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  float d = dot(n, L);
  // (the light from above as on the flat sheet: 1; its lit and its shaded
  // slopes, 0..1 each)
  float lit = (0.38 + 0.62 * max(d, 0.0)) / (0.38 + 0.62 * L.z);
  float lf = clamp((lit - 1.0) / 0.23, 0.0, 1.0);
  float sf = clamp((1.0 - lit) / 0.45, 0.0, 1.0);
  // (the sheen: soft, broad, where the slope turns to the light)
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float gl = max(pow(max(dot(n, H), 0.0), 8.0) - pow(H.z, 8.0), 0.0);
  if (light > 0.5) {
    // (paper: its light eased to nearly white, never burnt out; its shade a
    // soft grey as it falls, deepest in the steepest slopes)
    vec3 T = bg + (1.0 - bg) * 0.94 * (1.0 - exp(-3.0 * lf));
    T *= 1.0 - 0.56 * sf * (0.55 + 0.45 * sf);
    return T + gl * 0.02;
  }
  // (the dark sheet: its shade down to black; the slopes facing the light a
  // pale grey face, softly, the sheen on their shoulders)
  vec3 face = vec3(0.86, 0.87, 0.89);
  return bg * (1.0 - 0.92 * sf) + face * (0.34 * (1.0 - exp(-2.2 * lf)) + 0.07 * gl);
}
// (round 114, the owner's word: on the dark page the preloader's dents too
// deep and too sharp, no way over from them to the swells) THE PRELOADER'S
// SHEET'S FINISH (src/orb.ts, and its rim as the site opens, src/grade.ts):
// as the finish above, but on the dark page its shade no longer full at a
// slope barely turned away (a flat black there, its edge hard): eased in
// from the flat and on over the whole turn of the slope, never quite black,
// so a hollow reads as a soft slope down and up again into the swell beside
// it. (The language's waves keep the finish above.)
vec3 sheetFinish(vec3 bg, vec3 n, float light) {
  if (light > 0.5) return finish(bg, n, light);
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  float d = dot(n, L);
  float lit = (0.38 + 0.62 * max(d, 0.0)) / (0.38 + 0.62 * L.z);
  float lf = clamp((lit - 1.0) / 0.23, 0.0, 1.0);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float gl = max(pow(max(dot(n, H), 0.0), 8.0) - pow(H.z, 8.0), 0.0);
  float sd = smoothstep(0.0, 1.0, (L.z - d) / (L.z + 0.6));
  vec3 face = vec3(0.86, 0.87, 0.89);
  return bg * (1.0 - 0.65 * sd) + face * (0.34 * (1.0 - exp(-2.2 * lf)) + 0.07 * gl);
}
`;
function seededRandom(i) {
  let e = i >>> 0;
  return () => {
    e = (e + 1831565813) >>> 0;
    let t = e;
    return (
      (t = Math.imul(t ^ (t >>> 15), t | 1)),
      (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)),
      ((t ^ (t >>> 14)) >>> 0) / 4294967296
    );
  };
}
var LoaderBand = class {
  constructor(e = !1) {
    this.still = e;
    this.blown = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.line = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.blownV = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.lineV = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.force = new Float32Array(2 * (BAND_HARMONICS + 1));
    this.head = 0;
    this.t = 0;
    this.progress = 0;
    this.was = 0;
    this.out = -1;
    this.rand = seededRandom(9);
    this.gulp = 0.6;
    this.gulpA = 0;
    this.gulpS = 0;
    this.gulpLeft = 0;
    this.imp = new Float32Array(4 * RIPPLE_COUNT).fill(0).map((e, t) => (t % 4 === 1 ? 1e3 : 0));
    this.impAt = 0;
    this.pressA = 0;
    this.pressF = 0;
    e &&
      addBump(
        this.blown,
        this.head,
        this.span,
        BAND_HEAD_FORCE / (BAND_STIFFNESS_BASE + BAND_STIFFNESS_GROWTH * BAND_STIFFNESS_GROWTH),
      );
  }
  get quick() {
    return this.out >= 0 ? smooth(clamp01(this.out / BAND_BURST_SECONDS)) : 0;
  }
  get span() {
    return BAND_SPAN_BASE + BAND_SPAN_PROGRESS * this.progress;
  }
  burst() {
    this.out = 0;
  }
  touch(e, t) {
    t > 0.3 && this.pressF <= 0.3 && !this.still && this.pulse(e, -0.8 * t), (this.pressA = e), (this.pressF = t);
  }
  pulse(e, t) {
    let n = 4 * (this.impAt++ % RIPPLE_COUNT);
    (this.imp[n] = e), (this.imp[n + 1] = 0), (this.imp[n + 2] = t);
  }
  step(e) {
    if (this.still) return;
    let t = Math.min(e, 0.1);
    for (; t > 1e-6; ) {
      let n = Math.min(t, 0.008333333333333333);
      (t -= n), this.sub(n);
    }
  }
  sub(e) {
    (this.t += e), this.out >= 0 && (this.out += e);
    let t = this.quick;
    this.head += e * (BAND_HEAD_SPEED + 0.4 * Math.sin(this.t * 1.3) * (1 - t) + BAND_HEAD_BURST_SPEED * t);
    let n = this.blown,
      s = this.blownV,
      r = this.line,
      a = this.lineV,
      o = this.force;
    if (
      (o.fill(0),
      addBump(o, this.head, this.span, BAND_HEAD_FORCE),
      this.pressF > 0 && addBump(o, this.pressA, PRESS_WIDTH, -PRESS_FORCE * this.pressF),
      (this.gulp -= e),
      this.gulp <= 0 &&
        ((this.gulp = GULP_INTERVAL[0] + (GULP_INTERVAL[1] - GULP_INTERVAL[0]) * this.rand()),
        (this.gulpA = this.rand() * 2 * Math.PI),
        (this.gulpS = this.rand() < 0.6 ? 1 : -1),
        (this.gulpLeft = GULP_SECONDS),
        this.pulse(this.gulpA, this.gulpS)),
      this.gulpLeft > 0)
    ) {
      let h = Math.min(e, this.gulpLeft);
      this.gulpLeft -= h;
      let u = 1 - this.gulpLeft / GULP_SECONDS;
      addBump(
        o,
        this.gulpA,
        GULP_WIDTH,
        ((GULP_STRENGTH * this.gulpS) / GULP_SECONDS) * 2 * Math.sin(Math.PI * u) ** 2 * (h / e),
      );
    }
    for (let h = 1; h < 4 * RIPPLE_COUNT; h += 4) this.imp[h] += e;
    this.progress > this.was && addBump(s, this.head, this.span, PROGRESS_KICK * (this.progress - this.was)),
      (this.was = this.progress);
    let l = LINE_WOBBLE_AMP * Math.sin(0.9 * this.t),
      c = LINE_WOBBLE_AMP * Math.cos(0.9 * this.t);
    for (let h = 0; h <= BAND_HARMONICS; h++) {
      let u = BAND_STIFFNESS_BASE + (BAND_STIFFNESS_GROWTH * h) ** 2;
      for (let f = 2 * h; f < 2 * h + 2; f++) {
        if (((s[f] += (o[f] - u * n[f] - BAND_DAMPING * s[f]) * e), (n[f] += s[f] * e), h < 2)) continue;
        let d = LINE_FOLLOW * n[f] + (h === 3 ? (f & 1 ? c : l) : 0);
        (a[f] += (LINE_STIFFNESS * (d - r[f]) - LINE_DAMPING * a[f]) * e), (r[f] += a[f] * e);
      }
    }
  }
};
function addBump(i, e, t, n) {
  let s = (n * t) / Math.sqrt(Math.PI);
  for (let r = 1; r <= BAND_HARMONICS; r++) {
    let a = s * Math.exp(-(((r * t) / 2) ** 2));
    (i[2 * r] += a * Math.cos(r * e)), (i[2 * r + 1] += a * Math.sin(r * e));
  }
}
var fullscreenVert2 = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,
  brightPassFrag = `
uniform sampler2D tSrc;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  float soft = clamp(l - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  float w = max(soft, l - uThreshold) / max(l, 1e-4);
  gl_FragColor = vec4(c * w, 1.0);
}
`,
  bloomDownFrag = `
uniform sampler2D tSrc;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 o = uTexel * 0.5;
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += texture2D(tSrc, vUv + vec2(-o.x, -o.y)).rgb;
  c += texture2D(tSrc, vUv + vec2( o.x, -o.y)).rgb;
  c += texture2D(tSrc, vUv + vec2(-o.x,  o.y)).rgb;
  c += texture2D(tSrc, vUv + vec2( o.x,  o.y)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}
`,
  bloomUpFrag = `
uniform sampler2D tSrc;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 o = uTexel * 0.5;
  vec3 c = texture2D(tSrc, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(-o.x, o.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2(0.0, o.y * 2.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(o.x, o.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(o.x, -o.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(-o.x, -o.y)).rgb * 2.0;
  gl_FragColor = vec4(c / 12.0, 1.0);
}
`,
  gradeFinalFrag = `
uniform sampler2D tSrc;
uniform sampler2D tBloom;
uniform vec2  uRes;
uniform float uBloom;    // glow strength
uniform float uSplit;    // colour split at the corners (share of the frame)
uniform float uGrain;
uniform float uVignette;
uniform float uFrame;    // the grain's frame number
uniform sampler2D tOld;  // the theme switch: the page in the look it is leaving (drawn live)...
uniform float uWipe;     // ...giving way to the new one (0..1, 1 = gone)
uniform vec3  uWipeC;    // where it opens from (uv), and the aspect
uniform vec3  uWipeTo;   // the new look's paper (its light, or its shade, spills ahead of the edge)
uniform vec2  uWipeT;    // (round 70) its clock (s), and its own seed (a new shape each time)
uniform float uVeil;     // (round 85) 1: what gives way is the preloader, the flat page...
uniform vec3  uVeilBg;   // ...of this colour (the veil's own, as the page shows it)
uniform float uLip;      // (round 92) how far outside its edge its lip stands (a share of the height: the preloader's ring's radius)
uniform float uNeon;     // (round 109) in relief: the site's neon shimmering in it (1), or none (0)
// (round 109) THE TONGUE'S WAVE, built into a pass of its own for the one
// the site shows (src: Grade tongue), known as it compiles, so the theme's
// wave and the way in carry not a line of it, nor one wave another's:
// TONGUE_BAND, round 107's raised band of the page's own paper (uWipeTo);
// TONGUE_RELIEF, the theme's wave, its swell the page's own paper raised in
// soft relief; TONGUE_NEON, the theme's wave as glass, the site's neon going
// round its edge
#ifdef TONGUE_BAND
const float RIM = 1.0;
#else
const float RIM = 0.0;
#endif
#ifdef TONGUE_RELIEF
const float RELIEF = 1.0;
#else
const float RELIEF = 0.0;
#endif
// (round 110) what of the theme's own edge a tongue's wave keeps: its light
// and shade (LIT), its colours parting (FRINGE); and how soft its seam is
// (SOFT): the theme's and the neon's all of the first two, a hard seam
#if defined(TONGUE_BAND) || defined(TONGUE_RELIEF) || defined(TONGUE_EMBOSS) || defined(TONGUE_WATER)
const float LIT = 0.0;
#else
const float LIT = 1.0;
#endif
#if defined(TONGUE_BAND) || defined(TONGUE_RELIEF) || defined(TONGUE_EMBOSS)
const float FRINGE = 0.0;
#else
const float FRINGE = 1.0;
#endif
#if defined(TONGUE_RELIEF) || defined(TONGUE_EMBOSS) || defined(TONGUE_WATER)
const float SOFT = 1.0;
#else
const float SOFT = 0.0;
#endif
// (round 110) a dent rolled out, not a swell: the page bends through it the
// other way; and clear water, bending it half as far again
#ifdef TONGUE_DENT
const float BULGE = -1.0;
#else
const float BULGE = 1.0;
#endif
#ifdef TONGUE_WATER
const float WATER = 1.0;
#else
const float WATER = 0.0;
#endif
// (round 112, the owner's word: the language's waves liked, but not so
// sharp) the pressed words' wave calmer: its edge without its fine ripple,
// its lobes a little lower, the page bent through it less and over a wider
// swell, the words going over across a wider seam
#ifdef TONGUE_EMBOSS
const float CALM = 1.0;
#else
const float CALM = 0.0;
#endif
varying vec2 vUv;
// (round 95) the preloader's band, its swing (src/band.ts), going on; its
// sheet's finish
${bandAtGlsl}
${softReliefFinishGlsl}
// (round 70) the edge is never round, as the portal's horizon
// (src/portal.ts wob): lobes running round it at their own speeds, and
// finer ripples over them, so it opens out as a living blot, not a circle
// (round 109) the site's neon going round (the newsletter's ring's,
// src/press.ts conicAt): mint, sky, violet, pink, amber
vec3 neonRim(float t) {
  t = fract(t) * 5.0;
  vec3 c0 = vec3(0.302, 1.0, 0.604), c1 = vec3(0.302, 0.776, 1.0), c2 = vec3(0.545, 0.361, 1.0);
  vec3 c3 = vec3(1.0, 0.302, 0.62), c4 = vec3(1.0, 0.722, 0.302);
  if (t < 1.0) return mix(c0, c1, t);
  if (t < 2.0) return mix(c1, c2, t - 1.0);
  if (t < 3.0) return mix(c2, c3, t - 2.0);
  if (t < 4.0) return mix(c3, c4, t - 3.0);
  return mix(c4, c0, t - 4.0);
}
#ifdef TONGUE_EMBOSS
// (round 110) how high a word stands in the paper here: how far its ink is
// from it
float inkH(vec3 c) { return clamp(length(c - uWipeTo) * 1.6, 0.0, 1.0); }
float satOf(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }
#endif
float lobes(float a, float t) {
  return 0.42 * sin(3.0 * a + t * 1.3) + 0.3 * sin(5.0 * a - t * 1.7 + 1.0)
       + 0.18 * sin(2.0 * a + t * 0.9 + 2.0) + 0.1 * sin(7.0 * a + t * 2.3 + 4.0)
       + 0.07 * sin(11.0 * a - t * 3.1 + 0.5) + 0.05 * sin(17.0 * a + t * 3.7 + 2.5);
}

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}
// a soft filmic S-curve: a little more contrast in the middle, paper white
// stays white, light above white rolls off instead of clipping, the blacks
// are lifted a hair (soft, not crushed)
vec3 film(vec3 x) {
  x = max(x, 0.0);
  vec3 over = max(x - 1.0, 0.0);
  x = min(x, 1.0) + over / (1.0 + over * 4.0);
  vec3 s = clamp(x, 0.0, 1.0);
  vec3 y = mix(x, s * s * (3.0 - 2.0 * s), 0.16);
  return y * 0.992 + 0.008;
}
void main() {
  vec2 d = vUv - 0.5;
  float r2 = dot(d, d);
  // THE THEME SWITCH: the new page opens out of the switch in a circle,
  // the old one giving way at its edge (round 63: both drawn as they are
  // now, every frame: the old one stood still, src/main.ts). (Round 64) its
  // edge is a lens: a wave runs out with it, the page bending as it passes
  // through it; the edge itself parts the two looks with a hairline of
  // colour, as glass does, and the new look's paper spills on ahead of it
  // (light running out over the dark, shade over the light)
  vec2 uv = vUv;
  float x = 1.0;     // how far outside the edge (> 0: the old look)
  float live = 0.0;  // the switch under way (it thins out at its end)
  float swell = 0.0; // the wave's rise (0..1) and its slope, outwards
  float slope = 0.0;
  float veil = 0.0;  // (round 85) wholly the preloader's here, past the edge's light
  vec3 lip = vec3(0.0); // (round 91) the preloader's paper raised at the edge: its height, its slope
  float pit = 0.0;      // (round 93) the site in the sheet's shade, inside the opening's edge
  vec3 band = vec3(0.0); // (round 94) the preloader's band, the opening's rim: its height, its slope (as they are, uv)
  float rel = 0.0;      // (round 94) 1: the preloader's sheet in relief here (lit and shaded)
  vec2 rimN = vec2(0.0); // (round 107) the tongue's band: its slope (uv)...
  float rimA = 0.0;      // ...how much of it covers the page here (its crest)...
  float rimR = 0.0;      // ...and how much its relief is drawn (the sheet about it too)
  vec3 rimL = vec3(0.0, 0.0, 0.0); // (round 109) where across it (its half widths, + outside), round it (rad), how swollen
  float wA = 0.0;        // (round 109) where round the wave's edge (rad, turning with it)
  float wR = 0.0;        // (round 110) how far it has opened out
  vec2 relG = vec2(0.0);  // (round 109) the tongue's wave in relief: its slope (uv)...
  float relK = 0.0;       // ...how much of it is drawn here...
  float relX = 0.0;       // ...and where across it (its half widths, + outside)
#ifdef HAS_WIPE
  if (uWipe < 1.0) {
    vec2 w = (vUv - uWipeC.xy) * vec2(uWipeC.z, 1.0);
    float L = length(w);
    // (out to the farthest corner, and its spill past it, as it ends)
    float far = length(max(uWipeC.xy, 1.0 - uWipeC.xy) * vec2(uWipeC.z, 1.0));
    // (round 92: the way in sets out from a point again, the owner's word;
    // rounds 86 - 91 set it out from a small round, the preloader's)
    float R = uWipe * (far + 0.25);
    // (the lobes, a share of its size: they swell as it opens out, turn
    // as it grows, a swirl, and calm as it ends, so every corner is
    // reached; nearer the middle the edge is wound a little further round)
    float amp = 0.3 * smoothstep(0.0, 0.12, uWipe) * (1.0 - smoothstep(0.55, 0.95, uWipe)) * (1.0 - 0.6 * RIM) * (1.0 - 0.25 * CALM);
    // (round 86: the way in's edge lobed from the start)
    amp = max(amp, 0.06 * uVeil * (1.0 - smoothstep(0.55, 0.95, uWipe)));
    float a = atan(w.y, w.x) + uWipeT.y - 1.4 * uWipe + 0.35 * sin(L * 7.0 - uWipeT.x * 1.5);
    wA = a;
    wR = R;
    // (round 74) and a wave along it, slight: the edge ripples finely as it
    // runs (whole turns round, so it meets itself), and the page just
    // inside it rocks after it, a few low ripples dying away, as water
    // does behind a wave
    float rip = 0.011 * sin(19.0 * a - uWipeT.x * 4.2) + 0.006 * sin(31.0 * a + uWipeT.x * 5.7 + 1.7);
    // (round 87: the way in's edge all waves, broad ones running round it)
    rip = mix(rip, 0.032 * sin(7.0 * a - uWipeT.x * 3.2) + 0.02 * sin(12.0 * a + uWipeT.x * 4.4 + 1.0) + 0.01 * sin(19.0 * a - uWipeT.x * 5.1), uVeil);
    // (round 107: the tongue's band's edge left without its fine ripple:
    // under the band it read as sharp kinks)
    rip *= smoothstep(0.0, 0.1, uWipe) * (1.0 - 0.85 * RIM) * (1.0 - 0.8 * CALM);
    x = L - R * (1.0 + amp * lobes(a, uWipeT.x * 1.6 + uWipeT.y) + rip);
    live = (1.0 - smoothstep(0.85, 1.0, uWipe)) * smoothstep(0.0, 0.08, uWipe);
    float q = x / mix(0.075, 0.105, CALM);
    float wake = sin(min(x, 0.0) * 70.0 + uWipeT.x * 6.0) * exp(min(x, 0.0) / 0.06) * step(x, 0.0) * 0.0025;
    // (round 86) THE WAY IN, a wave to be seen: the page bent far harder as
    // the edge passes, and behind it the rings it leaves, dying away towards
    // the middle, as water's after a stone (the theme switch keeps its own,
    // slight). (Round 87: more of them, and further in: broad slow rings
    // and finer quick ones over them; waves only, nothing lit or shaded.)
    float k = (1.0 + 1.6 * uVeil - 0.3 * RIM + 0.5 * WATER) * (1.0 - 0.4 * CALM);
    float xi = min(x, 0.0);
    float rings = (sin(xi * 26.0 + uWipeT.x * 7.0) * exp(xi / 0.3) * 0.016 + sin(xi * 58.0 + uWipeT.x * 11.0) * exp(xi / 0.12) * 0.006) * step(x, 0.0);
    // (round 107: the tongue's wave leaves them too, lower)
    wake = mix(wake, rings * (1.0 - 0.45 * RIM), max(uVeil, RIM));
    // (round 75) the wave raised, convex: a swell running just inside the
    // edge, the page under it seen as through its rise (drawn out where it
    // swells, as a lens does), lit on its front, shaded behind
    // (round 76: read as a glow at the edge, not a wave: raised higher and
    // wider, the page under it drawn out twice as far as then; round 77:
    // wider still, and drawn out a third further again)
    float sw = (x + mix(0.035, 0.05, CALM)) / mix(0.1, 0.15, CALM);
    swell = exp(-sw * sw) * live;
    slope = -2.0 * sw * swell;
    uv -= w / max(L, 1e-4) / vec2(uWipeC.z, 1.0) * (q * exp(-q * q) * 0.03 * k + wake - BULGE * slope * 0.034 * k) * live;
    // (round 93: its edge cut clean, a few pixels, not a soft fade: the
    // sheet and the site no longer run into each other; round 94: cut at
    // the edge itself, the sheet's relief right up to it, no strip of
    // plain paper between)
    veil = uVeil * smoothstep(-0.002, 0.003, x);
    // (round 109, the owner's word: the tongue's wave the theme's own, only
    // neumorphic, one with the site, not a thing laid over it) THE THEME'S
    // WAVE IN RELIEF: the same living blot running out from the switch, the
    // page bending through it as through a lens; its swell is the page's
    // own paper pushed up from under it, lit and shaded as the preloader's
    // sheet is (src/band.ts finish), its lumps going round it (two sets
    // against each other, as the band's), drawn tight at first and growing
    // as it opens out
#ifdef TONGUE_RELIEF
    {
      vec2 rd = w / max(L, 1e-4);
      vec2 tg = vec2(-rd.y, rd.x);
      float ab = atan(w.y, w.x);
      float gr = smoothstep(0.0, 0.2, R);
      float a6 = 4.0 * ab + uWipeT.x * 1.7 + uWipeT.y;
      float a11 = 7.0 * ab - uWipeT.x * 2.4 + 1.3;
      float I = 0.8 + gr * (0.3 * sin(a6) + 0.15 * sin(a11));
      float dI = gr * (1.2 * cos(a6) + 1.05 * cos(a11));
      // (its half width; its crest a little inside the edge, where the
      // theme's swell is; its slope at most about I, 45 degrees at 1)
      float wr = 0.035 + 0.025 * smoothstep(0.0, 0.5, R);
      float sr = (x + 0.6 * wr) / wr;
      float e = exp(-sr * sr) / 0.858;
      relG = rd * (-2.0 * sr * e * I) + tg * (e * dI * wr / max(L, wr));
      relK = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      relX = sr;
    }
#endif
    // (round 107, the owner's word) THE TONGUE'S WAVE AS THE PRELOADER'S
    // BAND: the page changes its words under a raised band of its own paper
    // running out from the switch, convex, matte, lit and shaded as the
    // preloader's sheet is (src/band.ts finish), the seam between the words
    // as they were and as they are under its crest. Lumps go round it, two
    // sets against each other (the preloader's opening's, round 92), blowing
    // it up here and letting it down there, broadening it as they pass; it
    // is drawn in tight at first, a bump on the page, and grows as it opens
    // out; its outer slope is the longer, the page rising ahead of it; the
    // page inside rocks after it in low rings. (Round 106 ran the theme's
    // wave, the other look's paper spilt ahead of a lit edge.)
#ifdef TONGUE_BAND
    {
      vec2 rd = w / max(L, 1e-4);
      vec2 tg = vec2(-rd.y, rd.x);
      float ab = atan(w.y, w.x);
      float gr = smoothstep(0.0, 0.2, R);
      // (the owner's word, seen: convex, but sharp; the waves wider. Its
      // lumps broad, four and seven round it, and the band itself wider
      // and its slopes gentler)
      float a6 = 4.0 * ab + uWipeT.x * 1.7 + uWipeT.y;
      float a11 = 7.0 * ab - uWipeT.x * 2.4 + 1.3;
      float I = gr * (0.35 * sin(a6) + 0.18 * sin(a11));
      float dI = gr * (1.4 * cos(a6) + 1.26 * cos(a11));
      // (its half width; the sheet drawn up about it, a skirt three times
      // as wide outside it, as narrow inside)
      float bw0 = 0.018 + 0.02 * smoothstep(0.0, 0.5, R);
      float bw = bw0 * (1.0 + 0.35 * I);
      float bx = x / bw;
      float be = exp(-bx * bx);
      float sk = x > 0.0 ? 2.8 : 1.0;
      float bx2 = bx / sk;
      float be2 = 0.3 * exp(-bx2 * bx2);
      float H = 1.25 * bw0 * live;
      float h = 0.7 + I;
      rimN = rd * (H * h * (be * (-2.0 * bx) + be2 * (-2.0 * bx2 / sk)) / bw) + tg * (H * dI * (be + be2) / max(L, bw0));
      rimA = (1.0 - smoothstep(1.0, 1.5, abs(bx))) * live;
      rimR = (1.0 - smoothstep(2.0, 3.0, abs(bx2))) * live;
      rimL = vec3(bx, ab, I);
    }
#endif
    // (round 91) THE WAY IN'S EDGE A RAISED LIP of the preloader's sheet,
    // bulges along it going round: the sheet pushed up from under it as the
    // site opens out of it (lit and shaded below, as the cursor's dent is;
    // the site itself still waves alone). (Round 92: higher and wider, its
    // bulges bigger, two sets of them going round against each other, and a
    // low swell running out before it, the sheet rising ahead of the
    // opening.)
    if (uVeil > 0.5) {
      float env = (1.0 - smoothstep(0.6, 0.95, uWipe)) * smoothstep(0.0, 0.025, uWipe);
      float sx = (x - 3.0 * uLip) / (1.3 * uLip);
      float sw = 0.2 * exp(-sx * sx) * env;
      vec2 rd = w / max(L, 1e-4);
      vec2 tg = vec2(-rd.y, rd.x);
      lip = vec3(sw, rd * (-2.0 * sx / (1.3 * uLip)) * sw) * (0.055 / uLip);
      // (round 94) THE PRELOADER'S BAND THE OPENING'S RIM from the first:
      // drawn in tight as the site began to come in, it rides out on the
      // edge just outside its cut, blown up and let down as it was (round
      // 95: the same ring, src/band.ts, still swinging; this one comes in
      // as the preloader's gives way, so the two are one), the sheet drawn
      // up and down about it. As the opening grows the band grows with it,
      // higher and wider, and lumpier: round 92's bulges, two sets going
      // round against each other, come up in it (in round 93 they stood
      // apart, outside a plain rim)
      float ab = atan(w.y, w.x);
      vec4 B = bandAt(ab);
      vec2 I = B.xy;
      float gr = smoothstep(0.0, 3.0 * uLip, R);
      float a6 = 6.0 * ab + uWipeT.x * 2.0;
      float a11 = 11.0 * ab - uWipeT.x * 3.1 + 1.3;
      I += gr * vec2(0.35 * sin(a6) + 0.2 * sin(a11), 2.1 * cos(a6) + 2.2 * cos(a11));
      float sc = uLip * (1.0 + 2.5 * gr);
      float rs = min(R / uLip + ${glslFloat(VEIL_RING_REST_RADIUS)}, 1.0);
      // (round 114: its dents on the dark page as the preloader's, src/orb.ts,
      // eased and broadened)
      float bv = 0.4 + I.x;
      float bs = dot(uVeilBg, vec3(0.299, 0.587, 0.114)) < 0.5 ? min(bv, 0.0) : 0.0;
      float bea = 1.0 - bs / ${glslFloat(DENT_FLOOR_DEPTH)};
      float bA = ${glslFloat(BAND_HEIGHT * (1 + BAND_BLOW_GAIN))} * bv / bea * sc;
      float bdA = ${glslFloat(BAND_HEIGHT * (1 + BAND_BLOW_GAIN))} * I.y / (bea * bea) * sc;
      float bo = sc * rs * B.z;
      float dbo = sc * rs * B.w;
      float bw0 = ${glslFloat(0.19 * (0.6 + 0.4 * (1 + BAND_BLOW_GAIN)))} * (0.4 + 0.6 * rs) * sc;
      float bw = bw0 * (1.0 + 0.35 * I.x - ${glslFloat(DENT_BROADEN)} * bs);
      float dbw = bw0 * (0.35 - (bs < 0.0 ? ${glslFloat(DENT_BROADEN)} : 0.0)) * I.y;
      float bx = (x - ${glslFloat(VEIL_RING_REST_RADIUS)} * sc - bo) / bw;
      float be = exp(-bx * bx);
      float sk = bx > 0.0 ? 2.6 : 1.0;
      float bx2 = bx / sk;
      float be2 = 0.3 * exp(-bx2 * bx2);
      float bde = be * (-2.0 * bx) + be2 * (-2.0 * bx2 / sk);
      // (as the preloader's, none of it at the very middle)
      float rr = L / uLip;
      float cm = rr * rr / (rr * rr + 0.05);
      float dcm = 0.1 * rr / ((rr * rr + 0.05) * (rr * rr + 0.05)) / uLip;
      float benv = (1.0 - smoothstep(0.6, 0.95, uWipe)) * smoothstep(0.0, ${glslFloat(VEIL_RIDE_SECONDS)}, uWipeT.x);
      float hb = bA * (be + be2);
      band = vec3(cm * hb, rd * (cm * bA * bde / bw + dcm * hb) + tg * cm * (bdA * (be + be2) - bA * bde * (dbo + bx * dbw) / bw) / max(L, 1e-4)) * benv;
      rel = 1.0;
      // (the site under the sheet: in its shade just inside the cut, the
      // deeper where the rim stands against the light)
      // (round 96: its exponent kept at or below 0: outside the cut, far
      // out on a wide screen, it overflowed, and 0 x infinity left those
      // pixels black, half the page, as the site began to open)
      pit = env * step(x, 0.0) * exp(min(x, 0.0) / (0.008 * (1.0 + 0.9 * max(dot(rd, normalize(vec2(-0.45, 0.55))), 0.0))));
    }
  }
#endif
  // (no split at rest: one read, not three)
  vec3 c = texture2D(tSrc, uv).rgb;
  if (uSplit > 0.0) {
    vec2 k = d * r2 * uSplit;
    c.r = texture2D(tSrc, uv - k).r;
    c.b = texture2D(tSrc, uv + k).b;
  }
  if (uBloom > 0.0) c += texture2D(tBloom, uv).rgb * uBloom;
#ifdef HAS_WIPE
  if (uWipe < 1.0) {
    vec3 o = uVeil > 0.5 ? uVeilBg : texture2D(tOld, uv).rgb;
    o = mix(o, uWipeTo, exp(-max(x, 0.0) / 0.1) * 0.16 * live);
    // (each colour parts at a hair's different radius: a thin cool fringe,
    // the blue reaching out, the red holding back; round 87: not on the way
    // in, waves alone; round 107: nor under the tongue's band)
    float fr = 0.0035 * (1.0 - uVeil) * FRINGE;
    // (round 109: in relief the words as they were melt into the words as
    // they are across the swell's front, no seam cut through them)
    float sm = mix(0.006, 0.022, SOFT) + 0.014 * CALM;
    vec3 m = smoothstep(vec3(-sm), vec3(sm), vec3(x + fr, x, x - fr));
    m *= 1.0 - smoothstep(0.85, 1.0, uWipe);
#ifdef TONGUE_EMBOSS
    // (round 110, a tongue of my own: the owner asked for mine) THE WORDS
    // PRESSED: the site is paper the pointer presses; as the wave passes,
    // the words it leaves are pressed into the paper, going, and the words
    // it brings are pressed up out of it behind, coming, the one fading
    // into the other across it. Only what changes is pressed: the pictures,
    // the same in both tongues, lie as they are; the page bends through the
    // wave's swell as through the theme's, no colour, no light of its own.
    {
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      vec2 ex = vec2(1.5 / uRes.x, 0.0);
      vec2 ey = vec2(0.0, 1.5 / uRes.y);
      vec3 o1 = texture2D(tOld, uv + ex).rgb;
      vec3 o2 = texture2D(tOld, uv + ey).rgb;
      vec3 c1 = texture2D(tSrc, uv + ex).rgb;
      vec3 c2 = texture2D(tSrc, uv + ey).rgb;
      // (what changed, where both are colourless, as type is: a colour on a
      // picture is no word)
      float chg = smoothstep(0.03, 0.15, max(length(c - o), max(length(c1 - o1), length(c2 - o2)))) * live;
      chg *= (1.0 - smoothstep(0.08, 0.16, satOf(o))) * (1.0 - smoothstep(0.08, 0.16, satOf(c)));
      // (each word's height: how far from the paper its ink is; its slope,
      // a pixel and a half across)
      float h0 = inkH(o), h1 = inkH(c);
      vec2 g0 = vec2(inkH(o1) - h0, inkH(o2) - h0);
      vec2 g1 = vec2(inkH(c1) - h1, inkH(c2) - h1);
      float wb = (0.07 + 0.03 * smoothstep(0.0, 0.5, wR)) * (1.0 + 0.35 * CALM);
      // (the word going over across the wave: the one it leaves fading into
      // the one it brings, wherever it lies, on the paper or on a picture,
      // its print's shade too; pressed in ahead of the edge, deepest a
      // little ahead of it, and pressed up behind it, highest a little
      // behind, flat at the edge where the two meet)
      float t = smoothstep(wb, -1.5 * wb, x);
      float d0 = smoothstep(wb, 0.35 * wb, x) * smoothstep(0.0, 0.35 * wb, x);
      float d1 = smoothstep(0.0, 0.35 * wb, -x) * (1.0 - smoothstep(0.6 * wb, 1.5 * wb, -x));
      vec3 n = normalize(vec3(1.3 * (d0 * g0 - d1 * g1), 1.0));
      vec3 wd = mix(o, c, t) + finish(uWipeTo, n, pl) - uWipeTo;
      o = mix(o, wd, chg);
      c = mix(c, wd, chg);
    }
#endif
    c = mix(c, o, m);
    // (its front, facing the way it runs, catches the light; its back
    // falls a little into shade; a soft sheen along its crest)
    // (round 76: the back's shade deeper, seen on the light page; a bright
    // line where the front faces the light most, seen on the dark one)
    // (round 87: the theme switch's only: the way in is waves alone, no
    // light, no shade, no line of light at its edge)
    float plain = (1.0 - uVeil) * LIT;
    float lit = clamp(-slope, -1.0, 1.0) * plain;
    float front = max(lit, 0.0);
    c += (1.0 - c) * exp(-x * x / 0.00002) * 0.12 * live * plain;
    // (round 77: both a third stronger)
    c *= 1.0 + 0.16 * front - 0.28 * max(-lit, 0.0);
    c += (1.0 - c) * (front * 0.16 + pow(front * 1.16, 6.0) * 0.3 + swell * 0.06 * plain);
    // (round 109, the owner's word: the tongue's wave as the theme's, at
    // home on the page's own paper; a variant, src/main.ts TONGUE) ITS NEON:
    // the site's (as the band's, below), going round the theme's wave and on
    // in time: a cool thread hugging its edge, a softer light running out
    // ahead of it over the words it leaves, a warm one on the back of its
    // swell. On the dark page it glows; the light page's paper takes its
    // colour, as white paper takes a coloured light.
    // (round 109) the theme's wave in relief: the page itself drawn up into
    // the swell's light and shade, words and pictures and all, as the
    // preloader's sheet is; and, ITS SHIMMER, the site's neon in its light:
    // its slopes facing the light take a cool colour, those turned away a
    // warm one, the colours going round it and on in time and changing
    // across it, as light does in a thin film; nothing of it on the flat
#ifdef TONGUE_RELIEF
    if (relK > 0.0) {
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      // (round 110, a tongue of my own: the pointer's dent, src/press.ts,
      // rolled out over the page as the theme's wave: the paper pressed in
      // along it, the words changing at its foot; no colours)
      vec3 n = normalize(vec3(-BULGE * relG, 1.0));
      vec3 f = finish(c, n, pl);
#ifndef TONGUE_DENT
      if (uNeon > 0.0) {
        vec3 Ls = normalize(vec3(-0.45, 0.55, 0.7));
        float lt = (0.38 + 0.62 * max(dot(n, Ls), 0.0)) / (0.38 + 0.62 * Ls.z);
        float lf = clamp((lt - 1.0) / 0.23, 0.0, 1.0);
        float sf = clamp((1.0 - lt) / 0.45, 0.0, 1.0);
        float hue = wA / 6.28318 + uWipeT.x * 0.11 + relX * 0.09;
        vec3 cool = neonRim(hue);
        vec3 warm = neonRim(hue + 0.42);
        if (pl < 0.5) f += (cool * lf * 0.34 + warm * sf * 0.05) * uNeon;
        else f *= mix(vec3(1.0), cool, lf * 0.34 * uNeon) * mix(vec3(1.0), warm, sf * 0.28 * uNeon);
      }
#endif
      // (the page's bare paper takes the relief whole; its words and
      // pictures bend through it and take its light and shade softly, not
      // washed out under its lit slope; round 110: the dent's, more softly)
      float bare = 1.0 - smoothstep(0.03, 0.18, length(c - uWipeTo));
      c = mix(c, f, relK * mix(mix(0.5, 0.3, step(BULGE, 0.0)), 0.95, bare));
    }
#endif
#ifdef TONGUE_WATER
    // (round 110, a tongue of my own) THE THEME'S WAVE AS CLEAR WATER: no
    // colour runs out with it, the page is the same paper; it only bends the
    // page through its swell and the rings it leaves, half as far again as the
    // theme's, its colours parting at the edge as glass parts them; under
    // its crest the light it gathers (a bright line on the dark page), on
    // its flanks the light it spreads (a soft shade on the light one)
    {
      float k = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      float s2 = slope * slope / (4.0 * max(swell * swell, 1e-6));
      float gather = exp(-10.0 * s2) * swell;
      float spread = min(max(2.0 * s2 - 1.0, 0.0), 1.0) * swell;
      if (pl < 0.5) c = (c + (1.0 - c) * gather * 0.16 * k) * (1.0 - spread * 0.06 * k);
      else c *= 1.0 - spread * 0.09 * k;
    }
#endif
#ifdef TONGUE_NEON
    {
      float hue = wA / 6.28318 + uWipeT.x * 0.11;
      vec3 cool = neonRim(hue);
      vec3 warm = neonRim(hue + 0.42);
      float xo = max(x, 0.0);
      float thread = exp(-(x - 0.004) * (x - 0.004) / 0.00007);
      float ahead = exp(-xo / 0.045) * step(0.0, x) * 0.3;
      float back = exp(-(x + 0.07) * (x + 0.07) / 0.0016);
      float k = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      if (pl < 0.5) c += (cool * (thread * 0.6 + ahead * 0.35) + warm * back * 0.3) * k;
      else c = mix(c, c * mix(vec3(1.0), cool, 0.9), min(thread * 0.6 + ahead * 0.3, 1.0) * k) + (c * warm - c) * min(back * 0.25, 1.0) * k;
    }
#endif
    // (round 107) the tongue's band over it, its relief in its own light:
    // its crest the page's paper, hiding the seam; the sheet about it the
    // page itself, words and all, drawn up into its light and its shade
    // (on white paper its light cannot show, only its shade: softer there,
    // or the band reads as a grey smudge)
#ifdef TONGUE_BAND
    if (rimR > 0.0) {
      float pl = step(0.5, dot(uWipeTo, vec3(0.299, 0.587, 0.114)));
      vec3 f = finish(uWipeTo, normalize(vec3(-rimN * (1.0 - 0.45 * pl), 1.0)), pl);
      c = mix(c, uWipeTo, rimA) + (f - uWipeTo) * rimR;
      // (round 109, the owner's word: colours in it, as the theme's wave
      // has its own at its edge, only neon, so the two read as one family)
      // ITS NEON: the site's own (the newsletter's ring, src/press.ts
      // conicAt), a cool light running out ahead of the band and a warm one
      // behind it, as the theme's wave parts its colours, each going round
      // it and on in time; brightest where the band swells, a thread of it
      // along its crest. On the dark page it glows; on the light one the
      // paper takes its colour, as white paper takes a coloured light.
      float hue = rimL.y / 6.28318 + uWipeT.x * 0.11 + uWipeT.y * 0.16;
      vec3 cool = neonRim(hue);
      vec3 warm = neonRim(hue + 0.42);
      float sw = 0.75 + 0.6 * max(rimL.z, 0.0);
      float ahead = exp(-(rimL.x - 1.7) * (rimL.x - 1.7) / 0.7) * sw;
      float behind = exp(-(rimL.x + 1.45) * (rimL.x + 1.45) / 0.45) * sw;
      float crest = exp(-(rimL.x - 0.35) * (rimL.x - 0.35) * 3.0) * 0.35;
      float k = live * (1.0 - smoothstep(0.75, 0.97, uWipe));
      if (pl < 0.5) c += (cool * (ahead * 0.62 + crest) + warm * behind * 0.48) * k;
      else c = mix(c, c * mix(vec3(1.0), cool * 1.08, 0.85), min(ahead * 0.62 + crest, 1.0) * k) + (mix(c, c * warm, 0.8) - c) * min(behind * 0.5, 1.0) * k;
    }
#endif
  }
#endif
  c = film(c);
  // the vignette falls on the dark; paper stays clean white to its corners
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c *= 1.0 - uVignette * smoothstep(0.18, 0.62, r2 * 2.0) * mix(1.0, 0.15, smoothstep(0.35, 0.9, l));
  // grain: stronger in the mid-tones, almost none on paper white or black
  float g = hash(vUv * uRes + uFrame * 13.17) - 0.5;
  c += g * uGrain * (0.35 + 0.65 * (1.0 - abs(l * 2.0 - 1.0)));
  // (the preloader's page past the edge, its own colour exactly: no film,
  // no vignette, no grain on it, as the veil itself had none; round 91: its
  // lip at the edge lit from the upper left, as the preloader's sheet is
  // (src/orb.ts): round 92, a broad satin sheen on it, more matte than
  // gloss)
#ifdef HAS_WIPE
  vec3 vp = uVeilBg;
  // (round 93) matte as the preloader's sheet is, its light eased towards
  // white and its shade a grey, neither burnt out nor black; the site in
  // its shade inside the cut
  c *= 1.0 - 0.24 * pit;
  if (rel > 0.5) {
    vec3 n = normalize(vec3(-lip.yz * 0.04 - band.yz, 1.0));
    // (round 102: its finish as the preloader's, src/band.ts; round 114:
    // the preloader's own, its shade on the dark page eased)
    vp = sheetFinish(vp, n, step(0.5, dot(uVeilBg, vec3(0.299, 0.587, 0.114))));
  }
  c = mix(c, vp, veil);
#endif
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`,
  copyFrag = `
uniform sampler2D tSrc;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(tSrc, vUv); }
`,
  BLOOM_LEVELS = 4,
  GRADE_TARGET_OPTIONS = {
    type: COARSE ? THREE.UnsignedByteType : THREE.HalfFloatType,
    depthBuffer: !1,
  },
  TONGUE_DEFINES = {
    emboss: {
      HAS_WIPE: "",
      TONGUE_EMBOSS: "",
    },
    water: {
      HAS_WIPE: "",
      TONGUE_WATER: "",
    },
    dent: {
      HAS_WIPE: "",
      TONGUE_RELIEF: "",
      TONGUE_DENT: "",
    },
    relief: {
      HAS_WIPE: "",
      TONGUE_RELIEF: "",
    },
    matte: {
      HAS_WIPE: "",
      TONGUE_RELIEF: "",
    },
    neon: {
      HAS_WIPE: "",
      TONGUE_NEON: "",
    },
    band: {
      HAS_WIPE: "",
      TONGUE_BAND: "",
    },
  },
  Grade = class {
    constructor(e) {
      this.renderer = e;
      this.target = new THREE.WebGLRenderTarget(4, 4, GRADE_TARGET_OPTIONS);
      this.energy = 0;
      this.glow = 1;
      this.unseen = !1;
      this.chain = [];
      this.scene = new THREE.Scene();
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.mats = {};
      this.frame = 0;
      this.clock = 0;
      this.tongueKind = "emboss";
      this.tongueOn = !1;
      this.old = new THREE.WebGLRenderTarget(4, 4, GRADE_TARGET_OPTIONS);
      this.wipe = 1;
      this.glowOff = !1;
      this.lensOff = !1;
      this.lite = !1;
      let t = (n, s, r = {}) =>
        new THREE.ShaderMaterial({
          vertexShader: fullscreenVert2,
          fragmentShader: n,
          uniforms: s,
          defines: r,
          depthTest: !1,
          depthWrite: !1,
        });
      (this.mats.bright = t(brightPassFrag, {
        tSrc: {
          value: null,
        },
        uThreshold: {
          value: 0.97,
        },
        uKnee: {
          value: 0.08,
        },
      })),
        (this.mats.down = t(bloomDownFrag, {
          tSrc: {
            value: null,
          },
          uTexel: {
            value: new THREE.Vector2(),
          },
        })),
        (this.mats.up = t(bloomUpFrag, {
          tSrc: {
            value: null,
          },
          uTexel: {
            value: new THREE.Vector2(),
          },
        })),
        (this.mats.final = t(gradeFinalFrag, {
          tSrc: {
            value: null,
          },
          tBloom: {
            value: null,
          },
          uRes: {
            value: new THREE.Vector2(1, 1),
          },
          uBloom: {
            value: 0.5,
          },
          uSplit: {
            value: 0.006,
          },
          uGrain: {
            value: 0.022,
          },
          uVignette: {
            value: 0.22,
          },
          uFrame: {
            value: 0,
          },
          tOld: {
            value: null,
          },
          uWipe: {
            value: 1,
          },
          uWipeC: {
            value: new THREE.Vector3(0.5, 0, 1),
          },
          uWipeTo: {
            value: new THREE.Vector3(1, 1, 1),
          },
          uWipeT: {
            value: new THREE.Vector2(),
          },
          uVeil: {
            value: 0,
          },
          uVeilBg: {
            value: new THREE.Vector3(),
          },
          uLip: {
            value: 0.055,
          },
          uNeon: {
            value: 1,
          },
          uBH: {
            value: new Float32Array(2 * (BAND_HARMONICS + 1)),
          },
          uBL: {
            value: new Float32Array(2 * (BAND_HARMONICS + 1)),
          },
        })),
        (this.mats.wiping = t(gradeFinalFrag, this.mats.final.uniforms, {
          HAS_WIPE: "",
        })),
        (this.mk = t),
        (this.mats.tongue = t(gradeFinalFrag, this.mats.final.uniforms, TONGUE_DEFINES[this.tongueKind])),
        (this.mats.copy = t(copyFrag, {
          tSrc: {
            value: null,
          },
        })),
        (this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mats.final)),
        (this.quad.frustumCulled = !1),
        this.scene.add(this.quad);
      for (let n = 0; n <= BLOOM_LEVELS; n++) this.chain.push(new THREE.WebGLRenderTarget(4, 4, GRADE_TARGET_OPTIONS));
    }
    setLight(e) {
      this.glow = 1 + (0.18 - 1) * e;
      let t = 0.97 + (1.02 - 0.97) * e;
      this.mats.bright.uniforms.uThreshold.value = t;
      let n = this.mats.bright.uniforms.uKnee.value,
        s = Math.min(Math.max(1 - t + n, 0), 2 * n);
      (this.unseen = COARSE && Math.max((s * s) / (4 * n + 1e-4), 1 - t) * (0.38 + 0.3) * this.glow < 0.5 / 255),
        (this.mats.final.uniforms.uVignette.value = 0.22 + (0.1 - 0.22) * e);
    }
    get materials() {
      let { final: e, wiping: t, tongue: n, ...s } = this.mats;
      return {
        toTarget: Object.values(s),
        toScreen: [e, t, n],
      };
    }
    get tongueNow() {
      return this.tongueKind;
    }
    tongue(e) {
      this.mats.final.uniforms.uNeon.value = e === "matte" ? 0 : 1;
      let t = this.mats.tongue,
        n = JSON.stringify(TONGUE_DEFINES[e]) === JSON.stringify(TONGUE_DEFINES[this.tongueKind]);
      return (
        (this.tongueKind = e),
        n
          ? null
          : ((this.mats.tongue = this.mk(gradeFinalFrag, this.mats.final.uniforms, TONGUE_DEFINES[e])),
            this.quad.material !== t ? t.dispose() : (this.quad.material = this.mats.tongue),
            this.mats.tongue)
      );
    }
    resize(e, t, n) {
      this.target.setSize(Math.round(e * n), Math.round(t * n));
      let s = Math.max(1, Math.round(e / 2)),
        r = Math.max(1, Math.round(t / 2));
      for (let a of this.chain) a.setSize(s, r), (s = Math.max(1, s >> 1)), (r = Math.max(1, r >> 1));
      this.mats.final.uniforms.uRes.value.set(e * n, t * n);
    }
    pass(e, t, n, s) {
      (e.uniforms.tSrc.value = t),
        s && e.uniforms.uTexel.value.set(1 / s.width, 1 / s.height),
        (this.quad.material = e),
        this.renderer.setRenderTarget(n),
        this.renderer.render(this.scene, this.cam);
    }
    readyOld() {
      let e = this.target;
      if (this.old.width === e.width && this.old.height === e.height) return !1;
      let t = this.renderer.getRenderTarget();
      return (
        this.old.setSize(e.width, e.height),
        this.renderer.setRenderTarget(this.old),
        this.renderer.clear(),
        this.renderer.setRenderTarget(t),
        !0
      );
    }
    startWipe(e, t, n, s, r = !1) {
      let a = this.target;
      (this.old.width !== a.width || this.old.height !== a.height) && this.old.setSize(a.width, a.height);
      let o = this.mats.final.uniforms;
      (o.tOld.value = this.old.texture),
        o.uWipeC.value.set(e, t, n),
        o.uWipeTo.value.fromArray(s),
        o.uWipeT.value.set(0, Math.random() * 6.2832),
        (o.uVeil.value = 0),
        (this.tongueOn = r),
        (this.wipe = 0);
    }
    openVeil(e, t, n, s) {
      let r = this.mats.final.uniforms;
      (r.uLip.value = n),
        (r.uBH.value = s.blown),
        (r.uBL.value = s.line),
        (r.tOld.value = this.old.texture),
        r.uWipeC.value.set(0.5, 0.5, e),
        r.uWipeTo.value.fromArray(t),
        r.uWipeT.value.set(0, Math.random() * 6.2832),
        (r.uVeil.value = 1),
        (this.tongueOn = !1),
        r.uVeilBg.value.fromArray(t),
        (this.wipe = 0);
    }
    veilOpened() {
      this.mats.final.uniforms.uVeil.value = 0;
    }
    copy(e, t) {
      this.pass(this.mats.copy, e, t);
    }
    step(e) {
      this.wipe < 1 && (this.mats.final.uniforms.uWipeT.value.x += e);
    }
    render(e) {
      let t = this.chain,
        n = !this.glowOff && !this.lite && !this.unseen;
      if (n) {
        this.pass(this.mats.bright, this.target.texture, t[0]);
        for (let l = 1; l <= BLOOM_LEVELS; l++) this.pass(this.mats.down, t[l - 1].texture, t[l], t[l - 1]);
        for (let l = BLOOM_LEVELS - 1; l >= 0; l--) this.pass(this.mats.up, t[l + 1].texture, t[l], t[l + 1]);
      }
      let s = REDUCED ? 0 : this.energy,
        r = this.mats.final.uniforms;
      (r.tSrc.value = this.target.texture),
        (r.tBloom.value = t[0].texture),
        (r.uBloom.value = n ? (0.38 + 0.3 * s) * this.glow : 0);
      let a = 0.0085 * s * s,
        o = r.uRes.value;
      (r.uSplit.value = this.lensOff || this.lite || 0.25 * a * Math.max(o.x, o.y) < 1 / 512 ? 0 : a),
        (this.clock += e),
        this.clock > 1 / 24 && ((this.clock = 0), (this.frame = (this.frame + 1) % 997)),
        (r.uFrame.value = this.frame),
        (r.uWipe.value = REDUCED ? 1 : this.wipe),
        (this.quad.material =
          r.uWipe.value < 1 ? (this.tongueOn ? this.mats.tongue : this.mats.wiping) : this.mats.final),
        this.renderer.setRenderTarget(null),
        this.renderer.render(this.scene, this.cam);
    }
  };
