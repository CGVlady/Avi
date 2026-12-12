// the beta's own parts in a browser: the BETA toolbar, the frame probe, the visit report's console hooks, window.__holm,
// GSAP's clock going through the probe's requestAnimationFrame wrapper, and the ?qa mode (tests step the frames).
// usage: node tools/betatest.cjs <url of the beta page> [qa]
const { chromium } = require('playwright');
(async () => {
  const [url, mode] = process.argv.slice(2);
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    // count calls that go through whatever the page installs as window.requestAnimationFrame
    let cur = window.requestAnimationFrame; window.__t = { sets: 0, calls: 0 };
    Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, get() { return cur; },
      set(f) { window.__t.sets++; cur = function (...a) { window.__t.calls++; return f.apply(this, a); }; } });
  });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  await page.goto(url + (mode === 'qa' ? '?qa' : ''), { waitUntil: 'load' });
  if (mode === 'qa') {
    await page.waitForTimeout(8000);
    const r = await page.evaluate(() => { const h = window.__holm; const keys = h ? Object.keys(h).sort().join(',') : null;
      let adv = 'no'; try { h.advance(0.5); adv = 'ok'; } catch (e) { adv = 'error ' + e.message; }
      return { keys, adv, state: h?.state?.(), ready: h?.ready?.(), calls: window.__t.calls }; });
    console.log('qa', JSON.stringify(r), 'errors', errs.length, errs[0] || ''); await b.close(); return;
  }
  await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 300000 });
  await page.waitForTimeout(4000);
  const c0 = await page.evaluate(() => window.__t.calls); await page.waitForTimeout(5000); const c1 = await page.evaluate(() => window.__t.calls);
  const r = await page.evaluate(() => ({
    toolbar: [...document.querySelectorAll('#beta .beta-name')].map((e) => e.textContent).join('/'),
    pressed: [...document.querySelectorAll('#beta button[aria-pressed="true"]')].map((e) => e.textContent).join('/'),
    probe: !!document.getElementById('probe'), holm: window.__holm ? Object.keys(window.__holm).sort().join(',') : null,
    consoleHooked: !/\[native code\]/.test(Function.prototype.toString.call(console.error)),
    listenerHooked: !/\[native code\]/.test(Function.prototype.toString.call(EventTarget.prototype.addEventListener)),
    rafSets: window.__t.sets, state: window.__holm?.state(), films: window.__holm?.cardFilms().filter((f) => !f.paused).length,
  }));
  // the toolbar works: Page -> White, then Black
  const look0 = await page.evaluate(() => document.documentElement.dataset.look);
  await page.click('#beta button[data-v="white"]'); await page.waitForTimeout(2500); const look1 = await page.evaluate(() => document.documentElement.dataset.look);
  await page.click('#beta button[data-v="black"]'); await page.waitForTimeout(2500); const look2 = await page.evaluate(() => document.documentElement.dataset.look);
  console.log(JSON.stringify({ ...r, rafWrapperCallsPerSec: Math.round((c1 - c0) / 5), look: [look0, look1, look2].join('>') }), 'errors', errs.length, errs[0] || '');
  await b.close();
})();
