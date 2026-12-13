// A/B harness: one visit of one page on one device, in real or frozen time (written by the third reviewer, stage 6).
// usage: node ab.cjs <side live|test> <dev desk|android|iphone> <mode real|frozen> <tag>
//          [reduced] [flow=main|core|film|lose|none] [seed=returning] [scheme=dark|light] [hash=slug] [path=beta/] [dsf=2] [novideo] [unilog]
// The page is served by server.cjs (live on port 8731, test on 8732) under the name cgvlady.github.io, so the
// GitHub-only branches run. Results go to $OUT (default ./out): <tag>.json and one screenshot per step.
// Frozen time: performance.now, Date, timers and requestAnimationFrame run on a virtual clock and Math.random is
// seeded, so two visits take the same steps at the same virtual moments and can be compared pixel for pixel.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [side, dev, mode, tag, ...rest] = process.argv.slice(2);
const reduced = rest.includes('reduced');
const flowName = (rest.find((x) => x.startsWith('flow=')) || 'flow=main').slice(5);
const local = rest.includes('host=local');
const seedArg = (rest.find((x) => x.startsWith('seed=')) || 'seed=').slice(5); // returning visitor: light theme kept, Russian, music off
const schemeArg = (rest.find((x) => x.startsWith('scheme=')) || 'scheme=dark').slice(7);
const hashArg = (rest.find((x) => x.startsWith('hash=')) || 'hash=').slice(5);
const PORT = { live: 8731, test: 8732, ref: 8731, new: 8732 }[side];
if (!PORT) throw new Error('side must be live or test');
const pathArg = (rest.find((x) => x.startsWith('path=')) || 'path=').slice(5);
const ORIGIN = local ? `http://127.0.0.1:${PORT}` : `http://cgvlady.github.io:${PORT}`;
const URL0 = `${ORIGIN}/Avi/${pathArg}` + (hashArg ? '#' + hashArg : '');
const OUT = process.env.OUT || path.join(process.cwd(), 'out'); fs.mkdirSync(OUT, { recursive: true });
const frozen = mode === 'frozen';
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);

