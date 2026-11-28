// what a phone downloads before the site opens and in its first 20 s
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const c = await ctx.newCDPSession(page); await c.send('Network.enable'); let phase = 'veil'; const by = {}; const t0 = Date.now();
  c.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (!r) return; const k = 'n ' + r; by[k] = by[k] || 0 });
  const reqs = new Map(); const cnt = {}; c.on('Network.requestWillBeSent', (e) => { if (/-loop\.mp4/.test(e.request.url)) { const n = e.request.url.split('/').pop(); cnt[n] = (cnt[n] || 0) + 1 } const u = e.request.url; if (/-loop\.mp4/.test(u)) reqs.set(e.requestId, u.split('/').pop()) });
  c.on('Network.dataReceived', (e) => { const r = reqs.get(e.requestId); if (!r) return; const k = r; by[k] = (by[k] || 0) + e.dataLength });
  await page.goto('https://cgvlady.github.io/Avi/', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 360000 });
  const open = ((Date.now() - t0) / 1000).toFixed(0); phase = 'first 20 s'; await page.waitForTimeout(20000);
  console.log('site opened at', open, 's (this machine draws without a video card)');
  for (const [k, v] of Object.entries(by).sort()) if (!k.startsWith('n ')) console.log(k.padEnd(18), (v / 1e6).toFixed(2).padStart(6), 'MB in', cnt[k], 'requests');
  await b.close();
})();
