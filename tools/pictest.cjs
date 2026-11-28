// a weak connection: each project picture fails twice before it loads; does
// the page still end with every picture, and no file-name stand-ins?
const { chromium, devices } = require('playwright');
(async () => {
  const [url, out, mode] = process.argv.slice(2);
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 5'] });
  await ctx.addInitScript((mode) => {
    const fails = new Map(); window.__pic = { ok: new Set(), stand: 0 };
    const od = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      const src = this.src; const k = /photos\/m\/p0\d-[234]\.webp/.test(src) ? (fails.get(src) || 0) : 9;
      if (mode === 'ios' ? k < 9 : k < 2) { fails.set(src, k + 1); return Promise.reject(new DOMException('weak connection', 'EncodingError')) }
      return od.call(this).then((r) => { window.__pic.ok.add(src.split('/').pop()); return r });
    };
    const fr = CanvasRenderingContext2D.prototype.fillRect; CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) { if (w === 900 && h === 600) window.__pic.stand++; return fr.call(this, x, y, w, h) };
    const ft = CanvasRenderingContext2D.prototype.fillText;
  }, mode || '');
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 150)));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => !document.documentElement.classList.contains('veiled'), null, { timeout: 300000 });
  await page.waitForTimeout(35000);
  const r = await page.evaluate(() => ({ loaded: [...window.__pic.ok].filter((n) => /-[234]\.webp/.test(n)).length, standIns: window.__pic.stand }));
  const vp = page.viewportSize(); await page.touchscreen.tap(vp.width / 2, vp.height / 2); await page.waitForTimeout(8000);
  await page.screenshot({ path: out });
  console.log('project pictures loaded', r.loaded, 'of 27; file-name stand-ins', r.standIns, '; state', await page.evaluate(() => document.body.dataset.state), '; errors', errs.length, errs[0] || '');
  await b.close();
})();