// ---------- runs in the page before any page script ----------
function init(cfg) {
  const A = (window.__ab = { shaders: [], ctx: [], gl: { draws: 0, uni: 0, uh: 0, un: {}, uc: {}, links: 0, tex: {}, vp: {}, ext: [] }, vids: [], vplay: 0, audio: { ctx: 0, el: 0, elplay: 0 }, listeners: {}, timers: { st: 0, si: 0, raf: 0, ric: 0 }, rnd: 0 });
  const keys0 = new Set(Object.getOwnPropertyNames(window)); A.keys0 = keys0;
  // the exact moment the veil lifts (class 'veiled' leaves <html>)
  try { new MutationObserver(() => { const v = document.documentElement.classList.contains('veiled'); if (A.wasVeiled && !v && A.unveilT === undefined) A.unveilT = A.clock ? A.clock.T : performance.now(); if (v) A.wasVeiled = true }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }) } catch {}
  // --- GSAP's root timeline (the library is not on window): caught when its constructor sets smoothChildTiming
  Object.defineProperty(Object.prototype, 'smoothChildTiming', { configurable: true, enumerable: false, get() { return undefined }, set(v) { Object.defineProperty(this, 'smoothChildTiming', { value: v, writable: true, enumerable: true, configurable: true }); if (!A.root && this.vars && this.vars.id === 'root') { A.root = this; delete Object.prototype.smoothChildTiming } } });
  // --- image decodes (img.decode, createImageBitmap) finish in real time; the harness waits for them before it moves
  // the clock on, so a slow, busy machine does not make a picture (and with it the veil's lift) land a frame later
  // (one that has not settled in 15 s of real time is no longer waited for)
  A.pend = new Map(); let pendId = 0; const rnow = Date.now.bind(Date); // the real clock, kept before the harness takes Date over
  A.pending = () => { const t = rnow(); let n = 0; for (const t0 of A.pend.values()) if (t - t0 < 15000) n++; return n };
  { const track = (p) => { const id = ++pendId; A.pend.set(id, rnow()); const done = () => { A.pend.delete(id) }; p.then(done, done); return p };
    const dec = HTMLImageElement.prototype.decode; HTMLImageElement.prototype.decode = function () { return track(dec.call(this)) };
    const cib = window.createImageBitmap; if (cib) window.createImageBitmap = function () { return track(cib.apply(this, arguments)) } }
  // --- WebGL hooks
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue; const P = C.prototype;
    const cs = P.createShader; P.createShader = function (t) { const s = cs.call(this, t); if (s) s.__t = t; return s };
    const ss = P.shaderSource; P.shaderSource = function (s, src) { A.shaders.push({ t: s && s.__t, src: String(src) }); return ss.call(this, s, src) };
    const lp = P.linkProgram; P.linkProgram = function (p) { A.gl.links++; return lp.call(this, p) };
    if (cfg.unilog) { const gu = P.getUniformLocation; P.getUniformLocation = function (p, n) { const r = gu.call(this, p, n); if (r) r.__n = n; return r } }
    for (const d of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const o = P[d]; if (o) P[d] = function () { A.gl.draws++; return o.apply(this, arguments) } }
    const vp = P.viewport; P.viewport = function (x, y, w, h) { const k = [x, y, w, h].join(','); A.gl.vp[k] = (A.gl.vp[k] || 0) + 1; return vp.call(this, x, y, w, h) };
    const ge = P.getExtension; P.getExtension = function (n) { const r = ge.call(this, n); A.gl.ext.push(n + (r ? '+' : '-')); return r };
    if (P.texStorage2D) { const o = P.texStorage2D; P.texStorage2D = function (t, l, f, w, h) { const k = `S ${f} ${w}x${h} L${l}`; A.gl.tex[k] = (A.gl.tex[k] || 0) + 1; return o.apply(this, arguments) } }
    { const o = P.texImage2D; P.texImage2D = function () { const a = arguments; let k; if (a.length >= 9) k = `I ${a[2]} ${a[3]}x${a[4]}`; else { const e = a[5]; k = `I ${a[2]} el:${e && (e.tagName || e.constructor.name)} ${e && (e.videoWidth || e.naturalWidth || e.width)}x${e && (e.videoHeight || e.naturalHeight || e.height)}` } A.gl.tex[k] = (A.gl.tex[k] || 0) + 1; return o.apply(this, a) } }
    if (cfg.frozen) for (const n of Object.getOwnPropertyNames(P)) if (/^uniform(Matrix)?[1234]/.test(n)) {
      const o = P[n]; P[n] = function () { A.gl.uni++; let h = A.gl.uh; for (let i = 1; i < arguments.length; i++) { const v = arguments[i]; if (typeof v === 'number') h = (Math.imul(h, 16777619) ^ Math.round(v * 1e4)) | 0; else if (typeof v === 'boolean') h = (Math.imul(h, 16777619) ^ (v ? 1 : 2)) | 0; else if (v && v.length !== undefined) for (let j = 0; j < v.length; j++) h = (Math.imul(h, 16777619) ^ Math.round(v[j] * 1e4)) | 0 } A.gl.uh = h; if (cfg.unilog) { const nm = (arguments[0] && arguments[0].__n) || '?'; let g = A.gl.un[nm] || 0; for (let i = 1; i < arguments.length; i++) { const v = arguments[i]; if (typeof v === 'number') g = (Math.imul(g, 16777619) ^ Math.round(v * 1e4)) | 0; else if (v && v.length !== undefined) for (let j = 0; j < v.length; j++) g = (Math.imul(g, 16777619) ^ Math.round(v[j] * 1e4)) | 0 } A.gl.un[nm] = g; A.gl.uc[nm] = (A.gl.uc[nm] || 0) + 1 } return o.apply(this, arguments) }
    }
  }
  const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, a) { const r = gc.call(this, t, a); A.ctx.push({ t, a: a ? JSON.stringify(a) : '', ok: !!r, real: r && r.getContextAttributes ? JSON.stringify(r.getContextAttributes()) : '' }); return r };
  // --- media
  const ce = Document.prototype.createElement; Document.prototype.createElement = function (n) { const e = ce.apply(this, arguments); const k = String(n).toLowerCase(); if (k === 'video') A.vids.push(e); return e };
  const op = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (this.tagName === 'VIDEO') { A.vplay++; if (!A.vids.includes(this)) A.vids.push(this); if (cfg.frozen) { try { this.defaultPlaybackRate = 0; this.playbackRate = 0 } catch {} } } else A.audio.elplay++; return op.call(this) };
  const OA = window.Audio; window.Audio = function (...a) { A.audio.el++; return new OA(...a) }; window.Audio.prototype = OA.prototype;
  for (const n of ['AudioContext', 'webkitAudioContext']) { const O = window[n]; if (O) window[n] = class extends O { constructor(...a) { super(...a); A.audio.ctx++; (A.audio.list = A.audio.list || []).push(this) } } }
  // --- listeners census
  const ael = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (t, f, o) { const w = this === window ? 'window' : this === document ? 'document' : this instanceof Element ? (this.tagName.toLowerCase()) : this.constructor.name; const k = w + ':' + t + (o === true || (o && o.capture) ? ':c' : '') + (o && o.passive === false ? ':np' : '') + (o && o.passive === true ? ':p' : '') + (o && o.once ? ':once' : ''); A.listeners[k] = (A.listeners[k] || 0) + 1; return ael.call(this, t, f, o) };
  // --- census of timers
  if (!cfg.frozen) {
    for (const [n, k] of [['setTimeout', 'st'], ['setInterval', 'si'], ['requestAnimationFrame', 'raf'], ['requestIdleCallback', 'ric']]) { const o = window[n]; if (o) window[n] = function () { A.timers[k]++; return o.apply(window, arguments) } }
    return;
  }
  // --- frozen clock
  let T = 0; const BASE = 1797076800000; const RD = Date;
  let seed = 0x9e3779b9; Math.random = () => { A.rnd++; if (A.rnd > 656000 && A.rndAt && A.rndAt.length < 2000) { try { A.rndAt.push({ n: A.rnd, T: A.clock ? A.clock.T : null, s: String(new Error().stack).split('\n').slice(2, 9).map((l) => l.trim().replace(/https?:\/\/[^/]+\/Avi\//, '')).join(' < ') }) } catch (e) {} } seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  performance.now = () => T;
  class FD extends RD { constructor(...a) { if (a.length === 0) super(BASE + T); else super(...a) } static now() { return BASE + T } }
  window.Date = FD;
  try { Object.defineProperty(Event.prototype, 'timeStamp', { get() { return T }, configurable: true }) } catch {}
  let seq = 0; const tm = new Map(); let rafs = []; let rseq = 0; const errs = (A.cberrs = []);
  const call = (f, a) => { try { typeof f === 'function' ? f.apply(window, a) : (0, eval)(String(f)) } catch (e) { errs.push(String(e && e.stack || e).slice(0, 300)); setTimeoutReal(() => { throw e }, 0) } };
  const setTimeoutReal = window.setTimeout.bind(window);
  A.stHist = {}; A.rndAt = [];
  window.setTimeout = (f, d, ...a) => { A.timers.st++; const hk = String(Math.round(+d || 0)); A.stHist[hk] = (A.stHist[hk] || 0) + 1; const id = ++seq; tm.set(id, { due: T + Math.max(0, +d || 0), id, f, a }); return id };
  window.setInterval = (f, d, ...a) => { A.timers.si++; const id = ++seq; const iv = Math.max(1, +d || 0); tm.set(id, { due: T + iv, id, f, a, iv }); return id };
  window.clearTimeout = window.clearInterval = (id) => { tm.delete(id) };
  window.requestAnimationFrame = (f) => { A.timers.raf++; const id = ++rseq; rafs.push({ id, f }); return id };
  window.cancelAnimationFrame = (id) => { rafs = rafs.filter((r) => r.id !== id) };
  if (window.requestIdleCallback) { window.requestIdleCallback = (f, o) => { A.timers.ric++; return window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 10 }), 1) }; window.cancelIdleCallback = (id) => tm.delete(id) }
  A.clock = {
    get T() { return T }, pending: () => ({ timers: tm.size, rafs: rafs.length }),
    frames(n, dt) {
      for (let k = 0; k < n; k++) {
        const end = T + dt; let guard = 0;
        for (;;) { let best = null; for (const t of tm.values()) if (t.due <= end && (!best || t.due < best.due || (t.due === best.due && t.id < best.id))) best = t; if (!best || ++guard > 5000) break; T = Math.max(T, best.due); if (best.iv) best.due += best.iv; else tm.delete(best.id); call(best.f, best.a) }
        T = end; const q = rafs; rafs = []; for (const r of q) call(r.f, [T]);
      }
      return T;
    },
  };
}

// ---------- snapshot, runs in the page ----------
function snapInPage() {
  const A = window.__ab; const d = document.documentElement;
  const attrs = (e) => Object.fromEntries([...e.attributes].map((a) => [a.name, a.value]));
  const desc = (e) => !e ? null : e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const lay = []; for (const e of document.body.querySelectorAll('*')) { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); if (cs.display === 'none') { lay.push(desc(e) + ' none'); continue } lay.push(`${desc(e)} ${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)} v=${cs.visibility} o=${(+cs.opacity).toFixed(1)} pe=${cs.pointerEvents} c=${cs.cursor}`) }
  const vids = [...new Set([...A.vids, ...document.querySelectorAll('video')])];
  let gs = null; try { const root = A.root; if (root) { let direct = 0, all = 0, tl = 0, kinds = {}; const walk = (t, top) => { for (let c = t._first; c; c = c._next) { all++; if (top) direct++; const isTl = '_first' in c && c.constructor !== undefined && typeof c.add === 'function'; if (isTl) { tl++; walk(c, false) } else { const tg = c._targets && c._targets[0]; const k = !c._targets ? 'call' : tg && tg.nodeType ? 'dom' : 'obj'; kinds[k] = (kinds[k] || 0) + 1 } } }; walk(root, true); gs = { direct, all, timelines: tl, tweens: all - tl, kinds, time: +root._time.toFixed(3) } } else gs = { err: 'no root', win: typeof window.gsap } } catch (e) { gs = { err: String(e) } }
  const st = (s) => { const o = {}; try { for (let i = 0; i < s.length; i++) o[s.key(i)] = s.getItem(s.key(i)) } catch {} return o };
  return {
    html: attrs(d), bodyAttrs: attrs(document.body), body: document.body.outerHTML, title: document.title, hash: location.hash, href: location.href, active: desc(document.activeElement),
    inner: [innerWidth, innerHeight], dpr: devicePixelRatio, scroll: [scrollX, scrollY, d.scrollHeight],
    canvas: [...document.querySelectorAll('canvas')].map((c) => ({ in: desc(c.parentElement), w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight, ratio: +(c.width / (c.clientWidth || 1)).toFixed(4), style: c.getAttribute('style') })),
    vtimes: vids.map((v) => (v.currentSrc || '').split('/').pop() + '@' + v.currentTime.toFixed(3) + 'x' + v.playbackRate + (v.paused ? 'p' : '') + (v.seeking ? 's' : '')),
    videos: vids.map((v) => ({ cls: v.className, inDom: v.isConnected, src: (v.currentSrc || v.getAttribute('src') || '').split('/').pop(), sources: [...v.querySelectorAll('source')].map((s) => s.getAttribute('src')), paused: v.paused, ready: v.readyState, muted: v.muted, loop: v.loop, moved: v.currentTime > 0, playsinline: v.playsInline, preload: v.preload, err: v.error ? v.error.code : 0 })),
    vcount: { made: vids.length, withSrc: vids.filter((v) => v.currentSrc).length, playing: vids.filter((v) => !v.paused && !v.ended && v.readyState > 2).length, notPaused: vids.filter((v) => !v.paused).length, playCalls: A.vplay },
    audio: { ctx: A.audio.ctx, states: (A.audio.list || []).map((c) => c.state), el: A.audio.el, elplay: A.audio.elplay },
    gsap: gs, ls: st(localStorage), ss: st(sessionStorage),
    gl: { shaders: A.shaders.length, links: A.gl.links, draws: A.gl.draws, uni: A.gl.uni, uh: A.gl.uh, un: A.gl.un, uc: A.gl.uc, tex: A.gl.tex, vp: A.gl.vp, ext: A.gl.ext }, ctx: A.ctx,
    unveilT: A.unveilT === undefined ? null : A.unveilT, listeners: A.listeners, stHist: A.stHist || null, timers: A.timers, rnd: A.rnd, rndAt: A.rndAt ? A.rndAt.splice(0) : null, T: A.clock ? A.clock.T : null, clockPending: A.clock ? A.clock.pending() : null, cberrs: A.cberrs || [],
    newGlobals: Object.getOwnPropertyNames(window).filter((k) => !A.keys0.has(k) && k !== '__ab').sort(),
    lay, cssVars: d.getAttribute('style'), bodyCursor: getComputedStyle(document.body).cursor, texts: [...document.body.querySelectorAll('[aria-label],[aria-pressed],[aria-hidden],[aria-live],[hidden],[role]')].map((e) => desc(e) + ' ' + ['aria-label', 'aria-pressed', 'aria-hidden', 'hidden', 'role', 'aria-disabled', 'tabindex', 'inert'].filter((k) => e.hasAttribute(k)).map((k) => k + '=' + e.getAttribute(k)).join(' ')),
    innerText: document.body.innerText,
  };
}

(async () => {
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP cgvlady.github.io 127.0.0.1', `--unsafely-treat-insecure-origin-as-secure=http://cgvlady.github.io:${PORT}`, '--autoplay-policy=document-user-activation-required'] });
  const dsfArg = +(rest.find((x) => x.startsWith('dsf=')) || 'dsf=1').slice(4);
  const base = dev === 'desk' ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: dsfArg } : { ...devices[dev === 'android' ? 'Pixel 5' : 'iPhone 13'] };
  const ctx = await b.newContext({ ...base, reducedMotion: reduced ? 'reduce' : 'no-preference', colorScheme: schemeArg, locale: 'en-US', timezoneId: 'UTC' });
  await ctx.addInitScript(init, { frozen, unilog: rest.includes('unilog') }); // unilog: a hash per uniform name, to find which one differs
  if (seedArg === 'returning') await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__seeded')) { localStorage.setItem('theme', 'light/dark'); localStorage.setItem('holm-lang', 'ru'); localStorage.setItem('holm-music', 'off'); sessionStorage.setItem('__seeded', '1') } } catch {} });
  // novideo: every film request fails, on both pages alike, so no film frame can arrive early or late; what is left
  // of the page is then the same from visit to visit, and any difference between live and test is a real one
  if (rest.includes('novideo')) await ctx.route(/\.(mp4|webm|mov|m4v|m3u8)(\?|#|$)/i, (r) => r.abort());
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  const R = { side, dev, mode, tag, reduced, flow: flowName, url: URL0.replace(String(PORT), 'PORT'), ua: base.userAgent || 'default', steps: [], console: [], pageerrors: [], requests: [], failed: [], responses: [], dialogs: [] };
  const norm = (s) => String(s).split(`:${PORT}`).join(':PORT');
  let inflight = 0, inflightNM = 0, lastNet = Date.now(); const nm = new Set();
  page.on('console', (m) => R.console.push(`${m.type()}: ${norm(m.text()).slice(0, 400)}`));
  page.on('pageerror', (e) => R.pageerrors.push(norm(String(e.stack || e.message)).slice(0, 600)));
  page.on('request', (q) => { inflight++; lastNet = Date.now(); if (q.resourceType() !== 'media') { nm.add(q); inflightNM = nm.size } R.requests.push(`${q.method()} ${norm(q.url())} [${q.resourceType()}]${q.headers().range ? ' range' : ''}`) });
  page.on('requestfinished', (q) => { inflight--; lastNet = Date.now(); nm.delete(q); inflightNM = nm.size });
  page.on('requestfailed', (q) => { inflight--; lastNet = Date.now(); nm.delete(q); inflightNM = nm.size; R.failed.push(`${norm(q.url())} ${q.failure() && q.failure().errorText}`) });
  page.on('response', (r) => R.responses.push(`${r.status()} ${norm(r.url())}`));
  page.on('dialog', (d) => { R.dialogs.push(d.message()); d.dismiss().catch(() => {}) });
  page.on('framenavigated', (f) => f === page.mainFrame() && R.requests.push(`NAV ${norm(f.url())}`));
  const log = (...a) => console.log(`[${tag}]`, ...a);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const DT = 1000 / 60;
  // advance time: real sleep, or virtual frames with short real pauses so loads/decodes/events land
  // frozen: before every 12 frames, real time is given to whatever is still arriving (requests other than films'
  // streams, films asked to play that have no frame yet), so those land at the same virtual moment in every run
  const quiet = async () => {
    const t0 = Date.now();
    while (inflightNM > 0 && Date.now() - t0 < 4000) await sleep(20);
    for (let i = 0; i < 400; i++) { const n = await page.evaluate(() => window.__ab.pending()).catch(() => 0); if (!n) break; await sleep(25) }
    for (let i = 0; i < 60; i++) { const busy = await page.evaluate(() => { const A = window.__ab; return [...new Set([...A.vids, ...document.querySelectorAll('video')])].some((v) => !v.paused && !v.error && (v.currentSrc || v.querySelector('source')) && v.readyState < 3) }).catch(() => false); if (!busy) break; await sleep(50) }
    await sleep(25);
  };
  let framesDone = 0;
  const wait = async (ms) => {
    if (!frozen) return sleep(ms);
    let n = Math.round(ms / DT);
    while (n > 0) { const k = Math.min(n, 12); await quiet(); await page.evaluate(([k, dt]) => window.__ab.clock.frames(k, dt), [k, DT]); n -= k; framesDone += k }
  };
  const vT = () => page.evaluate(() => window.__ab.clock.T);
  const waitUntilT = async (T) => { const now = await vT(); if (T > now) await wait(T - now) };
  // let the network and decoders finish (real time), keeping the page ticking
  const settle = async (maxMs = 60000) => {
    if (frozen) return wait(1500); // a fixed stretch of virtual time (the waiting for arrivals is inside wait)
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) { if (Date.now() - lastNet > 1500 && Date.now() - t0 > 1600) break; if (frozen) await wait(100); else await sleep(200) }
  };
  const unveiled = async (max = 300000) => { const t0 = Date.now(); for (;;) { if (await page.evaluate(() => !document.documentElement.classList.contains('veiled'))) return Date.now() - t0; if (Date.now() - t0 > (frozen ? max * 3 : max)) return -1; await wait(frozen ? 200 : 250) } };
  const snap = async (name, shot = true) => {
    if (frozen) await sleep(1200); // let CSS transitions (real time) come to rest
    const s = await page.evaluate(snapInPage);
    await page.evaluate(() => { window.__ab.gl.uh = 0; window.__ab.gl.un = {}; window.__ab.gl.uc = {} }); // the uniform hash is per step, so one late film frame does not colour the rest
    if (shot) { try { await page.screenshot({ path: path.join(OUT, `${tag}-${String(R.steps.length).padStart(2, '0')}-${name}.png`) }) } catch (e) { s.shotErr = String(e).slice(0, 100) } }
    s.name = name; s.net = { requests: R.requests.length, failed: R.failed.length, pageerrors: R.pageerrors.length, console: R.console.length };
    R.steps.push(s);
    log(name, 'state', s.bodyAttrs['data-state'], 'vid', JSON.stringify(s.vcount), 'gsap', s.gsap && s.gsap.all, 'canvas', s.canvas.map((c) => `${c.w}x${c.h}@${c.ratio}`).join(' '), 'shaders', s.gl.shaders, 'draws', s.gl.draws, 'T', s.T && Math.round(s.T));
  };
  const box = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height } }, sel);
  const touch = dev !== 'desk';
  const tapXY = async (x, y) => { if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await wait(50); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) } else { await page.mouse.move(x, y); await wait(50); await page.mouse.down(); await wait(50); await page.mouse.up() } };
  const tap = async (sel) => { const bx = await box(sel); if (!bx || !bx.w) { log('  no box for', sel); R.steps.length && (R.steps[R.steps.length - 1].missing = (R.steps[R.steps.length - 1].missing || []).concat(sel)); return false } await tapXY(bx.x, bx.y); return true };
  const drag = async (x0, y0, x1, y1, n = 10) => {
    if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] }); for (let i = 1; i <= n; i++) { await wait(17); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n }] }) } await wait(17); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) }
    else { await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 1; i <= n; i++) { await wait(17); await page.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) } await wait(17); await page.mouse.up() }
  };
  const wheel = async (dy, n = 5, dx = 0) => { for (let i = 0; i < n; i++) { await page.mouse.wheel(dx, dy); await wait(34) } };
  const key = async (k) => { await page.keyboard.press(k) };
  const vp = () => page.viewportSize();

  const t0 = Date.now();
  await page.goto(URL0, { waitUntil: 'load' });
  R.openedMs = await unveiled(); R.openedT = await page.evaluate(() => window.__ab.clock ? window.__ab.clock.T : null);
  log('unveiled after', R.openedMs, 'ms real, virtual', R.openedT);
  if (frozen) { // every step from here is at a fixed virtual moment, whatever the moment the veil lifted
    const start = Math.max(dev === 'desk' ? 26000 : 50000, Math.ceil((R.openedT + 8000) / 10000) * 10000); R.startT = start; await waitUntilT(start);
  } else { await wait(6000); await settle(); await wait(2000) }
  await snap('loaded');
  const { width: W, height: H } = vp();

  const flows = {
    async main() {
      if (!touch) {
        await wheel(120, 6); await wait(3000); await snap('wheel');
        await page.mouse.move(W / 2 - 200, H / 2 + 40); await wait(300); await page.mouse.move(W / 2, H / 2, { steps: 4 }); await wait(2500); await snap('hover');
        await key('ArrowRight'); await wait(2500); await snap('arrowRight');
        await tapXY(W / 2, H / 2); await wait(7000); await settle(); await wait(1500); await snap('opened');
        await page.mouse.move(W / 2, H / 2); await wheel(200, 8); await wait(3000); await settle(20000); await wait(1000); await snap('sheetScrolled');
        await key('ArrowRight'); await wait(5000); await settle(20000); await wait(1000); await snap('sheetNext');
        await key('Escape'); await wait(6000); await snap('closed');
        await tap('#ui-light'); await wait(5000); await snap('themeLight');
        await tap('#ui-sound'); await wait(2500); await snap('soundToggled');
        await tap('#ui-sound'); await wait(2500); await snap('soundBack');
        await tap('#ui-full'); await wait(4000); const n = await box('.full-name'); if (n) { await page.mouse.move(n.x, n.y, { steps: 5 }); await wait(2500) } await snap('full');
        await tap('#ui-featured'); await wait(4000); await snap('featuredAgain');
        await tap('#ui-profile'); await wait(5000); await snap('profile');
        await tap('#ui-profile'); await wait(4000); await snap('profileClosed');
        await tap('#ui-news'); await wait(5000); await snap('news');
        await key('Escape'); await wait(4000); await snap('newsClosed');
        await tap('.tc-lang [data-lang=ru]'); await wait(4000); await snap('langRu');
        await tap('.tc-lang [data-lang=en]'); await wait(4000); await snap('langEn');
        await tap('#ui-dark'); await wait(5000); await snap('themeDark');
        await page.setViewportSize({ width: 520, height: 900 }); await wait(5000); await settle(15000); await wait(1000); await snap('narrow');
        await page.setViewportSize({ width: 1440, height: 900 }); await wait(5000); await snap('wideAgain');
      } else {
        await drag(W * 0.5, H * 0.62, W * 0.5, H * 0.3, 10); await wait(3500); await snap('swipeUp');
        await drag(W * 0.75, H * 0.5, W * 0.25, H * 0.5, 10); await wait(3500); await snap('swipeLeft');
        await tapXY(W / 2, H / 2); await wait(7000); await settle(); await wait(1500); await snap('opened');
        await drag(W * 0.5, H * 0.75, W * 0.5, H * 0.25, 10); await wait(3000); await drag(W * 0.5, H * 0.75, W * 0.5, H * 0.25, 10); await wait(3000); await settle(20000); await wait(1000); await snap('sheetScrolled');
        await drag(W * 0.8, H * 0.5, W * 0.2, H * 0.5, 8); await wait(5000); await settle(20000); await wait(1000); await snap('sheetSwiped');
        if (!(await tap('#sheet .sh-close'))) await tap('#sheet2 .sh-close'); await wait(6000); await snap('closed');
        if ((await page.evaluate(() => document.body.dataset.state)) === 'sheet') { await key('Escape'); await wait(6000); await snap('closedByEsc') }
        await tap('#ui-look'); await wait(5000); await snap('themeSwitched');
        await tap('#ui-sound'); await wait(2500); await snap('soundToggled');
        await tap('#ui-sound'); await wait(2500); await snap('soundBack');
        await tap('#ui-full'); await wait(4500); await snap('full');
        await tap('#ui-featured'); await wait(4000); await snap('featuredAgain');
        await tap('#ui-profile'); await wait(5000); await snap('profile');
        await tap('#ui-profile'); await wait(4000); await snap('profileClosed');
        await tap('#ui-news'); await wait(5000); await snap('news');
        await tap('#ui-news'); await wait(4000); await snap('newsClosed');
        await tap('#ui-lang'); await wait(4000); await snap('langNext');
        await tap('#ui-lang'); await wait(4000); await snap('langBack');
        await page.setViewportSize({ width: H, height: W }); await wait(5000); await settle(15000); await wait(1000); await snap('landscape');
        await page.setViewportSize({ width: W, height: H }); await wait(5000); await snap('portraitAgain');
      }
    },
    // the short flow (frozen time): scroll, hover, open, scroll inside, close, theme, sound, narrow
    async core() {
      if (!touch) {
        await wheel(120, 6); await wait(3000); await snap('wheel');
        await page.mouse.move(W / 2 - 200, H / 2 + 40); await wait(300); await page.mouse.move(W / 2, H / 2, { steps: 4 }); await wait(2000); await snap('hover');
        await tapXY(W / 2, H / 2); await wait(6000); await settle(); await wait(1500); await snap('opened');
        await page.mouse.move(W / 2, H / 2); await wheel(200, 8); await wait(3000); await settle(20000); await wait(1000); await snap('sheetScrolled');
        await key('Escape'); await wait(5500); await snap('closed');
        await tap('#ui-light'); await wait(4500); await snap('themeLight');
        await tap('#ui-sound'); await wait(2000); await snap('soundToggled');
        await page.setViewportSize({ width: 520, height: 900 }); await wait(4000); await settle(15000); await wait(1000); await snap('narrow');
      } else {
        await drag(W * 0.5, H * 0.62, W * 0.5, H * 0.3, 10); await wait(3000); await snap('swipeUp');
        await tapXY(W / 2, H / 2); await wait(6000); await settle(); await wait(1500); await snap('opened');
        await drag(W * 0.5, H * 0.75, W * 0.5, H * 0.25, 10); await wait(3000); await settle(20000); await wait(1000); await snap('sheetScrolled');
        if (!(await tap('#sheet .sh-close'))) await tap('#sheet2 .sh-close'); await wait(5500); await snap('closed');
        await tap('#ui-look'); await wait(4500); await snap('themeSwitched');
        await tap('#ui-sound'); await wait(2000); await snap('soundToggled');
        await page.setViewportSize({ width: H, height: W }); await wait(4000); await settle(15000); await wait(1000); await snap('landscape');
      }
    },
    // a project's film: open the middle project, Watch video, pause, mute, close
    async film() {
      await tapXY(W / 2, H / 2); await wait(7000); await settle(); await wait(1500); await snap('opened');
      const s = (await box('#sheet .sh-play')) ? '#sheet .sh-play' : '#sheet2 .sh-play';
      await tap(s); await wait(8000); await settle(20000); await wait(2000); await snap('filmOpen');
      await tap('#film-ui .fv-play'); await wait(2000); await snap('filmPaused');
      await tap('#film-ui .fv-sound'); await wait(2000); await snap('filmMuted');
      await tap('#film-ui .fv-play'); await wait(3000); await snap('filmPlayAgain');
      await tap('#film-ui .sh-play'); await wait(6000); await snap('filmClosed');
      await key('Escape'); await wait(6000); await snap('closed');
    },
    // the video card is lost: what the page does about it
    async lose() {
      await page.evaluate(() => { const c = document.querySelector('#gl canvas'); const g = c.getContext('webgl2') || c.getContext('webgl'); g.getExtension('WEBGL_lose_context').loseContext() });
      await wait(8000); await sleep(3000); const ms = await unveiled(240000); log('after lost context unveiled', ms);
      await wait(6000); await settle(); await wait(2000); await snap('afterLost');
    },
    async none() {},
  };
  try { await flows[flowName]() } catch (e) { R.flowError = String(e.stack || e).slice(0, 500); log('FLOW ERROR', R.flowError) }
  R.shaders = await page.evaluate(() => window.__ab.shaders);
  R.realMs = Date.now() - t0;
  // digests
  R.digest = { shaders: sha(JSON.stringify(R.shaders)), nShaders: R.shaders.length };
  fs.writeFileSync(path.join(OUT, `${tag}.json`), JSON.stringify(R));
  log('done in', Math.round(R.realMs / 1000), 's; steps', R.steps.length, 'requests', R.requests.length, 'failed', R.failed.length, 'pageerrors', R.pageerrors.length, 'console', R.console.length, 'shaders', R.shaders.length, R.digest.shaders);
  await b.close();
})().catch((e) => { console.log(`[${tag}] FAILED`, String(e.stack || e).slice(0, 600)); process.exit(1) });
