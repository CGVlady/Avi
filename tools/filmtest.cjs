// open the first project on the live GitHub site and watch its film for 30 s:
// stops, time stopped, where it plays, which file. "new" serves the page with
// the quality switch in place of the live one; the media come from GitHub
const { chromium, devices } = require('playwright');
const [which, dev, kbps, page2, dur, miss] = process.argv.slice(2); const DUR = +dur || 30;
(async () => {
  const b = await chromium.launch();
  const phone = { ...devices['iPhone 13'], deviceScaleFactor: 1 };
  const ctx = await b.newContext(dev === 'desk' ? { viewport: { width: 1280, height: 800 } } : phone);
  if (which === 'new') await ctx.route(/cgvlady\.github\.io\/Avi\/(\?.*)?$/, (r) => r.fulfill({ path: page2, contentType: 'text/html; charset=utf-8' }));
  if (miss === 'nomid') await ctx.route(/-mid\.mp4/, (r) => r.fulfill({ status: 404, body: 'gone' }));
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  if (+kbps) { const c = await ctx.newCDPSession(page); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: kbps * 125, uploadThroughput: 2e5 }) }
  await page.goto('https://cgvlady.github.io/Avi/', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 360000 });
  await page.waitForTimeout(4000);
  const vp = page.viewportSize(); const tap = (x, y) => dev === 'desk' ? page.mouse.click(x, y) : page.touchscreen.tap(x, y);
  const sheet = () => page.evaluate(() => [...document.querySelectorAll('article.sheet')].find((s) => !s.hidden && s.classList.contains('in'))?.id);
  for (let k = 0; k < 3 && !(await sheet()); k++) { await tap(vp.width / 2, vp.height / 2); await page.waitForTimeout(6000) }
  const id = await sheet(); if (!id) { console.log(which, dev, 'no project'); return b.close() }
  await page.evaluate(() => { const M = (window.__m = { stops: 0, ms: 0, first: 0, t0: performance.now(), log: [] });
    for (const v of document.querySelectorAll('.film-video')) { let w = 0, on = 0;
      v.addEventListener('playing', () => { if (!M.first) M.first = performance.now(); on = 1; if (w) { M.ms += performance.now() - w; w = 0 } });
      v.addEventListener('waiting', () => { if (on && !w) { M.stops++; w = performance.now() } });
      v.addEventListener('emptied', () => { on = 0 }) } });
  await page.click(`#${id} .sh-play`, { force: true });
  const seen = [];
  for (let s = 0; s < DUR; s += 2) { await page.waitForTimeout(2000);
    seen.push(await page.evaluate(() => { const v = [...document.querySelectorAll('.film-video')].find((x) => x.querySelector('source')) || {}; return `${(v.currentSrc || '').split('/').pop()}@${(v.currentTime || 0).toFixed(1)}` })) }
  const m = await page.evaluate(() => ({ ...window.__m, step: sessionStorage.getItem('holm-film-step') }));
  console.log(`${which} ${dev} ${kbps || 'fast'}kbps | start ${m.first ? ((m.first - m.t0) / 1000).toFixed(1) : '-'} s | stops ${m.stops} (${(m.ms / 1000).toFixed(1)} s) | step ${m.step} | errors ${errs.length} ${errs[0] || ''}\n   ${seen.join(' ')}`);
  await b.close();
})().catch((e) => { console.log(which, dev, 'FAILED', e.message.slice(0, 160)); process.exit(1) });
