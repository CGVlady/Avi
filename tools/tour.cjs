// every project on the live GitHub site: its pictures, its videos, its film
// (Watch video): how fast it starts, whether it stalls, frames drawn. "old"
// serves today's earlier page in place of the live one, media from GitHub
const { chromium, devices } = require('playwright');
const [which, dev, kbps, oldIndex] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(dev === 'desk' ? { viewport: { width: 1440, height: 900 } } : { ...devices['iPhone 13'], deviceScaleFactor: 1 });
  if (which !== 'live') await ctx.route(/cgvlady\.github\.io\/Avi\/(\?.*)?$/, (r) => r.fulfill({ path: oldIndex, contentType: 'text/html; charset=utf-8' }));
  await ctx.addInitScript(() => {
    const W = (window.__w = {}); const seen = new WeakSet(); window.__frames = 0; const f = () => { window.__frames++; requestAnimationFrame(f) }; requestAnimationFrame(f);
    const key = (v) => (v.currentSrc || v.src || '').split('/').pop();
    const ent = (v) => (W[key(v)] ??= { call: 0, first: 0, stalls: 0, ms: 0 });
    const hook = (v) => { if (seen.has(v)) return; seen.add(v); let t = 0;
      v.addEventListener('waiting', () => { const s = ent(v); if (s.first) { s.stalls++; t = performance.now() } });
      v.addEventListener('playing', () => { const s = ent(v); if (!s.first) s.first = performance.now(); if (t) { s.ms += performance.now() - t; t = 0 } }) };
    const op = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { if (this.tagName === 'VIDEO') { hook(this); const s = ent(this); if (!s.call || s.first) s.call = s.call || performance.now() } return op.call(this) };
    window.__stand = 0; const ft = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (/^photos\//.test(String(t))) window.__stand++; return ft.call(this, t, ...a) };
  });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  if (+kbps) { const c = await ctx.newCDPSession(page); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: kbps * 125, uploadThroughput: 2e5 }) }
  const t0 = Date.now(); await page.goto('https://cgvlady.github.io/Avi/', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 360000 });
  const log = (...a) => console.log(`${which} ${dev}`, ...a); log('opened in', Math.round((Date.now() - t0) / 1000), 's');
  await page.waitForTimeout(5000);
  const vp = page.viewportSize(); const tap = (x, y) => dev === 'desk' ? page.mouse.click(x, y) : page.touchscreen.tap(x, y);
  const sheet = () => page.evaluate(() => [...document.querySelectorAll('article.sheet')].find((s) => !s.hidden && s.classList.contains('in'))?.id);
  for (let k = 0; k < 3 && !(await sheet()); k++) { await tap(vp.width / 2, vp.height / 2); await page.waitForTimeout(6000) }
  const W = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__w)));
  const fr = () => page.evaluate(() => window.__frames);
  for (let p = 0; p < 9; p++) {
    const id = await sheet(); if (!id) { log('no project open at', p); break }
    const title = await page.evaluate((id) => document.querySelector(`#${id} .sh-title`)?.textContent.trim(), id);
    const f0 = await fr(); const w0 = await W(); await page.waitForTimeout(6000); const w1 = await W(); const fps = ((await fr()) - f0) / 6;
    let st = 0; for (const k in w1) st += w1[k].stalls - (w0[k]?.stalls || 0);
    await page.click(`#${id} .sh-play`, { force: true }); const c0 = Date.now(); const ff0 = await fr();
    await page.waitForTimeout(9000);
    const film = await page.evaluate(() => [...document.querySelectorAll('.film-video')].map((v) => ({ src: (v.currentSrc || '').split('/').pop(), t: v.currentTime, paused: v.paused, rs: v.readyState })).filter((v) => v.src && !v.paused)[0] || null);
    const ffps = ((await fr()) - ff0) / 9; const w2 = await W(); const fe = film && w2[film.src];
    const startup = fe && fe.first ? ((fe.first - fe.call) / 1000).toFixed(1) : '-';
    log(`${String(p + 1).padStart(2)} ${String(title).padEnd(18)} stand-ins ${await page.evaluate(() => window.__stand)} | works stalls ${st} fps ${fps.toFixed(1)} | film ${film ? film.src : 'NOT PLAYING'} start ${startup}s at ${film ? film.t.toFixed(1) : '-'}s stalls ${fe ? fe.stalls : '-'} (${fe ? Math.round(fe.ms) : '-'} ms) fps ${ffps.toFixed(1)}`);
    if (await page.locator('#film-ui .sh-play').isVisible()) await page.click('#film-ui .sh-play', { force: true }); else await page.mouse.click(vp.width / 2, vp.height / 2);
    await page.waitForTimeout(3500);
    const id2 = await sheet(); if (!id2) { log('project closed after the film'); break }
    await page.click(`#${id2} .sh-next`, { force: true }); await page.waitForTimeout(1500);
  }
  log('errors', errs.length, errs[0] || ''); await b.close();
})().catch((e) => { console.log(which, dev, 'FAILED', e.message.slice(0, 200)); process.exit(1) });
