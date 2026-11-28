// LTE phone, the owner's way: open a project right after the start and switch
// three projects on quickly; when do the shown project's pictures arrive?
const { chromium, devices } = require('playwright');
const [which, kbps, page2, out] = process.argv.slice(2);
const ID = { Cones: 'p01', Deuces: 'p02', Shorties: 'p03', Elevate: 'p04', Xiaomi: 'p05', Silencer: 'p06', Transceiver: 'p07', 'Ping Pong': 'p08', Tanaor: 'p09' };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  if (which === 'new') await ctx.route(/cgvlady\.github\.io\/Avi\/(\?.*)?$/, (r) => r.fulfill({ path: page2, contentType: 'text/html; charset=utf-8' }));
  let open; const gate = new Promise((r) => (open = r));
  // a fast phone: the veil lifts before the pictures came (here the veil is slow, so hold them until then)
  await ctx.route(/photos\/m\/p0\d-[234]\.webp/, async (r) => { await gate; r.continue() });
  const page = await ctx.newPage(); const c = await ctx.newCDPSession(page); await c.send('Network.enable');
  await c.send('Network.emulateNetworkConditions', { offline: false, latency: 70, downloadThroughput: kbps * 125, uploadThroughput: 2e5 });
  const fin = new Map(); page.on('requestfinished', (r) => { const u = r.url(); if (/photos\/m\/p0\d-[234]\.webp/.test(u)) fin.set(u.split('/').pop(), Date.now()) });
  await page.goto('https://cgvlady.github.io/Avi/', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 360000 });
  open(); await page.waitForTimeout(1500);
  const vp = page.viewportSize(); const sheet = () => page.evaluate(() => [...document.querySelectorAll('article.sheet')].find((s) => !s.hidden && s.classList.contains('in'))?.id);
  for (let k = 0; k < 3 && !(await sheet()); k++) { await page.touchscreen.tap(vp.width / 2, vp.height / 2); await page.waitForTimeout(3000) }
  for (let k = 0; k < 3; k++) { const id = await sheet(); if (id) await page.click(`#${id} .sh-next`, { force: true }); await page.waitForTimeout(2200) }
  const t0 = Date.now(); const id = await sheet(); const title = await page.evaluate((id) => document.querySelector(`#${id} .sh-title`)?.textContent.trim(), id); const pid = ID[title];
  await page.waitForTimeout(4000); await page.screenshot({ path: `${out}-4s.png` }); await page.waitForTimeout(6000); await page.screenshot({ path: `${out}-10s.png` });
  const mine = [2, 3, 4].map((n) => { const f = fin.get(`${pid}-${n}.webp`); return f ? `${((f - t0) / 1000).toFixed(1)}s` : 'not loaded' });
  console.log(`${which} ${kbps}kbps | shown: ${title} (${pid}) | its pictures 2,3,4 arrived (after the last switch): ${mine.join(', ')} | pictures loaded in all: ${fin.size}`);
  await b.close();
})().catch((e) => { console.log(which, 'FAILED', e.message.slice(0, 160)); process.exit(1) });
