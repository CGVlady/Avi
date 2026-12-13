// performance A/B of one page: load, then the work per frame while idle on the ribbon and with a project open.
// node tools/perfab.cjs <url> <desk|android> <tag>  -> one JSON line
// Counts every WebGL call by name (draw calls, uploads, state), frames (requestAnimationFrame callbacks),
// and Chrome's own counters (script, layout, style time, JS heap, DOM nodes) over fixed windows.
const { chromium, devices } = require('playwright');
const [url, dev, tag] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(dev === 'desk' ? { viewport: { width: 1440, height: 900 } } : { ...devices['Pixel 5'] });
  await ctx.addInitScript(() => {
    const c = (window.__gl = {}); window.__frames = 0;
    for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype])
      for (const k of Object.getOwnPropertyNames(P)) {
        const d = Object.getOwnPropertyDescriptor(P, k); if (typeof d.value !== 'function' || k === 'constructor') continue;
        const f = d.value; P[k] = function (...a) { c[k] = (c[k] || 0) + 1; return f.apply(this, a); };
      }
    // per animation frame (grouped by the rAF timestamp): how many draw calls it made
    window.__hist = []; let lastT = -1, drawsAt = 0;
    const draws = () => ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'].reduce((s, k) => s + (c[k] || 0), 0);
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => { window.__frames++;
      if (t !== lastT) { const d = draws(); if (lastT >= 0 && window.__histOn) window.__hist.push(d - drawsAt); drawsAt = d; lastT = t; }
      return cb(t); });
  });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable');
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const snap = async () => ({ m: await metrics(), ...(await page.evaluate(() => ({ gl: { ...window.__gl }, frames: window.__frames,
    dpr: (() => { const cv = document.querySelector('#gl canvas'); return cv ? +(cv.width / cv.clientWidth).toFixed(3) : 0; })() }))) });
  const window_ = async (ms) => { const a = await snap(); await page.waitForTimeout(ms); const z = await snap();
    const f = z.frames - a.frames, d = (k) => z.m[k] - a.m[k], gl = (k) => (z.gl[k] || 0) - (a.gl[k] || 0);
    const draws = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'].reduce((s, k) => s + gl(k), 0);
    const all = Object.keys(z.gl).reduce((s, k) => s + gl(k), 0);
    const up = ['texImage2D', 'texSubImage2D', 'bufferData', 'bufferSubData', 'texStorage2D'].reduce((s, k) => s + gl(k), 0);
    const r = (x) => +x.toFixed(3);
    return { frames: f, fps: r(f / (ms / 1000)), drawsPerFrame: r(draws / f), glCallsPerFrame: r(all / f), uploadsPerFrame: r(up / f),
      programsSwitchPerFrame: r(gl('useProgram') / f), scriptMsPerFrame: r((d('ScriptDuration') * 1000) / f), taskMsPerFrame: r((d('TaskDuration') * 1000) / f),
      layoutMsPerFrame: r((d('LayoutDuration') * 1000) / f), styleMsPerFrame: r((d('RecalcStyleDuration') * 1000) / f), layouts: d('LayoutCount'),
      heapMB: r(z.m.JSHeapUsedSize / 1048576), nodes: z.m.Nodes, dpr: z.dpr };
  };
  const t0 = Date.now(); await page.goto(url, { waitUntil: 'load' }); const loadS = (Date.now() - t0) / 1000;
  await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 300000 });
  const unveilS = (Date.now() - t0) / 1000; const atUnveil = await snap();
  const load = { loadEventS: +loadS.toFixed(1), unveilS: +unveilS.toFixed(1), scriptS: +atUnveil.m.ScriptDuration.toFixed(2), taskS: +atUnveil.m.TaskDuration.toFixed(2),
    heapMB: +(atUnveil.m.JSHeapUsedSize / 1048576).toFixed(1), programs: (atUnveil.gl.linkProgram || 0), shadersCompiled: (atUnveil.gl.compileShader || 0),
    textureUploads: (atUnveil.gl.texImage2D || 0) + (atUnveil.gl.texSubImage2D || 0) + (atUnveil.gl.texStorage2D || 0) };
  await page.waitForTimeout(5000);
  await page.evaluate(() => { window.__histOn = true; });
  const idle = await window_(20000);
  const hist = await page.evaluate(() => { window.__histOn = false; const h = {}; for (const d of window.__hist) h[d] = (h[d] || 0) + 1; return h; });
  const box = page.viewportSize();
  if (dev === 'desk') await page.mouse.click(box.width / 2, box.height / 2); else await page.touchscreen.tap(box.width / 2, box.height / 2);
  await page.waitForTimeout(7000);
  const state = await page.evaluate(() => document.body.dataset.state || '-');
  const open = await window_(15000);
  console.log(JSON.stringify({ tag, dev, url, load, idle, hist, open, state, errors: errs.length }));
  await b.close();
})().catch((e) => { console.log(JSON.stringify({ tag, dev, url, fail: e.message.slice(0, 200) })); process.exit(0); });
