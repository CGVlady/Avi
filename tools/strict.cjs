// iPhone power saving, as WebKit does it: a muted film starts only when play()
// is called inside a tap's own handler (touchend / pointerup / click / key)
const { chromium, devices } = require('playwright');
(async () => {
  const url = process.argv[2];
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript(() => {
    let tap = false;
    for (const t of ['touchend', 'pointerup', 'click', 'keydown'])
      addEventListener(t, (e) => { if (t === 'pointerup' && e.pointerType === 'mouse') return; tap = true; setTimeout(() => (tap = false), 0) }, true);
    window.__v = [];
    const op = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.tagName === 'VIDEO' && !window.__v.includes(this)) window.__v.push(this);
      if (this.tagName === 'VIDEO' && !tap) return Promise.reject(new DOMException('power saving', 'NotAllowedError'));
      return op.call(this);
    };
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto(url, { waitUntil: 'load' });
  const state = async (tag) => console.log(tag, JSON.stringify(await page.evaluate(() =>
    window.__v.map((v) => [(v.currentSrc || v.src).split('/').pop(), v.paused ? 'paused' : 'PLAY']))));
  await page.waitForTimeout(40000); await state('load');
  const c = await ctx.newCDPSession(page);
  const tap = async (x, y) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(70); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) };
  await tap(6, 330); await page.waitForTimeout(4000); await state('after tap');
  await page.screenshot({ path: process.argv[3] });
  await b.close();
})();
